/**
 * 文件监控模块
 * 使用 chokidar 监控 Claude Code 的 teams 和 tasks 目录变更
 */

const chokidar = require('chokidar');
const path = require('path');
const fs = require('fs');
const db = require('./db');

// Claude Code 数据目录
const CLAUDE_DIR = path.join(process.env.HOME, '.claude');
const TEAMS_DIR = path.join(CLAUDE_DIR, 'teams');
const TASKS_DIR = path.join(CLAUDE_DIR, 'tasks');

/**
 * 从路径中提取团队 ID
 * 例如: ~/.claude/teams/my-team/config.json -> my-team
 */
function extractTeamId(filePath) {
  const relativePath = path.relative(TEAMS_DIR, filePath);
  const parts = relativePath.split(path.sep);
  return parts[0] || null;
}

/**
 * 从路径中提取任务编号
 * 例如: ~/.claude/tasks/my-team/001.json -> 001
 */
function extractTaskInfo(filePath) {
  const relativePath = path.relative(TASKS_DIR, filePath);
  const parts = relativePath.split(path.sep);
  if (parts.length >= 2) {
    // 任务文件名格式: 001.json -> 提取 001
    const fileName = parts[parts.length - 1];
    const taskNum = fileName.replace('.json', '');
    return { teamId: parts[0], taskNum };
  }
  return null;
}

/**
 * 从路径中提取 inbox 信息
 * 例如: ~/.claude/teams/my-team/inboxes/researcher.json -> { teamId: 'my-team', inboxOwner: 'researcher' }
 */
function extractInboxInfo(filePath) {
  const relativePath = path.relative(TEAMS_DIR, filePath);
  const parts = relativePath.split(path.sep);
  if (parts.length >= 3 && parts[1] === 'inboxes') {
    // inbox 文件名格式: researcher.json -> 提取 researcher
    const fileName = parts[parts.length - 1];
    const inboxOwner = fileName.replace('.json', '');
    return { teamId: parts[0], inboxOwner };
  }
  return null;
}

/**
 * 读取并解析 JSON 文件
 */
function readJsonFile(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`[Watcher] 读取文件失败: ${filePath}`, error.message);
    return null;
  }
}

/**
 * 处理团队配置变更
 */
function handleTeamConfigChange(filePath, onChange) {
  const teamId = extractTeamId(filePath);
  if (!teamId) return;

  const config = readJsonFile(filePath);
  if (!config) return;

  console.log(`[Watcher] 团队配置变更: ${teamId}`);

  // 更新数据库中的团队信息
  db.upsertTeam(teamId, config);

  // 如果配置中有成员信息，也更新成员表
  if (config.members && Array.isArray(config.members)) {
    db.upsertMembers(teamId, config.members);
  }

  // 触发回调通知
  if (onChange) {
    onChange({
      event: 'change',
      type: 'team_config',
      teamId,
      data: config
    });
  }
}

/**
 * 处理 inbox 消息变更
 */
function handleInboxChange(filePath, onChange) {
  const inboxInfo = extractInboxInfo(filePath);
  if (!inboxInfo) return;

  const { teamId, inboxOwner } = inboxInfo;
  const messages = readJsonFile(filePath);
  if (!messages || !Array.isArray(messages)) return;

  console.log(`[Watcher] Inbox 变更: ${teamId}/${inboxOwner} (${messages.length} 条消息)`);

  // 同步消息到数据库
  db.syncInboxMessages(teamId, inboxOwner, messages);

  // 获取最新消息用于通知
  const latestMessage = messages[messages.length - 1];

  // 触发回调通知
  if (onChange && latestMessage) {
    onChange({
      event: 'change',
      type: 'inbox',
      teamId,
      data: {
        inboxOwner,
        messageCount: messages.length,
        latestMessage
      }
    });
  }
}

/**
 * 处理任务文件变更
 */
