import { cn } from '@/lib/utils';

const supportedPlatforms = [
  { name: 'YouTube', icon: '📺', url: 'https://www.youtube.com' },
  { name: '哔哩哔哩', icon: '🎬', url: 'https://www.bilibili.com' },
  { name: '抖音', icon: '🎵', url: 'https://www.douyin.com' },
  { name: '快手', icon: '📱', url: 'https://www.kuaishou.com' },
  { name: '小红书', icon: '📒', url: 'https://www.xiaohongshu.com' },
  { name: '微博', icon: '🌐', url: 'https://weibo.com' },
  { name: 'Twitter/X', icon: '🐦', url: 'https://twitter.com' },
  { name: 'TikTok', icon: '🌍', url: 'https://www.tiktok.com' },
];

export default function PlatformList() {
  return (
    <div className="mt-8 text-center">
      <h3 className="text-sm font-medium text-slate-500 mb-3">支持的平台</h3>
      <div className="flex flex-wrap justify-center gap-2">
        {supportedPlatforms.map((platform) => (
          <a
            key={platform.name}
            href={platform.url}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm",
              "bg-slate-100 text-slate-600 hover:bg-slate-200",
              "transition-colors"
            )}
          >
            <span>{platform.icon}</span>
            <span>{platform.name}</span>
          </a>
        ))}
      </div>
    </div>
  );
}
