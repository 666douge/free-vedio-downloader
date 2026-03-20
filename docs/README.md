# 项目文档

本文档目录为后续功能扩展提供参考。

---

## 文档索引

| 文档 | 内容 |
|------|------|
| **[01 - 需求分析](./01-需求分析.md)** | 产品需求、用户场景、平台支持矩阵、数据结构、非功能性需求 |
| **[02 - 方案设计](./02-方案设计.md)** | 技术架构、API 规范、核心代码模块、设计决策记录 |
| **[03 - 扩展指南](./03-扩展指南.md)** | 具体扩展功能的代码示例和步骤指引 |

---

## 快速参考

### 启动项目

```bash
# 后端
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000

# 前端（另一个终端）
cd frontend
npm install
npm run dev
```

### API 端点

| 端点 | 方法 | 用途 |
|------|------|------|
| `/api/video/info` | POST | 解析视频 URL，获取元信息 |
| `/api/video/download` | POST | 后端代理下载（FFmpeg 合并） |
| `/api/health` | GET | 健康检查 |

### 技术栈

| 层 | 技术 |
|----|------|
| 前端 UI | Next.js 14 + React + Tailwind CSS + Lucide |
| 前端 API 客户端 | fetch + Next.js rewrites |
| 后端框架 | FastAPI + uvicorn |
| 核心逻辑 | yt-dlp + FFmpeg |
| 视频处理 | FFmpeg 7.x |

### 关键坑点

1. **响应体只读一次** — 先 `response.text()` 再 `JSON.parse`，避免 "body already read"
2. **FFmpeg 在 PATH** — yt-dlp 通过 `python -m yt_dlp` 调用，需 FFmpeg 可用
3. **Python 嵌套函数变量** — 用新局部变量（如 `_output_dir`）捕获外层参数
4. **中文文件名编码** — `Content-Disposition` 使用 RFC 5987，避免 `latin-1` 错误
5. **错误响应优先 200** — 业务错误返回 `success: false`，前端统一处理 JSON body
