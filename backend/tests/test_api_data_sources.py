from httpx import AsyncClient


async def test_list_data_sources_aggregates_and_filters(async_client: AsyncClient) -> None:
    await async_client.post(
        "/api/v1/companies",
        json={
            "name": "Manual Co",
            "country": "CI",
            "sector": "energy",
            "source_name": "Saisie Analyste",
            "source_type": "manual",
            "validation_status": "verified",
        },
    )

    csv_payload = (
        b"name,country,sector,city,currency,fiscal_year,revenue,ebitda\n"
        b"CSV Co,SN,agro_industry,Dakar,USD,2025,15000000,3000000\n"
    )
    await async_client.post(
        "/api/v1/companies/import",
        files={"file": ("import_q1.csv", csv_payload, "text/csv")},
    )

    all_sources = (await async_client.get("/api/v1/data-sources")).json()
    assert len(all_sources) == 2

    csv_only = (
        await async_client.get("/api/v1/data-sources", params={"source_type": "csv_import"})
    ).json()
    assert len(csv_only) == 1
    assert csv_only[0]["source_name"] == "import_q1.csv"
    assert csv_only[0]["companies_count"] == 1
    assert csv_only[0]["financial_records_count"] == 1
