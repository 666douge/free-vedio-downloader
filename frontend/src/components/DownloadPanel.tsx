'use client';

import { useState } from 'react';
import { Download, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { VideoInfo } from '@/lib/api';
import { cn } from '@/lib/utils';

interface DownloadPanelProps {
  videoInfo: VideoInfo;
  selectedFormat: string;
}

const API_BASE = '/api/video';

export default function DownloadPanel({ videoInfo, selectedFormat }: DownloadPanelProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const handleDownload = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams({ url: videoInfo.webpage_url });
      if (selectedFormat) params.set('format_id', selectedFormat);
      
      const res = await fetch(`${API_BASE}/download?${params}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (!res.ok) {
        let msg = `下载失败 (${res.status})`;
        try {
          const data = await res.json();
          msg = data.error || data.detail || msg;
        } catch {
          msg = await res.text() || msg;
        }
        setError(msg);
        setLoading(false);
        return;
      }
      
      // 从 Content-Disposition 取文件名
      const cd = res.headers.get('Content-Disposition') || '';
      const match = cd.match(/filename="?([^";]+)"?/);
      const filename = match ? decodeURIComponent(match[1]) : `${videoInfo.title}.mp4`;
      
      // 将响应转为 blob 并触发浏览器下载
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      
    } catch (err) {
      console.error('Download error:', err);
      setError(err instanceof Error ? err.message : '下载过程中发生错误');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
      <h3 className="text-lg font-semibold mb-4">下载选项</h3>
      
      <div className="mb-6 p-4 bg-white/10 rounded-xl">
        <div className="text-sm text-slate-300 mb-1">当前选择</div>
        <div className="font-medium">
          {videoInfo.title.slice(0, 30)}{videoInfo.title.length > 30 ? '...' : ''}
        </div>
        {selectedFormat && (
          <div className="mt-1 text-xs text-slate-400">格式 ID: {selectedFormat}</div>
        )}
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-200 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      
      <button
        onClick={handleDownload}
        disabled={loading}
        className={cn(
          "w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-lg",
          "bg-gradient-to-r from-green-500 to-emerald-600",
          "hover:from-green-600 hover:to-emerald-700",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          "shadow-lg shadow-green-500/25 transition-all"
        )}
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>正在下载（请稍候）...</span>
          </>
        ) : (
          <>
            <Download className="w-5 h-5" />
            <span>下载视频</span>
          </>
        )}
      </button>
      
      <p className="mt-3 text-xs text-slate-400 text-center">
        {loading
          ? '后端正在合并视频并生成文件，请耐心等待...'
          : '后端自动调用 FFmpeg 合并视频+音频，输出标准 MP4'}
      </p>
    </div>
  );
}
