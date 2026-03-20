'use client';

import VideoInput from './VideoInput';
import VideoCard from './VideoCard';
import DownloadPanel from './DownloadPanel';
import PlatformList from './PlatformList';
import { useState } from 'react';
import { VideoInfo } from '@/lib/api';
import { Download, Zap } from 'lucide-react';

export default function HomePage() {
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [selectedFormat, setSelectedFormat] = useState('');
  
  const handleVideoInfo = (info: VideoInfo) => {
    setVideoInfo(info);
    const formats = info?.formats ?? [];
    if (formats.length > 0) {
      const bestFormat = formats
        .filter(f => f.type === 'video+audio')
        .sort((a, b) => (parseInt(b.quality) || 0) - (parseInt(a.quality) || 0))[0];
      setSelectedFormat(bestFormat?.format_id ?? formats[0].format_id ?? '');
    }
  };
  
  const handleClear = () => {
    setVideoInfo(null);
    setSelectedFormat('');
  };
  
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="py-12 text-center">
        <div className="container mx-auto px-4">
          <div className="inline-flex items-center justify-center gap-2 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/25">
              <Download className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-4xl font-extrabold text-slate-900">
              万能视频下载器
            </h1>
          </div>
          <p className="text-lg text-slate-600 max-w-xl mx-auto">
            轻松下载各大平台的视频，支持多清晰度选择
          </p>
        </div>
      </header>
      
      {/* Search Section */}
      <section className="pb-12">
        <div className="container mx-auto px-4">
          <VideoInput onVideoInfo={handleVideoInfo} onClear={handleClear} />
        </div>
      </section>
      
      {/* Results Section */}
      {videoInfo && (
        <section className="pb-16">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
              {/* Video Card */}
              <div>
                <VideoCard
                  info={videoInfo}
                  selectedFormat={selectedFormat}
                  onSelectFormat={setSelectedFormat}
                />
              </div>
              
              {/* Download Panel */}
              <div>
                <DownloadPanel
                  videoInfo={videoInfo}
                  selectedFormat={selectedFormat}
                />
              </div>
            </div>
          </div>
        </section>
      )}
      
      {/* Platform List */}
      <section className="pb-12">
        <div className="container mx-auto px-4">
          <PlatformList />
        </div>
      </section>
      
      {/* Features */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-8">功能特点</h2>
          <div className="grid sm:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-14 h-14 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-7 h-7 text-primary-600" />
              </div>
              <h3 className="font-semibold mb-2">快速解析</h3>
              <p className="text-sm text-slate-500">先进的解析技术，几秒钟获取视频信息</p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Download className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="font-semibold mb-2">多清晰度</h3>
              <p className="text-sm text-slate-500">支持多种清晰度选择，满足不同需求</p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
              </div>
              <h3 className="font-semibold mb-2">多平台支持</h3>
              <p className="text-sm text-slate-500">支持国内外主流视频平台</p>
            </div>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-6 text-center text-sm text-slate-400">
        <p>万能视频下载器 - 仅供学习使用，请尊重版权</p>
      </footer>
    </main>
  );
}
