import io
from pathlib import Path

import pytest
from httpx import AsyncClient
from pypdf import PdfWriter

from app.services.documents import service as doc_service_module


def _build_minimal_pdf() -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


async def test_upload_list_extract_and_delete_pdf(
    async_client: AsyncClient,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(doc_service_module, "UPLOAD_ROOT", tmp_path)

    company = (
        await async_client.post(
            "/api/v1/companies",
            json={"name": "Teranga Solar Grid SA", "country": "SN", "sector": "energy"},
        )
    ).json()

    pdf_bytes = _build_minimal_pdf()
    upload_resp = await async_client.post(
        f"/api/v1/companies/{company['id']}/documents",
        files={"file": ("rapport_annuel_2025.pdf", pdf_bytes, "application/pdf")},
        data={"document_type": "annual_report", "fiscal_year": "2025"},
    )
    assert upload_resp.status_code == 201
    doc = upload_resp.json()
    assert doc["filename"] == "rapport_annuel_2025.pdf"
    assert doc["page_count"] == 1
    assert doc["is_scanned"] is True
    assert doc["extraction_method"] == "ocr_required"

    listed = (await async_client.get(f"/api/v1/companies/{company['id']}/documents")).json()
    assert len(listed) == 1

    extract_resp = await async_client.post(
        f"/api/v1/companies/{company['id']}/documents/{doc['id']}/extract-financials"
    )
    assert extract_resp.status_code == 200
    proposal = extract_resp.json()
    assert proposal["fiscal_year"] == 2025
    assert proposal["is_scanned"] is True
    assert proposal["ocr_used"] is False

    del_resp = await async_client.delete(f"/api/v1/companies/{company['id']}/documents/{doc['id']}")
    assert del_resp.status_code == 204

    listed_after = (await async_client.get(f"/api/v1/companies/{company['id']}/documents")).json()
    assert listed_after == []


async def test_scanned_pdf_uses_vision_ocr_when_available(
    async_client: AsyncClient,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(doc_service_module, "UPLOAD_ROOT", tmp_path)

    async def _fake_ocr(_content: bytes) -> tuple[str, str]:
        return (
            "[OCR Vision]\n[Page 1]\nChiffre d'affaires : 25000000 USD\nEBITDA : 6000000 USD\n",
            "vision_ocr",
        )

    monkeypatch.setattr(doc_service_module, "ocr_pdf_bytes", _fake_ocr)

    company = (
        await async_client.post(
            "/api/v1/companies",
            json={"name": "Abidjan Scan Corp", "country": "CI", "sector": "manufacturing"},
        )
    ).json()

    upload_resp = await async_client.post(
        f"/api/v1/companies/{company['id']}/documents",
        files={"file": ("bilan_scan_2025.pdf", _build_minimal_pdf(), "application/pdf")},
        data={"document_type": "financial_statement", "fiscal_year": "2025"},
    )
    assert upload_resp.status_code == 201
    doc = upload_resp.json()
    assert doc["is_scanned"] is False
    assert doc["extraction_method"] == "vision_ocr"

    extract_resp = await async_client.post(
        f"/api/v1/companies/{company['id']}/documents/{doc['id']}/extract-financials"
    )
    assert extract_resp.status_code == 200
    proposal = extract_resp.json()
    assert proposal["ocr_used"] is True
    assert proposal["is_scanned"] is False
    assert proposal["revenue"] == "25000000"
    assert proposal["ebitda"] == "6000000"
