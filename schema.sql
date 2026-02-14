-- Agent Teams Monitor 数据库表结构
-- 数据库文件位置: server/data/monitor.db

-- 团队表：存储团队元信息
CREATE TABLE IF NOT EXISTS teams (
  id TEXT PRIMARY KEY,           -- 目录名（如 "----" 或 UUID）
  name TEXT,                     -- 团队名（如 "验证实验"）
  config_json TEXT,              -- 完整 config.json 内容
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 成员表：存储团队成员
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,           -- agentId
  team_id TEXT NOT NULL,
  name TEXT,
  agent_type TEXT,
  model TEXT,
  color TEXT,
  backend_type TEXT,
  joined_at DATETIME,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- 消息表：存储 inbox 消息
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id TEXT NOT NULL,
  inbox_owner TEXT NOT NULL,     -- 谁的 inbox
  seq INTEGER,                   -- 消息序号（数组索引）
  from_agent TEXT,
  text TEXT,                     -- 原始文本（可能是协议消息 JSON）
  summary TEXT,
  timestamp DATETIME,
  color TEXT,
  read INTEGER DEFAULT 0,
  msg_type TEXT,                 -- 解析后的类型：'chat' / 'idle_notification' / 'shutdown_request' 等
  parsed_json TEXT,              -- 如果是协议消息，存储解析后的 JSON
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- 任务表：存储任务状态
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,           -- "team_id:task_num"
  team_id TEXT NOT NULL,
  task_num INTEGER,
  subject TEXT,
  description TEXT,
  status TEXT,                   -- pending / in_progress / completed / deleted
  blocks TEXT,                   -- JSON 数组
  blocked_by TEXT,               -- JSON 数组
  owner TEXT,
  created_at DATETIME,
  updated_at DATETIME,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- 索引优化查询
CREATE INDEX IF NOT EXISTS idx_messages_team ON messages(team_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_messages_type ON messages(msg_type);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_team ON tasks(team_id);
