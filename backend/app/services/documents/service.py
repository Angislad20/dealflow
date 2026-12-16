import io
import json
import logging
import re
import uuid
from decimal import Decimal, InvalidOperation
from pathlib import Path

from pypdf import PdfReader
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Company, CompanyDocument
from app.schemas.document import CompanyDocumentRead, ExtractedFinancialsProposal
from app.services.documents.ocr import (
    OCR_MARKER,
    detect_extraction_method,
    is_scanned_pdf,
    ocr_pdf_bytes,
)
from app.services.intelligence.provider import get_live_llm_provider

logger = logging.getLogger(__name__)

UPLOAD_ROOT = Path("uploads")
MAX_PDF_BYTES = 15 * 1024 * 1024


def extract_pdf_text(content: bytes) -> tuple[int, str]:
    reader = PdfReader(io.BytesIO(content))
    pages: list[str] = []
    for idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            pages.append(f"[Page {idx}]\n{text}")
    return len(reader.pages), "\n\n".join(pages)


def _to_decimal(val: object) -> Decimal | None:
    if val is None:
        return None
    cleaned = str(val).strip().replace(" ", "").replace(",", ".")
    if not cleaned:
        return None
    try:
        return Decimal(cleaned)
    except InvalidOperation:
        return None


def _regex_extract_amount(text: str, patterns: list[str]) -> Decimal | None:
    for pattern in patterns:
        match = re.search(pattern, text, flags=re.IGNORECASE)
        if match:
            raw = match.group(1).replace(" ", "").replace(",", ".")
            try:
                return Decimal(raw)
            except InvalidOperation:
                continue
    return None


def _fallback_extract_financials(
    doc: CompanyDocument, default_currency: str
) -> ExtractedFinancialsProposal:
    text = doc.extracted_text
    year_match = re.search(r"\b(20[1-3]\d)\b", text)
    fiscal_year = doc.fiscal_year or (int(year_match.group(1)) if year_match else None)

    currency = default_currency
    for code in ("XOF", "GHS", "EUR", "USD"):
        if re.search(rf"\b{code}\b", text):
            currency = code
            break

    revenue = _regex_extract_amount(
        text,
        [
            r"(?:chiffre d'affaires|revenue|ca)\s*[:\-]?\s*([0-9][0-9\s.,]*)",
        ],
    )
    ebitda = _regex_extract_amount(text, [r"ebitda\s*[:\-]?\s*([0-9][0-9\s.,]*)"])
    net_income = _regex_extract_amount(
        text,
        [r"(?:r[ée]sultat net|net income)\s*[:\-]?\s*([0-9][0-9\s.,]*)"],
    )
    total_debt = _regex_extract_amount(
        text,
        [r"(?:dette totale|total debt)\s*[:\-]?\s*([0-9][0-9\s.,]*)"],
    )
    cash = _regex_extract_amount(
        text,
        [r"(?:tr[ée]sorerie|cash)\s*[:\-]?\s*([0-9][0-9\s.,]*)"],
    )
    page_refs = sorted(set(re.findall(r"\[Page \d+\]", text)))[:5]
    ocr_used = text.strip().startswith(OCR_MARKER)
    scanned_unreadable = is_scanned_pdf(doc.page_count, text)

    if scanned_unreadable:
        notes = (
            "PDF scanné détecté sans texte sélectionnable : configurez un fournisseur LLM "
            "multimodal (LLM_API_KEY) pour activer l'OCR automatique, ou complétez les champs."
        )
    elif ocr_used:
        notes = "Extraction via OCR Vision prête pour validation humaine avant enregistrement."
    else:
        notes = "Extraction automatique prête pour validation humaine avant enregistrement."

    return ExtractedFinancialsProposal(
        document_id=doc.id,
        filename=doc.filename,
        fiscal_year=fiscal_year,
        currency=currency,
        revenue=revenue,
        ebitda=ebitda,
        net_income=net_income,
        total_debt=total_debt,
        cash=cash,
        page_references=page_refs,
        notes=notes,
        provider_name="vision-ocr+regex" if ocr_used else "regex-extractor",
        is_scanned=scanned_unreadable,
        ocr_used=ocr_used,
    )


def _to_document_read(doc: CompanyDocument) -> CompanyDocumentRead:
    method = detect_extraction_method(doc.page_count, doc.extracted_text)
    preview = doc.extracted_text.replace(OCR_MARKER, "").replace("\n", " ").strip()[:240]
    return CompanyDocumentRead(
        id=doc.id,
        company_id=doc.company_id,
        filename=doc.filename,
        content_type=doc.content_type,
        file_size=doc.file_size,
        page_count=doc.page_count,
        document_type=doc.document_type,
        fiscal_year=doc.fiscal_year,
        text_preview=preview,
        is_scanned=(method == "ocr_required"),
        extraction_method=method,
        created_at=doc.created_at,
    )