function handleTaskChange(filePath, onChange) {
  const taskInfo = extractTaskInfo(filePath);
  if (!taskInfo) return;

  const { teamId, taskNum } = taskInfo;
  const task = readJsonFile(filePath);
  if (!task) return;

  console.log(`[Watcher] 任务变更: ${teamId}/${taskNum} - ${task.status || 'unknown'}`);

  // 更新数据库中的任务
  // 如果 team_id 对应的团队不存在（独立 session 任务使用 UUID 目录名），
  // 先自动创建占位团队记录，避免外键约束失败
  try {
    const existingTeam = db.getTeamById(teamId);
    if (!existingTeam) {
      console.log(`[Watcher] 自动创建占位团队: ${teamId}`);
      db.upsertTeam(teamId, { name: teamId, description: '自动创建（独立 session 任务）' });
    }
    db.upsertTask(teamId, taskNum, task);
  } catch (error) {
    console.error(`[Watcher] 写入任务到数据库失败: ${teamId}/${taskNum}`, error.message);
  }

  // 触发回调通知
  if (onChange) {
    onChange({
      event: 'change',
      type: 'task',
      teamId,
      data: {
        taskNum,
        ...task
      }
    });
  }
}

/**
 * 处理任务文件删除
 */
function handleTaskUnlink(filePath, onChange) {
  const taskInfo = extractTaskInfo(filePath);
  if (!taskInfo) return;

  const { teamId, taskNum } = taskInfo;
  console.log(`[Watcher] 任务删除: ${teamId}/${taskNum}`);

  // 从数据库中删除任务
  db.deleteTask(teamId, taskNum);

  // 触发回调通知
  if (onChange) {
    onChange({
      event: 'unlink',
      type: 'task',
      teamId,
      data: { taskNum }
    });
  }
}

/**
 * 处理团队目录删除
 */
function handleTeamUnlink(filePath, onChange) {
  const teamId = extractTeamId(filePath);
  if (!teamId) return;

  console.log(`[Watcher] 团队删除: ${teamId}`);

  // 从数据库中删除团队（级联删除相关数据）
  db.deleteTeam(teamId);

  // 触发回调通知
  if (onChange) {
    onChange({
      event: 'unlink',
      type: 'team_config',
      teamId,
      data: null
    });
  }
}

/**
 * 启动文件监控器
 * @param {Function} onChange - 变更回调函数，接收 { event, type, teamId, data }
 * @returns {Object} chokidar watcher 实例
 */
function startWatcher(onChange) {
  console.log('[Watcher] 启动文件监控...');
  console.log(`[Watcher] 监控目录: ${TEAMS_DIR}`);
  console.log(`[Watcher] 监控目录: ${TASKS_DIR}`);

  // 确保监控目录存在
  if (!fs.existsSync(TEAMS_DIR)) {
    fs.mkdirSync(TEAMS_DIR, { recursive: true });
    console.log(`[Watcher] 创建目录: ${TEAMS_DIR}`);
  }
  if (!fs.existsSync(TASKS_DIR)) {
    fs.mkdirSync(TASKS_DIR, { recursive: true });
    console.log(`[Watcher] 创建目录: ${TASKS_DIR}`);
  }

  // 监控 teams 目录 - 使用递归监控整个目录，确保能检测到启动后新建的子目录
  const teamsWatcher = chokidar.watch(TEAMS_DIR, {
    ignored: (filePath) => path.basename(filePath).startsWith('.'), // 仅忽略隐藏文件（按文件名判断）
    persistent: true,
    ignoreInitial: false,     // 启动时处理现有文件
    depth: 3,                 // 监控深度: team/inboxes/file.json
    awaitWriteFinish: {
      stabilityThreshold: 200,
      pollInterval: 100
    }
  });

  // 监控 tasks 目录 - 使用递归监控整个目录
  const tasksWatcher = chokidar.watch(TASKS_DIR, {
    ignored: (filePath) => path.basename(filePath).startsWith('.'), // 仅忽略隐藏文件
    persistent: true,
    ignoreInitial: false,
    depth: 2,                 // 监控深度: team/task.json
    awaitWriteFinish: {
      stabilityThreshold: 200,
      pollInterval: 100
    }
  });

  // Teams 目录事件处理
  teamsWatcher
    .on('add', (filePath) => {
      handleTeamsFileEvent(filePath, onChange);
    })
    .on('change', (filePath) => {
      handleTeamsFileEvent(filePath, onChange);
    })
    .on('unlink', (filePath) => {
      handleTeamsFileUnlink(filePath, onChange);
    })
    .on('error', (error) => {
      console.error('[Watcher] Teams 监控错误:', error);
    });

  // Tasks 目录事件处理
  tasksWatcher
    .on('add', (filePath) => {
      handleTasksFileEvent(filePath, onChange);
    })
    .on('change', (filePath) => {
      handleTasksFileEvent(filePath, onChange);
    })
    .on('unlink', (filePath) => {
      handleTasksFileUnlink(filePath, onChange);
    })
    .on('error', (error) => {
      console.error('[Watcher] Tasks 监控错误:', error);
    });

  console.log('[Watcher] 文件监控已启动');

  return { teamsWatcher, tasksWatcher };
}

