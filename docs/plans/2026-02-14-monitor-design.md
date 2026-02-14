# Agent Teams Monitor 设计文档

## 概述

一个基于 Node.js 技术栈的 Web 应用，用于实时监控 Claude Code Agent Teams 产生的日志文件。

## 技术栈

- **前端**: React 18 + Tailwind CSS + Zustand + React Router
- **后端**: Express + WebSocket (ws) + Chokidar + better-sqlite3
- **数据**: SQLite 本地持久化
- **部署**: 本地开发运行

## 项目结构

```
agent-teams-monitor/
├── server/                 # Express 后端
│   ├── index.js           # 入口 + WebSocket 服务
│   ├── watcher.js         # 文件系统监控（chokidar）
│   ├── db.js              # SQLite 数据库操作
│   └── routes/            # REST API
│       ├── teams.js       # 团队列表/详情
│       ├── messages.js    # 消息历史查询
│       └── tasks.js       # 任务状态查询
├── client/                 # React 前端
│   ├── src/
│   │   ├── components/    # UI 组件
│   │   ├── hooks/         # WebSocket hooks
│   │   └── pages/         # 页面
│   └── package.json
├── package.json           # monorepo 根配置
└── schema.sql             # SQLite 表结构
```

## 数据库设计

```sql
-- 团队表
CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT,
  config_json TEXT,
  created_at DATETIME,
  updated_at DATETIME
);

-- 成员表
CREATE TABLE members (
  id TEXT PRIMARY KEY,
  team_id TEXT,
  name TEXT,
  agent_type TEXT,
  model TEXT,
  color TEXT,
  backend_type TEXT,
  joined_at DATETIME,
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- 消息表
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT,
  inbox_owner TEXT,
  seq INTEGER,
  from_agent TEXT,
  text TEXT,
  summary TEXT,
  timestamp DATETIME,
  color TEXT,
  read INTEGER,
  msg_type TEXT,
  parsed_json TEXT,
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- 任务表
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  team_id TEXT,
  task_num INTEGER,
  subject TEXT,
  description TEXT,
  status TEXT,
  blocks TEXT,
  blocked_by TEXT,
  owner TEXT,
  created_at DATETIME,
  updated_at DATETIME,
  FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- 索引
CREATE INDEX idx_messages_team ON messages(team_id, timestamp DESC);
CREATE INDEX idx_messages_type ON messages(msg_type);
CREATE INDEX idx_tasks_status ON tasks(status);
```

## 前端页面

### 1. Teams 页面（仪表盘）
- 活跃团队列表
- 最近消息实时滚动
- 系统状态（WebSocket 连接、监控目录）

### 2. Messages 页面（消息流）
- 消息列表，支持筛选和搜索
- 协议消息解析展示
- 导出功能

### 3. Tasks 页面（任务看板）
- 看板视图 / 列表视图
- 任务状态追踪
- 依赖关系展示

## 核心依赖

```json
{
  "server": {
    "express": "^4.18.2",
    "ws": "^8.16.0",
    "chokidar": "^3.5.3",
    "better-sqlite3": "^9.4.3",
    "cors": "^2.8.5"
  },
  "client": {
    "react": "^18.2.0",
    "react-router-dom": "^6.22.0",
    "tailwindcss": "^3.4.1",
    "@heroicons/react": "^2.1.1",
    "date-fns": "^3.3.1",
    "zustand": "^4.5.0"
  }
}
```

## 文件监控逻辑

监控目录: `~/.claude/teams/` 和 `~/.claude/tasks/`

监控文件:
- `teams/*/config.json` - 团队配置
- `teams/*/inboxes/*.json` - 收件箱消息
- `tasks/*/*.json` - 任务文件

变更事件处理:
1. 解析路径，确定文件类型
2. 读取并解析 JSON
3. 写入 SQLite 数据库
4. 通过 WebSocket 广播变更
