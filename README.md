# Agent Teams Monitor

一个用于监控AI代理团队消息和任务的可视化Web应用。

## 技术栈

- **前端**: React + Vite
- **后端**: Node.js + Express
- **数据库**: SQLite
- **实时通信**: WebSocket

## 项目结构

```
agent-teams-monitor/
├── client/           # 前端应用
│   ├── src/
│   │   ├── components/  # React组件
│   │   ├── pages/       # 页面组件
│   │   ├── hooks/       # 自定义Hooks
│   │   ├── store/       # 状态管理
│   │   └── utils/       # 工具函数
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/           # 后端服务
│   ├── routes/       # API路由
│   ├── index.js      # 服务入口
│   ├── db.js         # 数据库连接
│   ├── watcher.js    # 文件监控
│   └── package.json
├── docs/            # 项目文档
├── schema.sql       # 数据库Schema
└── package.json     # 根目录配置
```

## 快速开始

### 安装依赖

```bash
# 安装根目录依赖
npm install

# 安装前端依赖
cd client && npm install

# 安装后端依赖
cd server && npm install
```

### 启动服务

```bash
# 启动后端（Terminal 1）
cd server
npm start

# 启动前端（Terminal 2）
cd client
npm run dev
```

- 前端访问: http://localhost:5173
- 后端API: http://localhost:3000

## 功能特性

- 团队管理 - 查看和管理AI代理团队
- 消息流可视化 - 实时展示团队消息
- 任务追踪 - 监控任务执行状态
- 时间线视图 - 查看消息历史
