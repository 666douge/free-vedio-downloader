import asyncio
import tempfile
from typing import Optional
from yt_dlp import YoutubeDL
from yt_dlp.utils import DownloadError
import httpx
import logging

logger = logging.getLogger(__name__)


class VideoInfoExtractor:
    """视频信息提取器"""
    
    @staticmethod
    def get_ydl_opts(info_only: bool = True):
        """获取yt-dlp配置，兼容 B 站等站点"""
        opts = {
            'quiet': True,
            'no_warnings': True,
            'extract_flat': False,
            'skip_download': True,
            'no_check_certificate': True,
            'socket_timeout': 30,
            'retries': 3,
        }
        if not info_only:
            opts['format'] = 'bestvideo+bestaudio/best'
        # 仅拉取信息时不强制格式，避免部分站点报错
        return opts
    
    @classmethod
    async def extract_info(cls, url: str) -> dict:
        """
        提取视频信息
        
        Args:
            url: 视频URL
            
        Returns:
            包含视频信息的字典
        """
        loop = asyncio.get_event_loop()
        
        def _extract():
            with YoutubeDL(cls.get_ydl_opts(info_only=True)) as ydl:
                info = ydl.extract_info(url, download=False)
                return cls._format_info(info)
        
        try:
            result = await loop.run_in_executor(None, _extract)
            return result
        except DownloadError as e:
            logger.error(f"Failed to extract video info: {e}")
            raise ValueError(f"无法解析该视频URL: {str(e)}")
        except ValueError:
            raise
        except Exception as e:
            logger.exception("Unexpected error in extract_info")
            raise ValueError(f"解析视频时发生错误: {str(e)}")
    
    @staticmethod
    def _format_info(info: dict) -> dict:
        """格式化视频信息，兼容 B 站等不同站点返回结构"""
        if info is None:
            raise ValueError("未能获取到视频信息")
        if not isinstance(info, dict):
            raise ValueError("视频信息格式异常")
        
        # 处理播放列表：取第一条
        if 'entries' in info and info.get('entries'):
            entries = info['entries']
            if isinstance(entries, list) and len(entries) > 0:
                first = entries[0]
                if isinstance(first, dict):
                    info = first
                # 否则继续用当前 info
        
        # 确保是单视频 dict
        if not isinstance(info, dict):
            raise ValueError("未能解析到有效视频")
        
        # 提取 formats：兼容无 formats、requested_formats（DASH）等
        raw_formats = info.get('formats') or []
        if not raw_formats and info.get('requested_formats'):
            raw_formats = info.get('requested_formats') or []
        if not isinstance(raw_formats, list):
            raw_formats = []
        
        formats = []
        for fmt in raw_formats:
            if not isinstance(fmt, dict):
                continue
            try:
                height = fmt.get('height')
                resolution = fmt.get('resolution') or 'unknown'
                format_info = {
                    'format_id': str(fmt.get('format_id', '')),
                    'ext': str(fmt.get('ext', 'mp4')),
                    'resolution': resolution if isinstance(resolution, str) else 'unknown',
                    'filesize': int(fmt.get('filesize') or fmt.get('content_length') or 0),
                    'tbr': float(fmt.get('tbr') or 0),
                    'vcodec': str(fmt.get('vcodec') or 'none'),
                    'acodec': str(fmt.get('acodec') or 'none'),
                    'fps': float(fmt.get('fps') or 0),
                    'format_note': str(fmt.get('format_note') or ''),
                }
                if height is not None:
                    format_info['quality'] = f"{int(height)}p"
                elif resolution and resolution != 'unknown':
                    format_info['quality'] = str(resolution)
                else:
                    format_info['quality'] = str(fmt.get('format_note') or 'unknown')
                vc = format_info['vcodec']
                ac = format_info['acodec']
                if vc and vc != 'none' and ac and ac != 'none':
                    format_info['type'] = 'video+audio'
                elif vc and vc != 'none':
                    format_info['type'] = 'video'
                elif ac and ac != 'none':
                    format_info['type'] = 'audio'
                else:
                    format_info['type'] = 'unknown'
                formats.append(format_info)
            except (TypeError, ValueError) as e:
                logger.debug(f"Skip invalid format entry: {e}")
                continue
        
        def safe_str(v, default=''):
            return str(v) if v is not None else default
        
        def safe_int(v, default=0):
            try:
                return int(v) if v is not None else default
            except (TypeError, ValueError):
                return default

        return {
            'id': safe_str(info.get('id')),
            'title': safe_str(info.get('title'), 'Unknown'),
            'thumbnail': safe_str(info.get('thumbnail')),
            'description': safe_str(info.get('description')),
            'uploader': safe_str(info.get('uploader') or info.get('uploader_name')),
            'uploader_url': safe_str(info.get('uploader_url')),
            'upload_date': safe_str(info.get('upload_date')),
            'duration': safe_int(info.get('duration')),
            'view_count': safe_int(info.get('view_count')),
            'like_count': safe_int(info.get('like_count')),
            'webpage_url': safe_str(info.get('webpage_url')),
            'extractor': safe_str(info.get('extractor')),
            'extractor_key': safe_str(info.get('extractor_key')),
            'formats': formats,
        }


