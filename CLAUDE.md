# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Agent Teams Monitor 是一个用于监控 Claude Code Agent Teams 消息和任务的可视化 Web 应用。

## 技术栈

- **前端**: React 19 + Vite + Tailwind CSS 4 + Zustand + React Router
- **后端**: Express + WebSocket (ws) + Chokidar 文件监控 + better-sqlite3
- **数据库**: SQLite (server/data/monitor.db)

## 常用命令

```bash
# 安装所有依赖
npm run install:all

# 同时启动前后端开发服务器
npm run dev

# 单独启动后端 (端口 3001)
cd server && npm run dev

# 单独启动前端 (端口 5173)
cd client && npm run dev

# 构建生产版本
npm run build

# 前端测试
python3 test_frontend.py
```

## 项目架构

### 前端 (client/)
- **入口**: client/src/main.jsx
- **路由**: client/src/App.jsx (React Router)
- **状态管理**: client/src/store/useStore.js (Zustand)
- **API 代理**: Vite 代理 /api 请求到 http://localhost:3001

### 后端 (server/)
- **入口**: server/index.js (Express + WebSocket 服务)
- **文件监控**: server/watcher.js (Chokidar 监控 Claude Teams 目录)
- **数据库**: server/db.js (SQLite 操作)
- **API 路由**:
  - server/routes/teams.js - 团队列表/详情
  - server/routes/messages.js - 消息查询
  - server/routes/tasks.js - 任务状态

### 文件监控逻辑

监控目录: `~/.claude/teams/` 和 `~/.claude/tasks/`

监控文件:
- `teams/*/config.json` - 团队配置
- `teams/*/inboxes/*.json` - 收件箱消息
- `tasks/*/*.json` - 任务文件

变更处理流程: 解析路径 → 读取 JSON → 写入 SQLite → WebSocket 广播

## 数据库表结构

- **teams**: 团队元信息
- **members**: 团队成员
- **messages**: inbox 消息 (含协议消息解析)
- **tasks**: 任务状态 (含依赖关系)

详细见 schema.sql
