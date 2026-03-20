import { useState } from 'react';
import { Download, Loader2, AlertCircle } from 'lucide-react';
import { getVideoInfo, VideoInfo } from '@/lib/api';
import { cn } from '@/lib/utils';

interface VideoInputProps {
  onVideoInfo: (info: VideoInfo) => void;
  onClear: () => void;
}

export default function VideoInput({ onVideoInfo, onClear }: VideoInputProps) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url.trim()) {
      setError('请输入视频链接');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await getVideoInfo(url);
      
      if (response.success && response.data) {
        onVideoInfo(response.data);
      } else {
        setError(response.error || '解析视频失败');
      }
    } catch (err) {
      setError('解析视频时发生错误');
    } finally {
      setLoading(false);
    }
  };
  
  const handleClear = () => {
    setUrl('');
    setError('');
    onClear();
  };
  
  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="relative">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="粘贴视频链接，支持 YouTube、B站、抖音等..."
            className={cn(
              "flex-1 px-5 py-4 text-base rounded-xl border-2 transition-all",
              "border-slate-200 focus:border-primary-500",
              "placeholder:text-slate-400",
              loading && "bg-slate-50"
            )}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className={cn(
              "flex items-center justify-center gap-2 px-8 py-4 text-base font-semibold rounded-xl",
              "bg-primary-500 hover:bg-primary-600 text-white",
              "disabled:bg-slate-300 disabled:cursor-not-allowed",
              "shadow-lg shadow-primary-500/25"
            )}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>解析中...</span>
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>解析视频</span>
              </>
            )}
          </button>
        </div>
        
        {error && (
          <div className="flex items-center gap-2 mt-3 text-red-500 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </form>
  );
}
