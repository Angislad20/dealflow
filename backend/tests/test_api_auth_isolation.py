from httpx import AsyncClient


async def test_protected_routes_reject_unauthenticated_requests(anon_client: AsyncClient) -> None:
    for path in (
        "/api/v1/companies",
        "/api/v1/theses",
        "/api/v1/screenings",
        "/api/v1/rankings",
        "/api/v1/pipeline/deals",
        "/api/v1/dashboard/overview",
        "/api/v1/data-sources",
        "/api/v1/auth/me",
    ):
        resp = await anon_client.get(path)
        assert resp.status_code == 401, f"Expected 401 for {path}, got {resp.status_code}"

    # Public routes remain accessible
    assert (await anon_client.get("/api/v1/health")).status_code == 200
    assert (await anon_client.get("/api/v1/fx/rates")).status_code == 200


async def test_register_login_and_strict_organization_isolation(anon_client: AsyncClient) -> None:
    reg_a = await anon_client.post(
        "/api/v1/auth/register",
        json={
            "organization_name": "Alpha Capital CI",
            "full_name": "Alice Kouassi",
            "email": "alice@alpha.ci",
            "password": "alpha-password-123",
        },
    )
    assert reg_a.status_code == 201
    token_a = reg_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    reg_b = await anon_client.post(
        "/api/v1/auth/register",
        json={
            "organization_name": "Beta Ventures SN",
            "full_name": "Babacar Diop",
            "email": "babacar@beta.sn",
            "password": "beta-password-123",
        },
    )
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Login verification
    login_a = await anon_client.post(
        "/api/v1/auth/login",
        json={"email": "alice@alpha.ci", "password": "alpha-password-123"},
    )
    assert login_a.status_code == 200
    assert login_a.json()["organization"]["name"] == "Alpha Capital CI"

    bad_login = await anon_client.post(
        "/api/v1/auth/login",
        json={"email": "alice@alpha.ci", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    # Org A creates a company, thesis, screening, and deal
    company_a = (
        await anon_client.post(
            "/api/v1/companies",
            headers=headers_a,
            json={"name": "Alpha Confidential SA", "country": "CI", "sector": "energy"},
        )
    ).json()

    thesis_a = (
        await anon_client.post(
            "/api/v1/theses",
            headers=headers_a,
            json={"name": "Alpha Thesis", "target_countries": ["CI"]},
        )
    ).json()

    screening_a = (
        await anon_client.post(
            "/api/v1/screenings",
            headers=headers_a,
            json={"thesis_id": thesis_a["id"]},
        )
    ).json()

    await anon_client.post(
        "/api/v1/pipeline/deals",
        headers=headers_a,
        json={"company_id": company_a["id"], "stage": "shortlisted"},
    )

    # Org B MUST NOT see any of Org A's data
    assert (await anon_client.get("/api/v1/companies", headers=headers_b)).json()["total"] == 0
    assert (await anon_client.get("/api/v1/theses", headers=headers_b)).json() == []
    assert (await anon_client.get("/api/v1/screenings", headers=headers_b)).json() == []
    assert (await anon_client.get("/api/v1/rankings", headers=headers_b)).json()["total"] == 0
    assert (await anon_client.get("/api/v1/pipeline/deals", headers=headers_b)).json() == []
    assert (await anon_client.get("/api/v1/data-sources", headers=headers_b)).json() == []

    dash_b = (await anon_client.get("/api/v1/dashboard/overview", headers=headers_b)).json()
    assert dash_b["total_companies"] == 0
    assert dash_b["active_pipeline_deals"] == 0

    # Org B cannot access or mutate Org A's resources by direct ID
    assert (
        await anon_client.get(f"/api/v1/companies/{company_a['id']}", headers=headers_b)
    ).status_code == 404
    assert (
        await anon_client.delete(f"/api/v1/companies/{company_a['id']}", headers=headers_b)
    ).status_code == 404
    assert (
        await anon_client.get(f"/api/v1/screenings/{screening_a['id']}", headers=headers_b)
    ).status_code == 404