/**
 * 判断文件是否为 JSON 文件
 */
function isJsonFile(filePath) {
  return path.extname(filePath).toLowerCase() === '.json';
}

/**
 * 处理 teams 目录下的文件添加/变更事件
 * 递归监控模式下需要根据路径判断文件类型
 */
function handleTeamsFileEvent(filePath, onChange) {
  if (!isJsonFile(filePath)) return;

  const relativePath = path.relative(TEAMS_DIR, filePath);
  const parts = relativePath.split(path.sep);

  if (parts.length === 2 && parts[1] === 'config.json') {
    // 团队配置文件: teams/{teamId}/config.json
    handleTeamConfigChange(filePath, onChange);
  } else if (parts.length === 3 && parts[1] === 'inboxes') {
    // Inbox 消息文件: teams/{teamId}/inboxes/{agent}.json
    handleInboxChange(filePath, onChange);
  }
}

/**
 * 处理 teams 目录下的文件删除事件
 */
function handleTeamsFileUnlink(filePath, onChange) {
  if (!isJsonFile(filePath)) return;

  const relativePath = path.relative(TEAMS_DIR, filePath);
  const parts = relativePath.split(path.sep);

  if (parts.length === 2 && parts[1] === 'config.json') {
    // 团队配置文件被删除，表示团队被删除
    handleTeamUnlink(filePath, onChange);
  }
  // Inbox 文件删除不需要特殊处理，数据库保留历史记录
}

/**
 * 处理 tasks 目录下的文件添加/变更事件
 */
function handleTasksFileEvent(filePath, onChange) {
  if (!isJsonFile(filePath)) return;

  const relativePath = path.relative(TASKS_DIR, filePath);
  const parts = relativePath.split(path.sep);

  // 任务文件: tasks/{teamId}/{taskNum}.json
  if (parts.length === 2) {
    handleTaskChange(filePath, onChange);
  }
}

/**
 * 处理 tasks 目录下的文件删除事件
 */
function handleTasksFileUnlink(filePath, onChange) {
  if (!isJsonFile(filePath)) return;

  const relativePath = path.relative(TASKS_DIR, filePath);
  const parts = relativePath.split(path.sep);

  if (parts.length === 2) {
    handleTaskUnlink(filePath, onChange);
  }
}

/**
 * 停止文件监控
 */
function stopWatcher(watchers) {
  if (watchers) {
    if (watchers.teamsWatcher) {
      watchers.teamsWatcher.close();
    }
    if (watchers.tasksWatcher) {
      watchers.tasksWatcher.close();
    }
    console.log('[Watcher] 文件监控已停止');
  }
}

module.exports = {
  startWatcher,
  stopWatcher
};
