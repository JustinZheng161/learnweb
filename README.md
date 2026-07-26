<p align="center">
  <img src="https://img.shields.io/badge/LearnWeb-学习笔记汇聚平台-blue?style=for-the-badge" alt="LearnWeb" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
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
- **版本管理** — 笔记修改历史追踪，随时回溯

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

### 环境要求

- **Node.js** >= 18.x
- **npm** >= 9.x 或 **yarn** >= 1.22.x

### 安装步骤

```bash
# 1. 克隆仓库
git clone https://github.com/JustinZheng161/learnweb.git
cd learnweb

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
```

启动完成后，访问以下地址：
- **前端**：`http://localhost:5173`
- **后端 API**：`http://localhost:3000`

### 项目结构

```
learnweb/
├── client/                 # 前端源码
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   ├── pages/          # 页面组件
│   │   ├── hooks/          # 自定义 Hooks
│   │   ├── utils/          # 工具函数
│   │   └── App.tsx         # 应用入口
│   ├── index.html
│   └── vite.config.ts
├── server/                 # 后端源码
│   ├── routes/             # API 路由
│   ├── middleware/          # 中间件
│   ├── db/                 # 数据库相关
│   └── index.ts            # 服务入口
├── package.json
└── README.md
```

---

## 🌐 部署

### 生产环境构建

```bash
# 构建前端
npm run build

# 启动生产服务器
npm start
```

### 部署建议

| 平台 | 说明 |
|------|------|
| **Vercel / Netlify** | 适合前端静态资源托管 |
| **Railway / Render** | 全栈应用一键部署 |
| **Docker** | 容器化部署，环境一致性强 |
| **VPS** | 如阿里云、腾讯云等，自由度最高 |

> 💡 **提示**：部署前请确保配置好环境变量，包括数据库路径、JWT 密钥等敏感信息。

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
