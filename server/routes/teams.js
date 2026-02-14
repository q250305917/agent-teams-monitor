/**
 * 团队相关 API 路由
 */

const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * GET /api/teams/stats
 * 获取仪表盘统计数据
 */
router.get('/stats', (req, res) => {
  try {
    const stats = db.getDashboardStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('[Teams] 获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      error: '获取统计数据失败'
    });
  }
});

/**
 * GET /api/teams
 * 获取所有团队列表
 */
router.get('/', (req, res) => {
  try {
    const teams = db.getAllTeams();
    
    // 解析 JSON 字段
    const parsedTeams = teams.map(team => ({
      ...team,
      config_json: team.config_json ? JSON.parse(team.config_json) : null
    }));

    res.json({
      success: true,
      data: parsedTeams
    });
  } catch (error) {
    console.error('[Teams] 获取团队列表失败:', error);
    res.status(500).json({
      success: false,
      error: '获取团队列表失败'
    });
  }
});

/**
 * GET /api/teams/:id
 * 获取单个团队详情
 */
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const team = db.getTeamById(id);

    if (!team) {
      return res.status(404).json({
        success: false,
        error: '团队不存在'
      });
    }

    // 获取团队成员、消息数和任务数
    const members = db.getTeamMembers(id);
    const messageCount = db.getTeamMessageCount(id);
    const taskCount = db.getTeamTaskCount(id);

    // 解析 JSON 字段并增强返回数据
    const parsedTeam = {
      ...team,
      config_json: team.config_json ? JSON.parse(team.config_json) : null,
      members: members.map(m => m.name),
      agents: members.map(m => m.name),
      agent_count: members.length,
      message_count: messageCount,
      task_count: taskCount,
      status: members.length > 0 ? 'active' : 'offline',
    };

    res.json({
      success: true,
      data: parsedTeam
    });
  } catch (error) {
    console.error('[Teams] 获取团队详情失败:', error);
    res.status(500).json({
      success: false,
      error: '获取团队详情失败'
    });
  }
});

module.exports = router;
