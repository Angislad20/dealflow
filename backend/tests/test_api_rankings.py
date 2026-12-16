from httpx import AsyncClient


async def test_rankings_empty_when_no_screenings(async_client: AsyncClient) -> None:
    response = await async_client.get("/api/v1/rankings")
    assert response.status_code == 200
    assert response.json() == {"screening_run": None, "items": [], "total": 0}


async def test_rankings_filters_and_company_comparison(async_client: AsyncClient) -> None:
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
                    }
                ],
            },
        )
    ).json()

    c2 = (
        await async_client.post(
            "/api/v1/companies",
            json={
                "name": "Dakar Solar Grid",
                "country": "SN",
                "sector": "energy",
                "founded_year": 2017,
                "employee_count": 150,
                "validation_status": "verified",
                "financial_records": [
                    {
                        "fiscal_year": 2025,
                        "currency": "USD",
                        "revenue": "25000000",
                        "ebitda": "9000000",
                        "net_income": "3500000",
                        "total_debt": "12000000",
                    }
                ],
            },
        )
    ).json()

    thesis = (
        await async_client.post(
            "/api/v1/theses",
            json={
                "name": "West Africa Growth",
                "target_countries": ["CI", "SN"],
                "target_sectors": ["agro_industry", "energy"],
                "min_revenue": "10000000",
            },
        )
    ).json()

    run = (
        await async_client.post(
            "/api/v1/screenings",
            json={"thesis_id": thesis["id"]},
        )
    ).json()

    # Default latest screening
    latest = (await async_client.get("/api/v1/rankings")).json()
    assert latest["screening_run"]["id"] == run["id"]
    assert latest["total"] == 2
    assert latest["items"][0]["reliability_level"] in {"high", "medium", "low"}
    assert latest["items"][0]["evaluated_pillars"] == 4

    # Add a sparse company with no financials and verify min_reliability filter
    await async_client.post(
        "/api/v1/companies",
        json={
            "name": "Sparse Startup CI",
            "country": "CI",
            "sector": "agro_industry",
        },
    )
    run2 = (
        await async_client.post(
            "/api/v1/screenings",
            json={"thesis_id": thesis["id"]},
        )
    ).json()
    high_only = (
        await async_client.get(
            "/api/v1/rankings",
            params={"screening_id": run2["id"], "min_reliability": "high"},
        )
    ).json()
    assert all(item["reliability_level"] == "high" for item in high_only["items"])
    assert all(item["company_name_snapshot"] != "Sparse Startup CI" for item in high_only["items"])

    # Filter by country (explicitly on first run)
    sn_only = (
        await async_client.get(
            "/api/v1/rankings",
            params={"screening_id": run["id"], "country": "SN"},
        )
    ).json()
    assert sn_only["total"] == 1
    assert sn_only["items"][0]["company_name_snapshot"] == "Dakar Solar Grid"

    # Compare specific company_ids
    compare = (
        await async_client.get(
            "/api/v1/rankings",
            params=[
                ("screening_id", run["id"]),
                ("company_ids", c1["id"]),
                ("company_ids", c2["id"]),
            ],
        )
    ).json()
    assert compare["total"] == 2

    # Export CSV and Excel
    csv_export = await async_client.get(
        "/api/v1/rankings/export", params={"format": "csv", "screening_id": run["id"]}
    )
    assert csv_export.status_code == 200
    assert "Fiabilité" in csv_export.text
    assert "Ivoire Cacao SA" in csv_export.text

    xlsx_export = await async_client.get(
        "/api/v1/rankings/export", params={"format": "xlsx", "screening_id": run["id"]}
    )
    assert xlsx_export.status_code == 200
    assert xlsx_export.content[:2] == b"PK"
