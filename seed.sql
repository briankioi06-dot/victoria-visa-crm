const { pool } = require('../config/db');
const ApiError = require('../utils/ApiError');
const { success, created } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

const listTasks = asyncHandler(async (req, res) => {
  const { status, assignedTo, dueBefore } = req.query;
  const where = [];
  const params = [];
  if (status) { where.push('t.status = ?'); params.push(status); }
  if (assignedTo) { where.push('t.assigned_to = ?'); params.push(assignedTo); }
  if (dueBefore) { where.push('t.due_date <= ?'); params.push(dueBefore); }
  if (req.user.role === 'Visa Consultant') { where.push('t.assigned_to = ?'); params.push(req.user.id); }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT t.*, u.full_name AS assigned_to_name FROM tasks t
     LEFT JOIN users u ON u.id = t.assigned_to
     ${whereSql} ORDER BY t.due_date ASC`,
    params
  );
  return success(res, rows);
});

const createTask = asyncHandler(async (req, res) => {
  const { title, description, assignedTo, relatedType, relatedId, dueDate, priority } = req.body;
  if (!title) throw ApiError.badRequest('title is required');

  const [result] = await pool.query(
    `INSERT INTO tasks (title, description, assigned_to, related_type, related_id, due_date, priority)
     VALUES (?,?,?,?,?,?,?)`,
    [title, description || null, assignedTo || req.user.id, relatedType || null, relatedId || null,
     dueDate || null, priority || 'Medium']
  );
  return created(res, { id: result.insertId }, 'Task created');
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const valid = ['Pending', 'Completed', 'Cancelled'];
  if (!valid.includes(status)) throw ApiError.badRequest(`status must be one of: ${valid.join(', ')}`);

  const completedAt = status === 'Completed' ? ', completed_at = NOW()' : '';
  const [result] = await pool.query(`UPDATE tasks SET status = ?${completedAt} WHERE id = ?`, [status, req.params.id]);
  if (!result.affectedRows) throw ApiError.notFound('Task not found');
  return success(res, null, 'Task updated');
});

const deleteTask = asyncHandler(async (req, res) => {
  const [result] = await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) throw ApiError.notFound('Task not found');
  return success(res, null, 'Task deleted');
});

module.exports = { listTasks, createTask, updateTaskStatus, deleteTask };
