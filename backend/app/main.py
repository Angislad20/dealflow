from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.companies import router as companies_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.data_sources import router as data_sources_router
from app.api.routes.documents import router as documents_router
from app.api.routes.fx import router as fx_router
from app.api.routes.health import router as health_router
from app.api.routes.intelligence import router as intelligence_router
from app.api.routes.pipeline import router as pipeline_router
from app.api.routes.rankings import router as rankings_router
from app.api.routes.screenings import router as screenings_router
from app.api.routes.theses import router as theses_router
from app.core.config import settings


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version="2.0.0",
        openapi_url=f"{settings.api_v1_prefix}/openapi.json",
        docs_url=f"{settings.api_v1_prefix}/docs",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router, prefix=settings.api_v1_prefix)
    app.include_router(auth_router, prefix=settings.api_v1_prefix)
    app.include_router(fx_router, prefix=settings.api_v1_prefix)
    app.include_router(dashboard_router, prefix=settings.api_v1_prefix)
    app.include_router(data_sources_router, prefix=settings.api_v1_prefix)
    app.include_router(companies_router, prefix=settings.api_v1_prefix)
    app.include_router(documents_router, prefix=settings.api_v1_prefix)
    app.include_router(theses_router, prefix=settings.api_v1_prefix)
    app.include_router(screenings_router, prefix=settings.api_v1_prefix)
    app.include_router(rankings_router, prefix=settings.api_v1_prefix)
    app.include_router(pipeline_router, prefix=settings.api_v1_prefix)
    app.include_router(intelligence_router, prefix=settings.api_v1_prefix)
    return app


app = create_app()
