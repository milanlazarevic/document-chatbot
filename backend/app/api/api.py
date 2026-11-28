from fastapi import APIRouter
from app.core.config import settings

api_router = APIRouter()


@api_router.get("/info")
async def info():
    return {
        "project_name": settings.PROJECT_NAME,
        "frontend": settings.CORS_ORIGIN,
    }
