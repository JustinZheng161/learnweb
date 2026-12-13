<p align="center">
  <img src="https://img.shields.io/badge/LearnWeb-学习笔记汇聚平台-blue?style=for-the-badge" alt="LearnWeb" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

<h1 align="center">LearnWeb - 学习笔记汇聚平台</h1>

<p align="center">
  一个专为学习者打造的知识共享社区。无论你是小学生还是研究生，都能在这里找到优质的学习资源，也能将自己的笔记分享给需要的人。知识因分享而更有价值。
</p>

<p align="center">
  <a href="#-功能特性">功能特性</a> •
  <a href="#-技术栈">技术栈</a> •
  <a href="#-快速开始">快速开始</a> •
  <a href="#-部署">部署</a> •
  <a href="#-截图预览">截图预览</a> •
  <a href="#-许可证">许可证</a> •
  <a href="#-联系方式">联系方式</a>
</p>

---

## ✨ 功能特性

### 📄 文档管理
- **多格式笔记创建** — 支持富文本编辑器，轻松创建图文并茂的学习笔记
- **分类与标签** — 按学科、年级、类型等多维度组织笔记，快速检索
- **文件上传与管理** — 支持图片、PDF、Office 文档等多种附件上传

### 🎬 多媒体支持
- **图片画廊** — 支持多图上传与预览
- **视频嵌入** — 在笔记中嵌入教学视频
- **音频笔记** — 支持音频附件，适合语言学习等场景

### 💬 社区互动
- **论坛系统** — 分区讨论，互助答疑
- **评论与点赞** — 对优质笔记进行互动反馈
- **收藏与分享** — 一键收藏好文，生成分享链接
- **用户关注** — 关注优质创作者，获取动态更新

### 🔧 管理后台
- **用户管理** — 角色权限控制（管理员/普通用户）
- **内容审核** — 笔记与评论审核机制
- **数据统计** — 平台使用数据可视化面板
- **分类管理** — 灵活配置笔记分类体系

### 🔒 安全与性能
- **JWT 认证** — 安全的用户认证与会话管理
- **数据验证** — 前后端双重输入校验
- **响应式设计** — 完美适配桌面端与移动端

---

## 🛠️ 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端框架** | React 18 + TypeScript | 组件化开发，类型安全 |
| **构建工具** | Vite | 极速热更新，开箱即用 |
| **样式方案** | Tailwind CSS | 原子化 CSS，快速构建 UI |
| **路由管理** | React Router | 单页应用路由 |
| **图标库** | Lucide React | 轻量美观的图标集 |
| **后端框架** | Express.js | 轻量高效的 Node.js Web 框架 |
| **数据库** | SQLite | 零配置嵌入式数据库 |
| **身份认证** | JWT | JSON Web Token 无状态认证 |
| **文件上传** | Multer | Express 文件中间件 |

---

## 🚀 快速开始

### 本机开发（两个终端）

本说明以 Node.js 24 和配套 npm 为准。客户端和服务端各自有 `package.json` 和 npm 锁文件，不要在仓库根目录安装或启动。

```bash
# 终端 1：从仓库根目录出发
cd server
npm ci
cp .env.example .env
# 在 .env 中把 JWT_SECRET 改成自己的长随机值；不要提交该文件
npm run dev
```

服务端默认在 `http://127.0.0.1:3001` 监听。空数据库会自动初始化，无需运行历史种子脚本。若当前平台没有 SQLite 原生模块的预编译包，安装需要 Python、C/C++ 编译器和 Node 头文件。

```bash
# 终端 2：从仓库根目录出发
cd client
npm ci
npm run dev
```

打开 `http://127.0.0.1:5173`。Vite 把 `/api` 请求发给本机后端。若修改后端的 `PORT`，启动 Vite 时同步设置 `LEARNWEB_API_PORT`。两个 Vite 端口被占用时会报错，不会自行换端口。默认配置不监听局域网或公网。若另外指定前端端口，也需在后端设置
`LEARNWEB_WEB_ORIGIN`（完整来源，例如 `http://127.0.0.1:5174`，末尾不带斜线）。

### 构建与本机验收

```bash
npm --prefix server run build
npm --prefix client run typecheck
npm --prefix client run build
npm --prefix server start
# 另开终端，验证已构建的前端
npm --prefix client run preview
```

构建预览默认在 `http://127.0.0.1:4173`，不是生产服务器。搜索页可切换笔记和论坛，并使用各自的分类。关键词、范围、分类、排序和页码保存在地址中；范围、分类和排序变更后从第一页开始。按回车或点击「搜索」可立即查询，不必等输入停顿；中文输入法组字过程中不会发出查询。按输入的字面文本匹配，例如 `100%` 不会误匹配 `100X`。请求失败可重试；搜索更新期间不展示上一条查询的结果。

Markdown 编辑器保留工具栏和实时预览。常用语言（例如 JavaScript、Python）直接着色，其余语言的词法包在首次遇到时加载。即使扩展包未能加载，仍可编辑、预览和保存原文。此设置不改变已发布笔记的渲染。

需要复跑有内容断言的浏览器检查时，先完成上述两项构建，并准备 Python Playwright 和本机 Chromium。
从仓库根目录执行 `python tests/search_smoke.py --chromium /path/to/chromium`；
加 `--dev` 则改测 Vite 开发模式，`--evidence /path/to/screenshots` 可保存不同屏宽的测试截图。脚本启动独立本机端口和临时 SQLite，只写人工测试数据。
构建预览中可以另跑 `python tests/editor_bundle_smoke.py --chromium /path/to/chromium`，检查首次打开编辑器的 JavaScript 体积、实时预览、保存字段与私密笔记的可见性。

## 🌐 部署

此仓库没有完整部署方案。本机预览不等于上线验收；公开部署前需另行核验附件访问控制、原生依赖、数据库备份恢复、登录配置和 TLS，并通过同源反向代理连接前端与 API。

---

## 📸 截图预览

<!-- 请替换为实际截图 -->
| 首页 | 笔记详情 | 社区论坛 |
|:----:|:--------:|:--------:|
| ![首页](screenshots/home.png) | ![笔记详情](screenshots/detail.png) | ![社区论坛](screenshots/forum.png) |

> 📌 截图待补充，欢迎 PR！

---

## 📄 许可证

本项目基于 [MIT License](LICENSE) 开源。

```
MIT License

Copyright (c) 2024 Justin Zheng

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 📬 联系方式

| 渠道 | 链接 |
|------|------|
| 📧 邮箱 | [justin@costarai.us.ci](mailto:justin@costarai.us.ci) |
| 🐙 GitHub | [JustinZheng161](https://github.com/JustinZheng161) |
| 🐦 Twitter | [@Justin85755](https://x.com/Justin85755) |

如有任何问题或建议，欢迎通过以上方式联系，或直接提交 [Issue](https://github.com/JustinZheng161/learnweb/issues) / [Pull Request](https://github.com/JustinZheng161/learnweb/pulls)。

---

<p align="center">
  如果这个项目对你有帮助，请给一个 ⭐ Star 支持一下！
</p>
