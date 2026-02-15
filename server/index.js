/**
 * Agent Teams Monitor 后端服务主入口
 * 
 * 功能:
 * - Express REST API 服务 (端口 3001)
 * - WebSocket 实时通信服务 (端口 3002)
 * - 文件监控服务 (监控 Claude Code teams/tasks 目录)
 */

const express = require('express');
const cors = require('cors');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

// 导入模块
const db = require('./db');
const { startWatcher, stopWatcher } = require('./watcher');

// 导入路由
const teamsRouter = require('./routes/teams');
const messagesRouter = require('./routes/messages');
const tasksRouter = require('./routes/tasks');

// 配置
const API_PORT = process.env.API_PORT || 3001;
const WS_PORT = process.env.WS_PORT || 3002;

// 创建 Express 应用
const app = express();

// ============ 中间件配置 ============

// CORS 配置 - 允许前端开发服务器访问
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));

// JSON 解析
app.use(express.json());

// 请求日志
app.use((req, res, next) => {
  console.log(`[API] ${req.method} ${req.path}`);
  next();
});

// ============ API 路由 ============

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    }
  });
});

// 挂载路由
app.use('/api/teams', teamsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/tasks', tasksRouter);

// 404 处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: '接口不存在'
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('[API] 错误:', err);
  res.status(500).json({
    success: false,
    error: '服务器内部错误'
  });
});

// ============ WebSocket 服务 ============

const wss = new WebSocket.Server({ port: WS_PORT });

// 存储所有连接的客户端
const clients = new Set();

wss.on('connection', (ws, req) => {
  const clientIp = req.socket.remoteAddress;
  console.log(`[WS] 新客户端连接: ${clientIp}`);
  
  // 添加到客户端集合
  clients.add(ws);

  // 发送欢迎消息
  ws.send(JSON.stringify({
    type: 'connected',
    message: '已连接到 Agent Teams Monitor',
    timestamp: new Date().toISOString()
  }));

  // 处理客户端消息
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString());
      console.log('[WS] 收到消息:', message);

      // 处理初始化请求 - 返回当前所有数据（转换为前端期望的格式）
      if (message.type === 'init') {
        // 转换团队数据：添加成员、消息数、任务数等统计
        const teams = db.getAllTeams().map(t => {
          const config = t.config_json ? JSON.parse(t.config_json) : {};
          const members = db.getTeamMembers(t.id);
          const messageCount = db.getTeamMessageCount(t.id);
          const taskCount = db.getTeamTaskCount(t.id);
          return {
            id: t.id,
            name: t.name || t.id,
            status: members.length > 0 ? 'active' : 'offline',
            agent_count: members.length,
            message_count: messageCount,
            task_count: taskCount,
            agents: members.map(m => m.name || m.id),
            last_active: t.updated_at,
            config
          };
        });

        // 转换消息数据：字段名映射为前端期望格式
        const messages = db.getMessages({ limit: 200 }).map(m => ({
          id: m.id,
          team_id: m.team_id,
          sender: m.from_agent || '系统',
          recipient: m.inbox_owner,
          content: m.text,
          summary: m.summary,
          timestamp: m.timestamp,
          type: m.msg_type,
          color: m.color,
          read: m.read
        }));

        // 解析任务的 JSON 字段，保持与 REST API 返回格式一致
        const tasks = db.getTasks({}).map(task => ({
          ...task,
          blocks: task.blocks ? JSON.parse(task.blocks) : [],
          blocked_by: task.blocked_by ? JSON.parse(task.blocked_by) : []
        }));
        const stats = db.getDashboardStats();

        ws.send(JSON.stringify({
          type: 'init',
          teams,
          messages,
          tasks,
          stats,
          timestamp: new Date().toISOString()
        }));
        console.log(`[WS] 已发送初始数据: ${teams.length} 团队, ${messages.length} 消息, ${tasks.length} 任务`);
      }

      // 处理心跳 ping
      if (message.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
      }

      // 订阅特定团队的更新
      if (message.type === 'subscribe' && message.teamId) {
        ws.teamId = message.teamId;
        console.log(`[WS] 客户端订阅团队: ${message.teamId}`);
      }
    } catch (error) {
      console.error('[WS] 解析消息失败:', error);
    }
  });

  // 处理连接关闭
  ws.on('close', () => {
    console.log(`[WS] 客户端断开连接: ${clientIp}`);
    clients.delete(ws);
  });

  // 处理错误
  ws.on('error', (error) => {
    console.error('[WS] 连接错误:', error);
    clients.delete(ws);
  });
});

