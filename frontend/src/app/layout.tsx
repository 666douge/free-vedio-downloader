import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '万能视频下载器',
  description: '支持多平台的视频下载工具',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
