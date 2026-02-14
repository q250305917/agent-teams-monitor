/**
 * SQLite 数据库操作模块
 * 负责所有数据库的增删改查操作
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// 数据库文件路径
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'monitor.db');

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 初始化数据库连接
const db = new Database(DB_PATH);

// 启用外键约束
db.pragma('journal_mode = WAL');

// 初始化表结构
function initSchema() {
  const schemaPath = path.join(__dirname, '..', 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schema);
  console.log('[DB] 数据库表结构初始化完成');
}

// ============ 团队相关操作 ============

/**
 * 更新或插入团队信息
 */
function upsertTeam(teamId, teamData) {
  const stmt = db.prepare(`
    INSERT INTO teams (id, name, config_json, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      config_json = excluded.config_json,
      updated_at = CURRENT_TIMESTAMP
  `);
  return stmt.run(teamId, teamData.name || teamId, JSON.stringify(teamData));
}

/**
 * 获取所有团队
 */
function getAllTeams() {
  return db.prepare('SELECT * FROM teams ORDER BY updated_at DESC').all();
}

/**
 * 获取单个团队
 */
function getTeamById(teamId) {
  return db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
}

/**
 * 删除团队
 */
function deleteTeam(teamId) {
  return db.prepare('DELETE FROM teams WHERE id = ?').run(teamId);
}

// ============ 成员相关操作 ============

/**
 * 更新团队成员
 */
function upsertMembers(teamId, members) {
  const stmt = db.prepare(`
    INSERT INTO members (id, team_id, name, agent_type, model, color, backend_type, joined_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      team_id = excluded.team_id,
      name = excluded.name,
      agent_type = excluded.agent_type,
      model = excluded.model,
      color = excluded.color,
      backend_type = excluded.backend_type,
      joined_at = excluded.joined_at
  `);

  const insertMany = db.transaction((members) => {
    for (const member of members) {
      stmt.run(
        member.agentId,
        teamId,
        member.name,
        member.agentType,
        member.model,
        member.color,
        member.backendType,
        member.joinedAt ? new Date(member.joinedAt).toISOString() : null
      );
    }
  });

  insertMany(members);
}

// ============ 消息相关操作 ============

/**
 * 插入消息
 */
function insertMessage(teamId, inboxOwner, seq, msgData) {
  // 解析消息类型
  let msgType = 'chat';
  let parsedJson = null;

  if (msgData.text && msgData.text.startsWith('{')) {
    try {
      const parsed = JSON.parse(msgData.text);
      msgType = parsed.type || 'protocol';
      parsedJson = msgData.text;
    } catch (e) {
      // 不是有效的 JSON，保持 chat 类型
    }
  }

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO messages
    (team_id, inbox_owner, seq, from_agent, text, summary, timestamp, color, read, msg_type, parsed_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  return stmt.run(
    teamId,
    inboxOwner,
    seq,
    msgData.from,
    msgData.text,
    msgData.summary,
    msgData.timestamp ? new Date(msgData.timestamp).toISOString() : null,
    msgData.color,
    msgData.read ? 1 : 0,
    msgType,
    parsedJson
  );
}

/**
 * 批量插入 inbox 消息
 */
function syncInboxMessages(teamId, inboxOwner, messages) {
  const insertMany = db.transaction((messages) => {
    messages.forEach((msg, index) => {
      insertMessage(teamId, inboxOwner, index, msg);
    });
  });

  insertMany(messages);
}

/**
 * 获取消息列表
 */
function getMessages(options = {}) {
  const { teamId, msgType, limit = 100, offset = 0 } = options;

  let sql = 'SELECT * FROM messages WHERE 1=1';
  const params = [];

  if (teamId) {
    sql += ' AND team_id = ?';
    params.push(teamId);
  }

  if (msgType) {
    sql += ' AND msg_type = ?';
    params.push(msgType);
  }

  sql += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.prepare(sql).all(...params);
}

/**
 * 获取最近消息数量
 */
function getRecentMessageCount(minutes = 5) {
  return db.prepare(`
    SELECT COUNT(*) as count FROM messages
    WHERE timestamp > datetime('now', '-${minutes} minutes')
  `).get().count;
}

// ============ 任务相关操作 ============

/**
 * 更新或插入任务
 */
function upsertTask(teamId, taskNum, taskData) {
  const taskId = `${teamId}:${taskNum}`;
  const stmt = db.prepare(`
    INSERT INTO tasks (id, team_id, task_num, subject, description, status, blocks, blocked_by, owner, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      subject = excluded.subject,
      description = excluded.description,
      status = excluded.status,
      blocks = excluded.blocks,
      blocked_by = excluded.blocked_by,
      owner = excluded.owner,
      updated_at = CURRENT_TIMESTAMP
  `);

  return stmt.run(
    taskId,
    teamId,
    taskNum,
    taskData.subject,
    taskData.description,
    taskData.status,
    JSON.stringify(taskData.blocks || []),
    JSON.stringify(taskData.blockedBy || []),
    taskData.owner,
    taskData.createdAt || new Date().toISOString()  // created_at 参数
  );
}

/**
 * 获取任务列表
 */
function getTasks(options = {}) {
  const { teamId, status } = options;

  let sql = 'SELECT * FROM tasks WHERE 1=1';
  const params = [];

  if (teamId) {
    sql += ' AND team_id = ?';
    params.push(teamId);
  }

  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }

  sql += ' ORDER BY task_num ASC';

  return db.prepare(sql).all(...params);
}

/**
 * 删除任务
 */
function deleteTask(teamId, taskNum) {
  const taskId = `${teamId}:${taskNum}`;
  return db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
}

// ============ 统计相关 ============

/**
 * 获取仪表盘统计数据
 */
function getDashboardStats() {
  const teams = db.prepare('SELECT COUNT(*) as count FROM teams').get();
  const activeTeams = db.prepare('SELECT COUNT(DISTINCT team_id) as count FROM members').get();
  const messages = db.prepare('SELECT COUNT(*) as count FROM messages').get();
  const tasks = db.prepare('SELECT COUNT(*) as count FROM tasks').get();
  const pendingTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'pending'").get();
  const completedTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'completed'").get();
  const inProgressTasks = db.prepare("SELECT COUNT(*) as count FROM tasks WHERE status = 'in_progress'").get();

  // 字段名与前端 store 保持一致
  return {
    totalTeams: teams.count,
    activeTeams: activeTeams.count,
    totalMessages: messages.count,
    taskCount: tasks.count,
    pendingTasks: pendingTasks.count,
    completedTasks: completedTasks.count,
    inProgressTasks: inProgressTasks.count
  };
}

/**
 * 获取团队的成员列表
 */
function getTeamMembers(teamId) {
  return db.prepare('SELECT * FROM members WHERE team_id = ?').all(teamId);
}

/**
 * 获取团队的消息数量
 */
function getTeamMessageCount(teamId) {
  return db.prepare('SELECT COUNT(*) as count FROM messages WHERE team_id = ?').get(teamId).count;
}

/**
 * 获取团队的任务数量
 */
function getTeamTaskCount(teamId) {
  return db.prepare('SELECT COUNT(*) as count FROM tasks WHERE team_id = ?').get(teamId).count;
}

// 导出模块
module.exports = {
  db,
  initSchema,
  upsertTeam,
  getAllTeams,
  getTeamById,
  deleteTeam,
  upsertMembers,
  getTeamMembers,
  getTeamMessageCount,
  getTeamTaskCount,
  syncInboxMessages,
  getMessages,
  getRecentMessageCount,
  upsertTask,
  getTasks,
  deleteTask,
  getDashboardStats
};