class VideoDownloader:
    """
    视频下载器 - FFmpeg 合并模式
    
    对 B 站等返回 DASH 分段流的平台，自动调用 FFmpeg 合并视频+音频，
    输出完整可播放的 .mp4 文件。
    """

    def __init__(self, timeout: int = 3600):
        self.timeout = timeout

    async def download_with_ffmpeg_merge(
        self,
        url: str,
        format_id: Optional[str] = None,
        output_dir: Optional[str] = None
    ) -> dict:
        """
        下载视频并用 FFmpeg 合并 DASH 分段流，输出完整 MP4。

        Args:
            url: 视频URL
            format_id: 格式ID（如 B 站的 30080）
            output_dir: 输出目录，默认系统临时目录

        Returns:
            包含本地文件路径、标题、扩展名的字典
        """
        loop = asyncio.get_event_loop()

        def _download():
            import os
            import uuid
            import subprocess
            import re
            import sys

            _output_dir = output_dir if output_dir is not None else tempfile.gettempdir()
            _uid = uuid.uuid4().hex[:8]

            # 用 python -m yt_dlp 保证在正确的 Python 环境中运行
            python_exe = sys.executable
            cmd = [
                python_exe, '-m', 'yt_dlp',
                '-f', 'bestvideo+bestaudio/best',
                '--no-check-certificate',
                '--socket-timeout', '60',
                '--retries', '3',
                '-o', os.path.join(_output_dir, f'{_uid}_%(id)s.%(ext)s'),
                url,
            ]

            logger.info(f"yt-dlp cmd: {' '.join(cmd)}")

            proc = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding='utf-8',
                errors='replace',
            )

            output_lines = []
            merged_file = None
            for line in iter(proc.stdout.readline, ''):
                if line:
                    output_lines.append(line)
                    # yt-dlp 合并完成后会打印: Merging formats into "path/to/file.mp4"
                    if 'Merging formats into' in line:
                        m = re.search(r'"([^"]+\.mp4)"', line)
                        if m and os.path.exists(m.group(1)):
                            merged_file = m.group(1)
                    # 备用：解析输出文件
                    elif 'Destination:' in line:
                        dest = line.split('Destination:')[1].strip()
                        if dest.endswith('.mp4') and os.path.exists(dest):
                            merged_file = dest

            proc.wait()
            returncode = proc.returncode
            full_output = ''.join(output_lines)

            logger.info(f"yt-dlp return code: {returncode}")
            logger.info(f"yt-dlp output (last 500 chars): {full_output[-500:]}")

            if returncode != 0:
                raise ValueError(f"yt-dlp 下载失败 (code={returncode}): {full_output[-300:]}")

            if not merged_file or not os.path.exists(merged_file):
                # 降级搜索
                merged_file = self._find_downloaded_file(_output_dir, f'{_uid}_', '')

            if not merged_file or not os.path.exists(merged_file):
                raise ValueError(
                    f"FFmpeg 合并失败，未找到输出文件\n"
                    f"临时目录: {_output_dir}\n"
                    f"yt-dlp output: {full_output[-500:]}"
                )

            # 获取视频标题
            vid_id = os.path.basename(merged_file).split('_')[1] if '_' in os.path.basename(merged_file) else 'video'
            title = vid_id

            try:
                with YoutubeDL({'quiet': True, 'no_warnings': True, 'skip_download': True}) as ydl:
                    info = ydl.extract_info(url, download=False)
                    if info:
                        if 'entries' in info and info['entries']:
                            info = info['entries'][0]
                        vid_id = info.get('id', vid_id)
                        title = self._sanitize_filename(info.get('title', vid_id))
            except Exception as e:
                logger.warning(f"Failed to extract title: {e}")

            # 重命名为标题 + .mp4
            final_path = os.path.join(_output_dir, f'{title}.mp4')
            if os.path.exists(final_path):
                os.remove(final_path)
            os.rename(merged_file, final_path)
            logger.info(f"Download complete: {final_path} ({os.path.getsize(final_path)} bytes)")

            return {
                'id': vid_id,
                'title': title,
                'file_path': final_path,
                'ext': 'mp4',
                'filename': f'{title}.mp4',
            }

        try:
            result = await loop.run_in_executor(None, _download)
            return result
        except ValueError:
            raise
        except Exception as e:
            logger.exception("download_with_ffmpeg_merge failed")
            raise ValueError(f"下载失败: {str(e)}")

    @staticmethod
    def _sanitize_filename(name: str) -> str:
        """去除文件名中的非法字符"""
        import re
        name = re.sub(r'[\\/:*?"<>|]', '_', name)
        return name.strip() or 'video'

    @staticmethod
    def _find_downloaded_file(output_dir: str, uid_prefix: str, vid_id: str) -> Optional[str]:
        """查找 yt-dlp 下载并合并后的文件"""
        import os
        if not os.path.isdir(output_dir):
            return None
        # 精确匹配: {uid}_{vid_id}.mp4
        if vid_id:
            expected = os.path.join(output_dir, f'{uid_prefix}{vid_id}.mp4')
            if os.path.exists(expected):
                return expected
        # 模糊匹配: 任意 {uid}_*.mp4 文件
        for f in os.listdir(output_dir):
            if f.startswith(uid_prefix) and f.endswith('.mp4'):
                return os.path.join(output_dir, f)
        return None

    async def get_download_url(self, url: str, format_id: Optional[str] = None) -> dict:
        """
        获取下载信息（用于前端直接下载）
        
        对 B 站等 DASH 流，直接返回 { file_path } 供后端提供下载。
        """
        loop = asyncio.get_event_loop()

        def _get_url():
            import os

            # 先尝试直接提取 URL（B 站大部分格式需要 FFmpeg 合并）
            opts: dict = {
                'quiet': True,
                'no_warnings': True,
                'extract_flat': False,
                'skip_download': True,
                'no_check_certificate': True,
                'socket_timeout': 30,
                'retries': 3,
            }

            if format_id:
                opts['format'] = format_id
            else:
                opts['format'] = 'bestvideo+bestaudio/best'

            with YoutubeDL(opts) as ydl:
                info = ydl.extract_info(url, download=False)
                if info is None:
                    raise ValueError("无法获取视频信息")

                if 'entries' in info:
                    info = info['entries'][0] if info['entries'] else info

                raw_ext = info.get('ext', 'mp4')
                # 标准化扩展名
                ext = raw_ext if raw_ext not in ('m4s', 'm4v') else 'mp4'
                title = self._sanitize_filename(info.get('title', 'video'))
                
                # 优先取 direct URL
                direct_url = info.get('url', '')
                if not direct_url:
                    fragments = info.get('fragments') or []
                    if fragments:
                        direct_url = fragments[0].get('url', '')

                return {
                    'id': info.get('id', ''),
                    'title': title,
                    'direct_url': direct_url,
                    'ext': ext,
                    'filename': f'{title}.{ext}',
                    # 标记是否需要 FFmpeg 合并
                    'needs_merge': raw_ext in ('m4s', 'm4v') or not direct_url,
                }

        try:
            result = await loop.run_in_executor(None, _get_url)
            return result
        except Exception as e:
            logger.error(f"Failed to get download URL: {e}")
            raise ValueError(f"获取下载链接失败: {str(e)}")
