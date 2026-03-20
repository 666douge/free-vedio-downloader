import asyncio
import logging
import os
import tempfile
from typing import Optional
from fastapi import APIRouter, HTTPException, Query, BackgroundTasks
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.responses import JSONResponse
from pydantic import BaseModel, HttpUrl

from services import VideoInfoExtractor, VideoDownloader

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/video", tags=["video"])


class VideoInfoRequest(BaseModel):
    """视频信息请求"""
    url: str


class VideoInfoResponse(BaseModel):
    """视频信息响应"""
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


class DownloadInfoResponse(BaseModel):
    """下载信息响应"""
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None


@router.post("/info", response_model=VideoInfoResponse)
async def get_video_info(request: VideoInfoRequest):
    """
    获取视频信息
    
    解析视频URL，返回视频的标题、时长、格式列表等信息
    """
    try:
        info = await VideoInfoExtractor.extract_info(request.url)
        return VideoInfoResponse(success=True, data=info)
    except ValueError as e:
        return VideoInfoResponse(success=False, error=str(e))
    except Exception as e:
        logger.exception("Error getting video info")
        return VideoInfoResponse(success=False, error=f"服务器错误: {str(e)[:200]}")


@router.post("/download-info", response_model=DownloadInfoResponse)
async def get_download_info(request: VideoInfoRequest, format_id: Optional[str] = Query(None)):
    """
    获取下载链接信息
    
    返回 { needs_merge } 标记，前端据此判断走哪个下载路径
    """
    try:
        downloader = VideoDownloader()
        info = await downloader.get_download_url(request.url, format_id)
        return DownloadInfoResponse(success=True, data=info)
    except ValueError as e:
        return DownloadInfoResponse(success=False, error=str(e))
    except Exception as e:
        logger.error(f"Error getting download info: {e}")
        return DownloadInfoResponse(success=False, error="服务器内部错误")


@router.post("/download")
async def download_video(request: VideoInfoRequest, format_id: Optional[str] = Query(None)):
    """
    后端代理下载（FFmpeg 合并模式）

    后端调用 yt-dlp + FFmpeg 合并 DASH 分段流，输出完整 MP4，
    然后将文件发送给前端。适用于 B 站等需要合并的视频。
    """
    try:
        downloader = VideoDownloader()
        result = await downloader.download_with_ffmpeg_merge(
            request.url, format_id, tempfile.gettempdir()
        )

        file_path = result['file_path']
        filename = result['filename']

        if not os.path.exists(file_path):
            return JSONResponse(
                status_code=500,
                content={"success": False, "error": "下载文件丢失"}
            )

        file_size = os.path.getsize(file_path)
        logger.info(f"Serving file: {filename} ({file_size} bytes)")

        # RFC 5987 编码：对非 ASCII 字符做 percent-encode，避免 latin-1 错误
        # 同时保留 ASCII 回退
        import urllib.parse
        ascii_name = filename.encode('ascii', 'replace').decode('ascii')
        encoded_name = urllib.parse.quote(filename, safe='')
        cd_header = f'attachment; filename="{ascii_name}"; filename*=UTF-8\'\'{encoded_name}'

        return FileResponse(
            path=file_path,
            filename=filename,
            media_type='video/mp4',
            headers={
                "Content-Length": str(file_size),
                "Content-Disposition": cd_header,
            }
        )
    except ValueError as e:
        return JSONResponse(status_code=400, content={"success": False, "error": str(e)})
    except Exception as e:
        logger.exception("download_video failed")
        return JSONResponse(
            status_code=500,
            content={"success": False, "error": f"下载失败: {str(e)[:200]}"}
        )


@router.get("/stream/{video_id}")
async def stream_video(
    video_id: str,
    url: str = Query(...),
    format_id: Optional[str] = Query(None)
):
    """
    流式下载视频（后端代理模式，已废弃，推荐使用 /download）
    """
    raise HTTPException(
        status_code=410,
        detail="此接口已废弃，请使用 POST /api/video/download"
    )
