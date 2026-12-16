from httpx import AsyncClient


async def test_thesis_crud_duplicate_and_weight_validation(async_client: AsyncClient) -> None:
    invalid = await async_client.post(
        "/api/v1/theses",
        json={
            "name": "Invalid Weights",
            "weight_financial": 50,
            "weight_operational": 50,
            "weight_strategic": 50,
            "weight_risk": 0,
        },
    )
    assert invalid.status_code == 422

    created_resp = await async_client.post(
        "/api/v1/theses",
        json={
            "name": "Croissance Mid-Market UEMOA",
            "target_countries": ["ci", "sn"],
            "target_sectors": ["agro_industry", "energy"],
            "min_revenue": "10000000",
            "min_ebitda_margin": "15.00",
        },
    )
    assert created_resp.status_code == 201
    thesis = created_resp.json()
    thesis_id = thesis["id"]
    assert thesis["target_countries"] == ["CI", "SN"]

    dup_resp = await async_client.post(f"/api/v1/theses/{thesis_id}/duplicate")
    assert dup_resp.status_code == 201
    assert dup_resp.json()["name"] == "Copie de Croissance Mid-Market UEMOA"

    listed = (await async_client.get("/api/v1/theses")).json()
    assert len(listed) == 2


async def test_run_screening_and_thesis_immutability(async_client: AsyncClient) -> None:
    c1 = (
        await async_client.post(
            "/api/v1/companies",
            json={
                "name": "Ivoire Cacao SA",
                "country": "CI",
                "sector": "agro_industry",
                "founded_year": 2014,
                "employee_count": 300,
                "validation_status": "verified",
                "financial_records": [
                    {
                        "fiscal_year": 2025,
                        "currency": "USD",
                        "revenue": "30000000",
                        "ebitda": "7500000",
                        "net_income": "4000000",
                        "total_debt": "10000000",
                    },
                    {
                        "fiscal_year": 2024,
                        "currency": "USD",
                        "revenue": "25000000",
                        "ebitda": "6000000",
                    },
                ],
            },
        )
    ).json()

    await async_client.post(
        "/api/v1/companies",
        json={
            "name": "Accra Small Retail",
            "country": "GH",
            "sector": "manufacturing",
            "founded_year": 2024,
            "employee_count": 15,
            "financial_records": [
                {
                    "fiscal_year": 2025,
                    "currency": "USD",
                    "revenue": "2000000",
                    "ebitda": "100000",
                }
            ],
        },
    )

    thesis = (
        await async_client.post(
            "/api/v1/theses",
            json={
                "name": "UEMOA Agro Growth",
                "target_countries": ["CI", "SN"],
                "target_sectors": ["agro_industry"],
                "min_revenue": "10000000",
                "min_ebitda_margin": "18.00",
            },
        )
    ).json()

    run_resp = await async_client.post(
        "/api/v1/screenings",
        json={"thesis_id": thesis["id"], "name": "Screening Q1 2026"},
    )
    assert run_resp.status_code == 201
    run = run_resp.json()
    run_id = run["id"]
    assert run["companies_evaluated"] == 2
    assert run["results"][0]["company_name_snapshot"] == "Ivoire Cacao SA"
    assert run["results"][0]["rank"] == 1
    assert run["results"][1]["rank"] == 2

    # Mutate AND delete thesis: past screening MUST remain untouched
    patch_resp = await async_client.patch(
        f"/api/v1/theses/{thesis['id']}",
        json={"name": "Renamed Thesis", "weight_financial": 10, "weight_strategic": 55},
    )
    assert patch_resp.status_code == 200

    del_resp = await async_client.delete(f"/api/v1/theses/{thesis['id']}")
    assert del_resp.status_code == 204

    fetched = (await async_client.get(f"/api/v1/screenings/{run_id}")).json()
    assert fetched["thesis_name"] == "UEMOA Agro Growth"
    assert fetched["thesis_snapshot"]["weight_financial"] == 35
    assert fetched["results"][0]["overall_score"] == run["results"][0]["overall_score"]

    # Company screening history
    history = (await async_client.get(f"/api/v1/screenings/company/{c1['id']}")).json()
    assert len(history) == 1
    assert history[0]["screening_name"] == "Screening Q1 2026"
    assert history[0]["rank"] == 1
