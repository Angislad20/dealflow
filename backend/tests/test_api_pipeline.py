from httpx import AsyncClient


async def test_pipeline_lifecycle_and_event_history(async_client: AsyncClient) -> None:
    company = (
        await async_client.post(
            "/api/v1/companies",
            json={"name": "Teranga Solar Grid SA", "country": "SN", "sector": "energy"},
        )
    ).json()

    create_resp = await async_client.post(
        "/api/v1/pipeline/deals",
        json={
            "company_id": company["id"],
            "stage": "identified",
            "owner_name": "A. Koné",
            "notes": "Cible prioritaire sur le corridor Dakar.",
        },
    )
    assert create_resp.status_code == 201
    deal = create_resp.json()
    deal_id = deal["id"]
    assert deal["company_name"] == "Teranga Solar Grid SA"
    assert len(deal["events"]) == 1
    assert deal["events"][0]["event_type"] == "created"

    # Transition to shortlisted
    patch_resp = await async_client.patch(
        f"/api/v1/pipeline/deals/{deal_id}",
        json={"stage": "shortlisted", "actor": "A. Koné"},
    )
    assert patch_resp.status_code == 200
    updated = patch_resp.json()
    assert updated["stage"] == "shortlisted"
    assert len(updated["events"]) == 2
    assert any(ev["event_type"] == "stage_changed" for ev in updated["events"])

    # Reject with reason
    reject_resp = await async_client.patch(
        f"/api/v1/pipeline/deals/{deal_id}",
        json={
            "stage": "rejected",
            "rejection_reason": "Valorisation attendue trop élevée.",
        },
    )
    assert reject_resp.status_code == 200
    rejected = reject_resp.json()
    assert rejected["stage"] == "rejected"
    assert rejected["rejection_reason"] == "Valorisation attendue trop élevée."

    # Filter by stage
    listed = (await async_client.get("/api/v1/pipeline/deals", params={"stage": "rejected"})).json()
    assert len(listed) == 1

    # Delete deal
    del_resp = await async_client.delete(f"/api/v1/pipeline/deals/{deal_id}")
    assert del_resp.status_code == 204
