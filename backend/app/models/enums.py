from enum import StrEnum


class Sector(StrEnum):
    AGRO_INDUSTRY = "agro_industry"
    TECH_TELECOM = "tech_telecom"
    MANUFACTURING = "manufacturing"
    ENERGY = "energy"
    HEALTHCARE = "healthcare"
    FINANCIAL_SERVICES = "financial_services"
    LOGISTICS_TRANSPORT = "logistics_transport"


class DataSourceType(StrEnum):
    MANUAL = "manual"
    CSV_IMPORT = "csv_import"
    EXCEL_IMPORT = "excel_import"
    PDF_EXTRACTION = "pdf_extraction"
    PUBLIC_API = "public_api"
    PUBLIC_REGISTRY = "public_registry"
    SYNTHETIC = "synthetic"


class ValidationStatus(StrEnum):
    PENDING = "pending"
    VERIFIED = "verified"
    FLAGGED = "flagged"


class DealStage(StrEnum):
    IDENTIFIED = "identified"
    TO_REVIEW = "to_review"
    SHORTLISTED = "shortlisted"
    DEEP_DIVE = "deep_dive"
    REJECTED = "rejected"
