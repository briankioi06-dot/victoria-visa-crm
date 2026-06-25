const { pool } = require('../config/db');

const getEmployees = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT e.*,
        (SELECT COUNT(*) FROM leads WHERE consultant_id = e.id) AS total_leads,
        (SELECT COUNT(*) FROM clients WHERE consultant_id = e.id) AS total_clients,
        (SELECT COUNT(*) FROM leads WHERE consultant_id = e.id AND status='Converted') AS conversions
      FROM employees e WHERE e.is_active = TRUE ORDER BY e.name`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const getEmployeeById = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Employee not found' });
    const [leads] = await pool.query('SELECT id, lead_code, full_name, status, destination, created_at FROM leads WHERE consultant_id = ? ORDER BY created_at DESC LIMIT 10', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], recent_leads: leads } });
  } catch (err) { next(err); }
};

const createEmployee = async (req, res, next) => {
  try {
    const { name, email, phone, role, target_leads, rating } = req.body;
    if (!name || !email) return res.status(400).json({ success: false, message: 'name and email required' });
    const [result] = await pool.query(
      'INSERT INTO employees (name,email,phone,role,target_leads,rating) VALUES (?,?,?,?,?,?)',
      [name, email, phone, role || 'Consultant', target_leads || 10, rating || 4.5]
    );
    const [emp] = await pool.query('SELECT * FROM employees WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: emp[0] });
  } catch (err) { next(err); }
};

const updateEmployee = async (req, res, next) => {
  try {
    const fields = ['name','email','phone','role','target_leads','rating','is_active'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE employees SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query('SELECT * FROM employees WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteEmployee = async (req, res, next) => {
  try {
    await pool.query('UPDATE employees SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Employee deactivated' });
  } catch (err) { next(err); }
};

module.exports = { getEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee };
