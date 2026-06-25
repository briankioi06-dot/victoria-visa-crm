const { pool } = require('../config/db');

const taskSelect = `
  SELECT t.*, e.name AS assigned_name, c.full_name AS client_name, l.full_name AS lead_name
  FROM tasks t
  LEFT JOIN employees e ON t.assigned_to = e.id
  LEFT JOIN clients c ON t.client_id = c.id
  LEFT JOIN leads l ON t.lead_id = l.id
`;

const getTasks = async (req, res, next) => {
  try {
    const { status, priority, assigned_to } = req.query;
    let where = []; let params = [];
    if (status)      { where.push('t.status = ?');      params.push(status); }
    if (priority)    { where.push('t.priority = ?');    params.push(priority); }
    if (assigned_to) { where.push('t.assigned_to = ?'); params.push(assigned_to); }
    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(`${taskSelect} ${whereStr} ORDER BY t.due_date ASC, t.priority ASC`, params);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) { next(err); }
};

const getTaskById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${taskSelect} WHERE t.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, task_type, priority, status,
      assigned_to, client_id, lead_id, due_date } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    const [result] = await pool.query(
      `INSERT INTO tasks (title,description,task_type,priority,status,assigned_to,client_id,lead_id,due_date,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [title, description, task_type || 'Follow Up', priority || 'Medium',
       status || 'Pending', assigned_to || null, client_id || null,
       lead_id || null, due_date || null, req.user?.id || null]
    );
    const [newTask] = await pool.query(`${taskSelect} WHERE t.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newTask[0] });
  } catch (err) { next(err); }
};

const updateTask = async (req, res, next) => {
  try {
    const fields = ['title','description','task_type','priority','status','assigned_to','client_id','lead_id','due_date'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f] || null); } });
    if (req.body.status === 'Completed') { updates.push('completed_at = NOW()'); }
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${taskSelect} WHERE t.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteTask = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Task not found' });
    res.json({ success: true, message: 'Task deleted' });
  } catch (err) { next(err); }
};

module.exports = { getTasks, getTaskById, createTask, updateTask, deleteTask };
