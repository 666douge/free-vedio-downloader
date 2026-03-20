const API_BASE = '/api/video';

export interface VideoFormat {
  format_id: string;
  ext: string;
  quality: string;
  resolution?: string;
  filesize: number;
  tbr: number;
  vcodec: string;
  acodec: string;
  fps: number;
  format_note: string;
  type: 'video' | 'audio' | 'video+audio' | 'unknown';
}

export interface VideoInfo {
  id: string;
  title: string;
  thumbnail: string;
  description: string;
  uploader: string;
  uploader_url: string;
  upload_date: string;
  duration: number;
  view_count: number;
  like_count: number;
  webpage_url: string;
  extractor: string;
  extractor_key: string;
  formats: VideoFormat[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function getVideoInfo(url: string): Promise<ApiResponse<VideoInfo>> {
  try {
    const response = await fetch(`${API_BASE}/info`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    });
    
    if (!response.ok) {
      const raw = await response.text();
      let errorMessage = `请求失败 (${response.status})`;
      try {
        const errorData = JSON.parse(raw);
        errorMessage = errorData.error || errorData.detail || errorMessage;
      } catch {
        if (raw) errorMessage = raw;
      }
      return { success: false, error: errorMessage };
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to get video info:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '网络错误，请检查后端服务是否启动' 
    };
  }
}

export async function getDownloadInfo(url: string, formatId?: string): Promise<ApiResponse<{
  id: string;
  title: string;
  direct_url: string;
  ext: string;
  filename: string;
}>> {
  try {
    const params = formatId ? `?format_id=${formatId}` : '';
    const response = await fetch(`${API_BASE}/download-info${params}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url }),
    });
    
    if (!response.ok) {
      const raw = await response.text();
      let errorMessage = `请求失败 (${response.status})`;
      try {
        const errorData = JSON.parse(raw);
        errorMessage = errorData.error || errorData.detail || errorMessage;
      } catch {
        if (raw) errorMessage = raw;
      }
      return { success: false, error: errorMessage };
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to get download info:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : '网络错误' 
    };
  }
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '未知大小';
  
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

export function formatViewCount(count: number): string {
  if (count >= 100000000) {
    return `${(count / 100000000).toFixed(1)}亿`;
  }
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)}万`;
  }
  return count.toString();
}
