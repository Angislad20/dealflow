import base64
import logging
from typing import Literal

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

OCR_MARKER = "[OCR Vision]"
MIN_CHARS_PER_PAGE = 40
MAX_OCR_PDF_BYTES = 10 * 1024 * 1024

OCR_PROMPT = (
    "Perform faithful OCR transcription of this scanned corporate financial PDF. "
    "Preserve tables, fiscal years, currencies, and numbers exactly as printed. "
    "Prefix each page with [Page N]. Do not summarize or invent any figures."
)

ExtractionMethod = Literal["native_text", "vision_ocr", "ocr_required"]


def is_scanned_pdf(page_count: int, extracted_text: str) -> bool:
    """Return True when a PDF has pages but negligible selectable native text."""
    if page_count <= 0:
        return False
    cleaned = extracted_text.strip()
    if cleaned.startswith(OCR_MARKER):
        return False
    if len(cleaned) < MIN_CHARS_PER_PAGE:
        return True
    return (len(cleaned) / page_count) < MIN_CHARS_PER_PAGE


def detect_extraction_method(page_count: int, extracted_text: str) -> ExtractionMethod:
    cleaned = extracted_text.strip()
    if cleaned.startswith(OCR_MARKER):
        return "vision_ocr"
    if is_scanned_pdf(page_count, cleaned):
        return "ocr_required"
    return "native_text"


def _resolve_ocr_backend() -> Literal["gemini", "anthropic", "openai_compatible"] | None:
    if not settings.llm_api_key.strip():
        return None
    provider = settings.llm_provider.strip().lower()
    base_url = settings.llm_base_url.strip().lower()
    if provider == "gemini" or "generativelanguage.googleapis.com" in base_url:
        return "gemini"
    if provider == "anthropic" or "api.anthropic.com" in base_url:
        return "anthropic"
    return "openai_compatible"


async def _ocr_via_gemini(encoded_pdf: str) -> str | None:
    model = settings.llm_model.removeprefix("models/")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": OCR_PROMPT},
                    {"inline_data": {"mime_type": "application/pdf", "data": encoded_pdf}},
                ]
            }
        ],
        "generationConfig": {"temperature": 0.0},
    }
    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            params={"key": settings.llm_api_key.strip()},
            json=payload,
        )
        response.raise_for_status()
        data = response.json()

    candidates = data.get("candidates") or []
    parts = candidates[0].get("content", {}).get("parts", []) if candidates else []
    text = "\n".join(str(part.get("text", "")).strip() for part in parts if part.get("text"))
    return text.strip() or None


async def _ocr_via_anthropic(encoded_pdf: str) -> str | None:
    base = settings.llm_base_url.rstrip("/")
    url = (
        f"{base}/messages"
        if "api.anthropic.com" in base
        else "https://api.anthropic.com/v1/messages"
    )
    payload = {
        "model": settings.llm_model,
        "max_tokens": 4096,
        "temperature": 0.0,
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "document",
                        "source": {
                            "type": "base64",
                            "media_type": "application/pdf",
                            "data": encoded_pdf,
                        },
                    },
                    {"type": "text", "text": OCR_PROMPT},
                ],
            }
        ],
    }
    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            headers={
                "x-api-key": settings.llm_api_key.strip(),
                "anthropic-version": "2023-06-01",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        response.raise_for_status()
        data = response.json()

    blocks = data.get("content") or []
    text = "\n".join(str(b.get("text", "")).strip() for b in blocks if b.get("type") == "text")
    return text.strip() or None


async def _ocr_via_openai_compatible(encoded_pdf: str) -> str | None:
    url = f"{settings.llm_base_url.rstrip('/')}/chat/completions"
    payload = {
        "model": settings.llm_model,
        "temperature": 0.0,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": OCR_PROMPT},
                    {
                        "type": "file",
                        "file": {
                            "filename": "document.pdf",
                            "file_data": f"data:application/pdf;base64,{encoded_pdf}",
                        },
                    },
                ],
            }
        ],
    }
    async with httpx.AsyncClient(timeout=45.0) as client:
        response = await client.post(
            url,
            headers={
                "Authorization": f"Bearer {settings.llm_api_key.strip()}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        response.raise_for_status()
        data = response.json()

    content = str(data["choices"][0]["message"]["content"]).strip()
    return content or None


async def ocr_pdf_bytes(content: bytes) -> tuple[str | None, ExtractionMethod]:
    """Run provider-agnostic multimodal PDF OCR using the configured LLM provider.

    Supports Gemini, Anthropic, and OpenAI-compatible vision endpoints (OpenAI,
    OpenRouter, local gateways). Returns ``(None, "ocr_required")`` when no
    vision-capable provider is configured or the request fails.
    """
    backend = _resolve_ocr_backend()
    if backend is None or len(content) > MAX_OCR_PDF_BYTES:
        return None, "ocr_required"

    encoded_pdf = base64.b64encode(content).decode("ascii")
    try:
        if backend == "gemini":
            text = await _ocr_via_gemini(encoded_pdf)
        elif backend == "anthropic":
            text = await _ocr_via_anthropic(encoded_pdf)
        else:
            text = await _ocr_via_openai_compatible(encoded_pdf)
        if text:
            return f"{OCR_MARKER}\n{text}", "vision_ocr"
    except Exception as exc:
        logger.warning("PDF Vision OCR fallback (%s): %s", type(exc).__name__, exc)

    return None, "ocr_required"
