/**
 * 消息相关 API 路由
 */

const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * GET /api/messages
 * 获取消息列表
 * 查询参数:
 *   - teamId: 团队 ID (可选)
 *   - msgType: 消息类型 (可选): chat, protocol, message, broadcast, etc.
 *   - limit: 返回数量限制 (默认 100)
 *   - offset: 偏移量 (默认 0)
 */
router.get('/', (req, res) => {
  try {
    const { teamId, msgType, limit = 100, offset = 0 } = req.query;

    // 参数验证
    const options = {
      teamId: teamId || null,
      msgType: msgType || null,
      limit: parseInt(limit, 10) || 100,
      offset: parseInt(offset, 10) || 0
    };

    // 限制最大返回数量
    if (options.limit > 500) {
      options.limit = 500;
    }

    const messages = db.getMessages(options);

    // 解析 JSON 字段并格式化返回数据
    const formattedMessages = messages.map(msg => ({
      ...msg,
      parsed_json: msg.parsed_json ? JSON.parse(msg.parsed_json) : null,
      read: msg.read === 1
    }));

    res.json({
      success: true,
      data: formattedMessages,
      meta: {
        count: formattedMessages.length,
        limit: options.limit,
        offset: options.offset
      }
    });
  } catch (error) {
    console.error('[Messages] 获取消息列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取消息列表失败'
    });
  }
});

/**
 * GET /api/messages/recent
 * 获取最近消息数量 (用于实时监控)
 */
router.get('/recent', (req, res) => {
  try {
    const { minutes = 5 } = req.query;
    const count = db.getRecentMessageCount(parseInt(minutes, 10) || 5);

    res.json({
      success: true,
      data: {
        count,
        minutes: parseInt(minutes, 10) || 5
      }
    });
  } catch (error) {
    console.error('[Messages] 获取最近消息数量失败:', error);
    res.status(500).json({
      success: false,
      error: '获取最近消息数量失败'
    });
  }
});

module.exports = router;
