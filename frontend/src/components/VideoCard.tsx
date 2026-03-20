import { VideoInfo, formatDuration, formatViewCount, formatFileSize } from '@/lib/api';
import { cn } from '@/lib/utils';
import { 
  Play, 
  Clock, 
  Eye, 
  ThumbsUp, 
  User, 
  Calendar,
  Monitor,
  Smartphone,
  Film
} from 'lucide-react';

interface VideoCardProps {
  info: VideoInfo;
  selectedFormat: string;
  onSelectFormat: (formatId: string) => void;
}

export default function VideoCard({ info, selectedFormat, onSelectFormat }: VideoCardProps) {
  if (!info?.formats) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-6 text-center text-slate-500">
        暂无可用格式信息
      </div>
    );
  }
  // 筛选有视频的格式
  const videoFormats = (info.formats || []).filter(f =>
    f && (f.type === 'video+audio' || f.type === 'video')
  );
  
  // 按分辨率排序
  const sortedFormats = [...videoFormats].sort((a, b) => {
    const heightA = parseInt(a.quality) || 0;
    const heightB = parseInt(b.quality) || 0;
    return heightB - heightA;
  });
  
  // 去重，保留每个分辨率的最佳格式
  const uniqueFormats: Record<string, typeof sortedFormats[0]> = {};
  sortedFormats.forEach(fmt => {
    const key = fmt.quality;
    if (!uniqueFormats[key]) {
      uniqueFormats[key] = fmt;
    }
  });
  
  const displayFormats = Object.values(uniqueFormats).slice(0, 10);
  
  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
      {/* 视频预览区 */}
      <div className="relative aspect-video bg-slate-900">
        {info.thumbnail ? (
          <img 
            src={info.thumbnail} 
            alt={info.title}
            className="w-full h-full object-cover opacity-80"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Film className="w-20 h-20 text-slate-600" />
          </div>
        )}
        
        {/* 播放按钮 */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative">
            <div className="absolute inset-0 bg-white/30 rounded-full animate-pulse-ring" />
            <div className="relative w-20 h-20 bg-white/90 rounded-full flex items-center justify-center backdrop-blur-sm">
              <Play className="w-8 h-8 text-slate-900 ml-1" fill="currentColor" />
            </div>
          </div>
        </div>
        
        {/* 时长 */}
        {info.duration > 0 && (
          <div className="absolute bottom-3 right-3 px-2 py-1 bg-black/70 rounded text-white text-sm font-medium">
            {formatDuration(info.duration)}
          </div>
        )}
      </div>
      
      {/* 视频信息 */}
      <div className="p-6">
        <h2 className="text-xl font-bold text-slate-900 line-clamp-2 mb-4">
          {info.title}
        </h2>
        
        {/* 元信息 */}
        <div className="flex flex-wrap gap-4 text-sm text-slate-500 mb-6">
          {info.uploader && (
            <div className="flex items-center gap-1">
              <User className="w-4 h-4" />
              <span>{info.uploader}</span>
            </div>
          )}
          {info.upload_date && (
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{info.upload_date.slice(0, 4)}-{info.upload_date.slice(4, 6)}-{info.upload_date.slice(6, 8)}</span>
            </div>
          )}
          {info.view_count > 0 && (
            <div className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              <span>{formatViewCount(info.view_count)}次观看</span>
            </div>
          )}
          {info.like_count > 0 && (
            <div className="flex items-center gap-1">
              <ThumbsUp className="w-4 h-4" />
              <span>{formatViewCount(info.like_count)}赞</span>
            </div>
          )}
        </div>
        
        {/* 平台标签 */}
        <div className="mb-6">
          <span className="inline-block px-3 py-1 bg-primary-50 text-primary-600 rounded-full text-sm font-medium">
            {info.extractor_key || info.extractor}
          </span>
        </div>
        
        {/* 格式选择 */}
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-3">选择清晰度</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {displayFormats.map((fmt) => (
              <button
                key={fmt.format_id}
                onClick={() => onSelectFormat(fmt.format_id)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all text-sm",
                  selectedFormat === fmt.format_id
                    ? "border-primary-500 bg-primary-50 text-primary-700"
                    : "border-slate-200 hover:border-slate-300 text-slate-700"
                )}
              >
                {fmt.quality.includes('p') ? (
                  <Monitor className="w-4 h-4" />
                ) : (
                  <Smartphone className="w-4 h-4" />
                )}
                <span className="font-medium">{fmt.quality}</span>
                <span className="text-xs text-slate-400 ml-auto">{fmt.ext}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
