/**
 * 任务相关 API 路由
 */

const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * GET /api/tasks
 * 获取任务列表
 * 查询参数:
 *   - teamId: 团队 ID (可选)
 *   - status: 任务状态 (可选): pending, in_progress, completed, deleted
 */
router.get('/', (req, res) => {
  try {
    const { teamId, status } = req.query;

    // 参数验证
    const validStatuses = ['pending', 'in_progress', 'completed', 'deleted'];
    const options = {
      teamId: teamId || null,
      status: validStatuses.includes(status) ? status : null
    };

    const tasks = db.getTasks(options);

    // 解析 JSON 字段并格式化返回数据
    const formattedTasks = tasks.map(task => ({
      ...task,
      blocks: task.blocks ? JSON.parse(task.blocks) : [],
      blocked_by: task.blocked_by ? JSON.parse(task.blocked_by) : []
    }));

    res.json({
      success: true,
      data: formattedTasks
    });
  } catch (error) {
    console.error('[Tasks] 获取任务列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取任务列表失败'
    });
  }
});

/**
 * GET /api/tasks/stats
 * 获取任务统计 (按状态分组)
 */
router.get('/stats', (req, res) => {
  try {
    const { teamId } = req.query;

    // 获取所有任务
    const tasks = db.getTasks({ teamId: teamId || null });

    // 按状态分组统计
    const stats = {
      total: tasks.length,
      pending: 0,
      in_progress: 0,
      completed: 0,
      deleted: 0
    };

    tasks.forEach(task => {
      if (stats.hasOwnProperty(task.status)) {
        stats[task.status]++;
      }
    });

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('[Tasks] 获取任务统计失败:', error);
    res.status(500).json({
      success: false,
      error: '获取任务统计失败'
    });
  }
});

module.exports = router;
