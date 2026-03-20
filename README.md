# 万能视频下载器

一个支持多平台的视频下载工具，基于 FastAPI + Next.js 构建。

## 功能特点

- 支持多平台视频解析（YouTube、B站、抖音、快手等）
- 多种清晰度选择
- 简洁美观的用户界面
- 响应式设计，支持手机和电脑

## 技术栈

- **前端**: Next.js 14 + Tailwind CSS + React
- **后端**: FastAPI + yt-dlp
- **下载方式**: 代理下载模式（流式转发）

## 项目结构

```
free-video-downloader/
├── frontend/              # Next.js 前端
│   ├── src/
│   │   ├── app/           # App Router 页面
│   │   ├── components/    # UI 组件
│   │   └── lib/           # 工具函数和API调用
│   └── package.json
├── backend/               # FastAPI 后端
│   ├── routers/           # API路由
│   ├── services/          # yt-dlp 服务
│   └── main.py
└── README.md
```

## 快速开始

### 1. 启动后端服务

```bash
cd backend
pip install -r requirements.txt
python main.py
```

后端服务将运行在 http://localhost:8000

### 2. 启动前端服务

```bash
cd frontend
npm install
npm run dev
```

前端服务将运行在 http://localhost:3000

### 3. 访问应用

打开浏览器访问 http://localhost:3000

## API 接口

| 接口 | 方法 | 功能 |
|------|------|------|
| `POST /api/video/info` | POST | 解析视频URL，获取视频信息 |
| `POST /api/video/download-info` | POST | 获取下载链接 |
| `GET /api/video/stream/{video_id}` | GET | 流式下载视频 |

## 支持的平台

yt-dlp 支持的所有平台，包括但不限于：

- YouTube / YouTube Music
- 哔哩哔哩
- 抖音 / TikTok
- 快手
- 小红书
- 微博
- Twitter / X
- Facebook
- Instagram
- Vimeo
- 腾讯视频
- 爱奇艺
- 优酷
- 等数百个平台

## 注意事项

1. 请尊重版权，仅将本工具用于学习目的
2. 部分平台可能有下载限制或需要登录
3. 视频下载速度取决于源站和网络状况

## License

MIT License
