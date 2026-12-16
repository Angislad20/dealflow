import uuid

from httpx import AsyncClient


async def test_create_get_update_delete_company(async_client: AsyncClient) -> None:
    create_resp = await async_client.post(
        "/api/v1/companies",
        json={
            "name": "Abidjan Cocoa Mill",
            "country": "ci",
            "sector": "agro_industry",
            "city": "Abidjan",
            "currency": "xof",
            "is_synthetic": True,
            "financial_records": [
                {
                    "fiscal_year": 2025,
                    "currency": "XOF",
                    "revenue": "10000000000.00",
                    "ebitda": "2250000000.00",
                }
            ],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    company_id = created["id"]
    assert created["country"] == "CI"
    assert created["currency"] == "XOF"
    assert created["latest_fiscal_year"] == 2025
    assert created["ebitda_margin"] == "22.50"
    assert created["financial_records"][0]["net_income"] is None

    get_resp = await async_client.get(f"/api/v1/companies/{company_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["name"] == "Abidjan Cocoa Mill"

    patch_resp = await async_client.patch(
        f"/api/v1/companies/{company_id}",
        json={"city": "San-Pédro", "employee_count": 320},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["city"] == "San-Pédro"
    assert patch_resp.json()["employee_count"] == 320

    delete_resp = await async_client.delete(f"/api/v1/companies/{company_id}")
    assert delete_resp.status_code == 204

    missing_resp = await async_client.get(f"/api/v1/companies/{company_id}")
    assert missing_resp.status_code == 404


async def test_list_companies_with_filters(async_client: AsyncClient) -> None:
    await async_client.post(
        "/api/v1/companies",
        json={"name": "Dakar Solar Power", "country": "SN", "sector": "energy"},
    )
    await async_client.post(
        "/api/v1/companies",
        json={"name": "Accra MedLabs", "country": "GH", "sector": "healthcare"},
    )

    by_country = await async_client.get("/api/v1/companies", params={"country": "SN"})
    assert by_country.status_code == 200
    assert by_country.json()["total"] == 1
    assert by_country.json()["items"][0]["name"] == "Dakar Solar Power"

    by_search = await async_client.get("/api/v1/companies", params={"search": "MedLabs"})
    assert by_search.status_code == 200
    assert by_search.json()["total"] == 1
    assert by_search.json()["items"][0]["country"] == "GH"


async def test_upsert_financial_record(async_client: AsyncClient) -> None:
    create_resp = await async_client.post(
        "/api/v1/companies",
        json={"name": "Tema Logistics Hub", "country": "GH", "sector": "logistics_transport"},
    )
    company_id = create_resp.json()["id"]

    put_resp = await async_client.put(
        f"/api/v1/companies/{company_id}/financials",
        json={
            "fiscal_year": 2025,
            "currency": "GHS",
            "revenue": "50000000.00",
            "ebitda": "10000000.00",
        },
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["revenue"] == "50000000.00"

    update_resp = await async_client.put(
        f"/api/v1/companies/{company_id}/financials",
        json={
            "fiscal_year": 2025,
            "currency": "GHS",
            "revenue": "55000000.00",
            "ebitda": "11000000.00",
        },
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["revenue"] == "55000000.00"

    detail = (await async_client.get(f"/api/v1/companies/{company_id}")).json()
    assert len(detail["financial_records"]) == 1
    assert detail["ebitda_margin"] == "20.00"


async def test_import_companies_csv(async_client: AsyncClient) -> None:
    csv_payload = (
        b"name,country,sector,city,currency,fiscal_year,revenue,ebitda,is_synthetic\n"
        b"Lagune FinTech,CI,financial_services,Abidjan,XOF,2025,4200000000,950000000,true\n"
        b"Invalid Sector Co,SN,unknown_sector,Dakar,XOF,2025,1000,200,true\n"
    )

    response = await async_client.post(
        "/api/v1/companies/import",
        files={"file": ("west_africa.csv", csv_payload, "text/csv")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["imported"] == 1
    assert body["skipped"] == 1
    assert len(body["errors"]) == 1
    assert body["errors"][0]["row"] == 3

    listed = (await async_client.get("/api/v1/companies")).json()
    assert listed["total"] == 1
    assert listed["items"][0]["name"] == "Lagune FinTech"
    assert listed["items"][0]["source_type"] == "csv_import"


async def test_get_missing_company_returns_404(async_client: AsyncClient) -> None:
    response = await async_client.get(f"/api/v1/companies/{uuid.uuid4()}")
    assert response.status_code == 404


async def test_import_french_semicolon_csv_and_excel_and_template(
    async_client: AsyncClient,
) -> None:
    import io

    from openpyxl import Workbook

    tpl = await async_client.get("/api/v1/companies/import/template")
    assert tpl.status_code == 200
    assert "chiffre_affaires" in tpl.text

    fr_csv = (
        "nom;pays;secteur;ville;devise;exercice;chiffre_affaires;ebitda\n"
        "Dakar Énergie SA;SN;Énergie;Dakar;USD;2025;22000000;6600000\n"
    ).encode()
    csv_resp = await async_client.post(
        "/api/v1/companies/import",
        files={"file": ("senegal.csv", fr_csv, "text/csv")},
    )
    assert csv_resp.status_code == 200
    assert csv_resp.json()["imported"] == 1

    wb = Workbook()
    ws = wb.active
    assert ws is not None
    ws.append(["Nom", "Pays", "Secteur", "Ville", "Devise", "Exercice", "Chiffre affaires"])
    ws.append(["Accra Tech Hub", "GH", "Tech & Télécoms", "Accra", "USD", 2025, 14000000])
    buf = io.BytesIO()
    wb.save(buf)

    xlsx_resp = await async_client.post(
        "/api/v1/companies/import",
        files={
            "file": (
                "ghana.xlsx",
                buf.getvalue(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            )
        },
    )
    assert xlsx_resp.status_code == 200
    assert xlsx_resp.json()["imported"] == 1


async def test_advanced_filters_and_sorting(async_client: AsyncClient) -> None:
    await async_client.post(
        "/api/v1/companies",
        json={
            "name": "High Margin Co",
            "country": "CI",
            "sector": "energy",
            "currency": "USD",
            "validation_status": "verified",
            "financial_records": [
                {
                    "fiscal_year": 2025,
                    "currency": "USD",
                    "revenue": "40000000",
                    "ebitda": "12000000",
                    "net_income": "6000000",
                }
            ],
        },
    )
    await async_client.post(
        "/api/v1/companies",
        json={
            "name": "Partial Data Co",
            "country": "SN",
            "sector": "agro_industry",
            "currency": "XOF",
            "validation_status": "flagged",
            "financial_records": [
                {
                    "fiscal_year": 2025,
                    "currency": "XOF",
                    "revenue": "10000000",
                    "ebitda": None,
                }
            ],
        },
    )

    margin_filtered = (
        await async_client.get("/api/v1/companies", params={"min_ebitda_margin": "25"})
    ).json()
    assert margin_filtered["total"] == 1
    assert margin_filtered["items"][0]["name"] == "High Margin Co"

    incomplete = (
        await async_client.get("/api/v1/companies", params={"incomplete_only": "true"})
    ).json()
    assert incomplete["total"] == 1
    assert incomplete["items"][0]["name"] == "Partial Data Co"

    sorted_desc = (
        await async_client.get(
            "/api/v1/companies",
            params={"sort_by": "revenue", "sort_dir": "desc"},
        )
    ).json()
    assert [item["name"] for item in sorted_desc["items"]] == [
        "High Margin Co",
        "Partial Data Co",
    ]