class DocumentService:
    async def list_documents(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> list[CompanyDocumentRead]:
        stmt = (
            select(CompanyDocument)
            .join(Company, CompanyDocument.company_id == Company.id)
            .where(
                CompanyDocument.company_id == company_id,
                Company.organization_id == organization_id,
            )
            .order_by(CompanyDocument.created_at.desc())
        )
        docs = list((await session.execute(stmt)).scalars().all())
        return [_to_document_read(doc) for doc in docs]

    async def upload_pdf(
        self,
        session: AsyncSession,
        *,
        company_id: uuid.UUID,
        organization_id: str = "default",
        filename: str,
        content: bytes,
        document_type: str = "annual_report",
        fiscal_year: int | None = None,
    ) -> CompanyDocumentRead | None:
        company = (
            await session.execute(
                select(Company).where(
                    Company.id == company_id,
                    Company.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        if company is None:
            return None

        page_count, extracted_text = extract_pdf_text(content)
        if is_scanned_pdf(page_count, extracted_text):
            ocr_text, _ = await ocr_pdf_bytes(content)
            if ocr_text:
                extracted_text = ocr_text

        doc_id = uuid.uuid4()
        target_dir = UPLOAD_ROOT / str(company_id)
        target_dir.mkdir(parents=True, exist_ok=True)
        storage_file = target_dir / f"{doc_id}.pdf"
        storage_file.write_bytes(content)

        doc = CompanyDocument(
            id=doc_id,
            company_id=company_id,
            filename=filename,
            content_type="application/pdf",
            file_size=len(content),
            page_count=page_count,
            document_type=document_type,
            fiscal_year=fiscal_year,
            storage_path=str(storage_file),
            extracted_text=extracted_text,
        )
        session.add(doc)
        await session.commit()
        await session.refresh(doc)
        return _to_document_read(doc)

    async def delete_document(
        self,
        session: AsyncSession,
        *,
        company_id: uuid.UUID,
        document_id: uuid.UUID,
        organization_id: str = "default",
    ) -> bool:
        stmt = (
            select(CompanyDocument)
            .join(Company, CompanyDocument.company_id == Company.id)
            .where(
                CompanyDocument.id == document_id,
                CompanyDocument.company_id == company_id,
                Company.organization_id == organization_id,
            )
        )
        doc = (await session.execute(stmt)).scalar_one_or_none()
        if doc is None:
            return False

        path = Path(doc.storage_path)
        if path.exists():
            path.unlink(missing_ok=True)

        await session.delete(doc)
        await session.commit()
        return True

    async def extract_financials(
        self,
        session: AsyncSession,
        *,
        company_id: uuid.UUID,
        document_id: uuid.UUID,
        organization_id: str = "default",
    ) -> ExtractedFinancialsProposal | None:
        stmt = (
            select(CompanyDocument)
            .join(Company, CompanyDocument.company_id == Company.id)
            .where(
                CompanyDocument.id == document_id,
                CompanyDocument.company_id == company_id,
                Company.organization_id == organization_id,
            )
        )
        doc = (await session.execute(stmt)).scalar_one_or_none()
        if doc is None:
            return None

        company = (
            await session.execute(
                select(Company).where(
                    Company.id == company_id,
                    Company.organization_id == organization_id,
                )
            )
        ).scalar_one_or_none()
        default_currency = company.currency if company else "USD"

        if is_scanned_pdf(doc.page_count, doc.extracted_text):
            stored_path = Path(doc.storage_path)
            if stored_path.exists():
                ocr_text, _ = await ocr_pdf_bytes(stored_path.read_bytes())
                if ocr_text:
                    doc.extracted_text = ocr_text
                    await session.commit()
                    await session.refresh(doc)

        ocr_used = doc.extracted_text.strip().startswith(OCR_MARKER)
        provider = get_live_llm_provider()
        if provider is not None and doc.extracted_text.strip():
            system_prompt = (
                "You extract financial figures from corporate PDFs for Private Equity analysts. "
                "Respond ONLY with valid JSON containing keys: fiscal_year (int or null), "
                "currency (3-letter ISO code), revenue, ebitda, net_income, total_debt, cash, "
                "equity (all plain numbers without units or null if absent), "
                "page_references (list of '[Page N]'), notes (short French summary). "
                "NEVER invent any number not explicitly written in the text."
            )
            try:
                llm_res = await provider.complete(
                    system_prompt=system_prompt,
                    user_prompt=doc.extracted_text[:14000],
                    json_mode=True,
                )
                parsed = json.loads(llm_res.content)
                if isinstance(parsed, dict):
                    return ExtractedFinancialsProposal(
                        document_id=doc.id,
                        filename=doc.filename,
                        fiscal_year=(
                            int(parsed["fiscal_year"])
                            if parsed.get("fiscal_year") is not None
                            else doc.fiscal_year
                        ),
                        currency=str(parsed.get("currency") or default_currency).upper()[:3],
                        revenue=_to_decimal(parsed.get("revenue")),
                        ebitda=_to_decimal(parsed.get("ebitda")),
                        net_income=_to_decimal(parsed.get("net_income")),
                        total_debt=_to_decimal(parsed.get("total_debt")),
                        cash=_to_decimal(parsed.get("cash")),
                        equity=_to_decimal(parsed.get("equity")),
                        page_references=[str(p) for p in parsed.get("page_references", [])],
                        notes=str(parsed.get("notes") or "Extraction IA prête pour validation."),
                        provider_name=f"{llm_res.provider_name}/{llm_res.model_name}",
                        is_scanned=False,
                        ocr_used=ocr_used,
                    )
            except Exception as exc:
                logger.warning("PDF LLM extraction fallback (%s): %s", type(exc).__name__, exc)

        return _fallback_extract_financials(doc, default_currency)
