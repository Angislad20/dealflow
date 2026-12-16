import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.schemas.document import (
    CompanyDocumentRead,
    DocumentType,
    ExtractedFinancialsProposal,
)
from app.services.documents.service import MAX_PDF_BYTES, DocumentService

router = APIRouter(prefix="/companies/{company_id}/documents", tags=["documents"])
service = DocumentService()


@router.get("", response_model=list[CompanyDocumentRead])
async def list_company_documents(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> list[CompanyDocumentRead]:
    return await service.list_documents(
        db, company_id, organization_id=current_user.organization_id
    )


@router.post("", response_model=CompanyDocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_company_document(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    file: Annotated[UploadFile, File(...)],
    document_type: Annotated[DocumentType, Form()] = "annual_report",
    fiscal_year: Annotated[int | None, Form()] = None,
) -> CompanyDocumentRead:
    filename = file.filename or "document.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Seuls les fichiers PDF (.pdf) sont acceptés.",
        )

    content = await file.read()
    if len(content) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Taille maximale dépassée (15 Mo).",
        )
    if not content.startswith(b"%PDF"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le fichier ne correspond pas à un document PDF valide.",
        )

    try:
        doc = await service.upload_pdf(
            db,
            company_id=company_id,
            organization_id=current_user.organization_id,
            filename=filename,
            content=content,
            document_type=document_type,
            fiscal_year=fiscal_year,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Impossible de lire le document PDF : {exc}",
        ) from exc

    if doc is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return doc


@router.post("/{document_id}/extract-financials", response_model=ExtractedFinancialsProposal)
async def extract_document_financials(
    company_id: uuid.UUID,
    document_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> ExtractedFinancialsProposal:
    proposal = await service.extract_financials(
        db,
        company_id=company_id,
        document_id=document_id,
        organization_id=current_user.organization_id,
    )
    if proposal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return proposal


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_company_document(
    company_id: uuid.UUID,
    document_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> None:
    deleted = await service.delete_document(
        db,
        company_id=company_id,
        document_id=document_id,
        organization_id=current_user.organization_id,
    )
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