/**
 * 广播消息给所有客户端
 * @param {Object} data - 要广播的数据
 */
function broadcast(data) {
  const message = JSON.stringify({
    ...data,
    timestamp: data.timestamp || new Date().toISOString()
  });

  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

/**
 * 广播消息给订阅了特定团队的客户端
 * @param {string} teamId - 团队 ID
 * @param {Object} data - 要广播的数据
 */
function broadcastToTeam(teamId, data) {
  const message = JSON.stringify({
    ...data,
    teamId,
    timestamp: data.timestamp || new Date().toISOString()
  });

  clients.forEach((client) => {
    // 发送给所有客户端或订阅了该团队的客户端
    if (client.readyState === WebSocket.OPEN) {
      if (!client.teamId || client.teamId === teamId) {
        client.send(message);
      }
    }
  });
}

// ============ 文件监控 ============

let watchers = null;

/**
 * 处理文件变更事件
 * 通过 WebSocket 广播给前端
 */
function handleFileChange(changeData) {
  const { event, type, teamId, data } = changeData;

  console.log(`[Watcher] 广播变更: type=${type}, teamId=${teamId}`);

  // 根据变更类型确定 WebSocket 消息类型（与前端 useWebSocket.js 中的类型保持一致）
  let wsType;
  switch (type) {
    case 'team_config':
      wsType = 'team_updated';     // 前端期望 team_updated
      break;
    case 'inbox':
      wsType = 'message';          // 前端期望 message
      break;
    case 'task':
      wsType = 'task_updated';     // 前端期望 task_updated
      break;
    default:
      wsType = 'update';
  }

  // 广播给所有客户端
  broadcastToTeam(teamId, {
    type: wsType,
    teamId,
    data,
    event
  });

  // 同时广播最新统计数据
  broadcast({
    type: 'stats',
    data: db.getDashboardStats()
  });
}

// ============ 启动服务 ============

/**
 * 初始化并启动所有服务
 */
async function start() {
  console.log('========================================');
  console.log('  Agent Teams Monitor 后端服务启动中...');
  console.log('========================================');

  try {
    // 1. 初始化数据库
    console.log('[Server] 初始化数据库...');
    db.initSchema();

    // 2. 启动文件监控
    console.log('[Server] 启动文件监控...');
    watchers = startWatcher(handleFileChange);

    // 3. 启动 HTTP API 服务
    app.listen(API_PORT, () => {
      console.log(`[Server] REST API 服务已启动: http://localhost:${API_PORT}`);
    });

    // 4. WebSocket 服务已在创建时启动
    console.log(`[Server] WebSocket 服务已启动: ws://localhost:${WS_PORT}`);

    console.log('----------------------------------------');
    console.log('[Server] 所有服务启动完成！');
    console.log('----------------------------------------');

  } catch (error) {
    console.error('[Server] 启动失败:', error);
    process.exit(1);
  }
}

// ============ 优雅关闭 ============

/**
 * 优雅关闭所有服务
 */
async function shutdown() {
  console.log('\n[Server] 正在关闭服务...');

  // 停止文件监控
  if (watchers) {
    stopWatcher(watchers);
  }

  // 关闭所有 WebSocket 连接
  wss.clients.forEach((client) => {
    client.close();
  });

  // 关闭 WebSocket 服务器
  wss.close(() => {
    console.log('[Server] WebSocket 服务已关闭');
  });

  // 关闭数据库连接
  db.db.close();
  console.log('[Server] 数据库连接已关闭');

  console.log('[Server] 服务已完全关闭');
  process.exit(0);
}

// 监听关闭信号
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// 启动服务
start();
