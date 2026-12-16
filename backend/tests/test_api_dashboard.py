from httpx import AsyncClient


async def test_dashboard_overview_metrics_and_alerts(async_client: AsyncClient) -> None:
    company = (
        await async_client.post(
            "/api/v1/companies",
            json={
                "name": "Casamance Cashew Collective",
                "country": "SN",
                "sector": "agro_industry",
                "validation_status": "flagged",
            },
        )
    ).json()

    await async_client.post(
        "/api/v1/pipeline/deals",
        json={"company_id": company["id"], "stage": "to_review"},
    )

    resp = await async_client.get("/api/v1/dashboard/overview")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_companies"] == 1
    assert data["active_pipeline_deals"] == 1
    assert any("Casamance Cashew Collective" in alert["title"] for alert in data["alerts"])
