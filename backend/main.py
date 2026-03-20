import logging
import traceback
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routers import video_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    logger = logging.getLogger(__name__)
    logger.info("Starting Universal Video Downloader API...")
    yield
    logger.info("Shutting down...")


app = FastAPI(
    title="Universal Video Downloader API",
    description="支持多平台的视频下载服务",
    version="1.0.0",
    lifespan=lifespan
)

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(video_router)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """确保任何未捕获异常都返回 JSON，避免前端解析失败"""
    logging.getLogger(__name__).error(
        "Unhandled exception: %s\n%s", exc, traceback.format_exc()
    )
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "服务器内部错误",
            "detail": str(exc)[:200],
        },
    )


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "video-downloader"}


@app.get("/")
async def root():
    return {
        "message": "Universal Video Downloader API",
        "docs": "/docs",
        "health": "/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
