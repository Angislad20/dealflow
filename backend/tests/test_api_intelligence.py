from httpx import AsyncClient


async def test_analyze_company_and_chat_with_sources(async_client: AsyncClient) -> None:
    company = (
        await async_client.post(
            "/api/v1/companies",
            json={
                "name": "Lagune PayTech CI",
                "country": "CI",
                "sector": "financial_services",
                "description": "Infrastructure B2B d'encaissement et de trésorerie UEMOA.",
                "employee_count": 135,
                "validation_status": "verified",
                "financial_records": [
                    {
                        "fiscal_year": 2025,
                        "currency": "USD",
                        "revenue": "18400000",
                        "ebitda": "5150000",
                        "net_income": "3100000",
                        "total_debt": "2800000",
                    }
                ],
            },
        )
    ).json()

    analyze_resp = await async_client.post(
        "/api/v1/intelligence/analyze",
        json={
            "company_id": company["id"],
            "document_title": "Rapport annuel 2025",
            "document_excerpt": "Croissance forte des volumes marchands B2B sur Abidjan.",
        },
    )
    assert analyze_resp.status_code == 201
    analysis = analyze_resp.json()
    assert analysis["analysis_type"] == "document"
    assert "Lagune PayTech CI" in analysis["summary"]
    assert "[S1]" in analysis["summary"]
    assert "[S2]" in analysis["summary"]
    assert len(analysis["sources"]) >= 3
    assert analysis["sources"][0]["id"] == "S1"
    assert analysis["sources"][1]["id"] == "S2"
    assert any("Rapport annuel 2025" in s["label"] for s in analysis["sources"])

    history = (await async_client.get(f"/api/v1/intelligence/company/{company['id']}")).json()
    assert len(history) == 1

    chat_resp = await async_client.post(
        "/api/v1/intelligence/chat",
        json={
            "company_id": company["id"],
            "question": "Quel est le niveau de chiffre d'affaires récent ?",
        },
    )
    assert chat_resp.status_code == 200
    body = chat_resp.json()
    assert "18.4M USD" in body["answer"]
    assert "[S2]" in body["answer"]
    assert len(body["citations"]) >= 2
    assert body["citations"][0]["id"] == "S1"
    assert body["citations"][1]["id"] == "S2"
