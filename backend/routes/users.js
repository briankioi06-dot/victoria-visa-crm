const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect);

// GET /api/users — list all users (admin only)
router.get('/', requireRole('Super Admin', 'Manager'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, is_active, last_login, created_at FROM users ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

// GET /api/users/:id
router.get('/:id', requireRole('Super Admin', 'Manager'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, name, email, role, is_active, last_login, created_at FROM users WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/users/:id — update role / active status
router.put('/:id', requireRole('Super Admin'), async (req, res, next) => {
  try {
    const { name, role, is_active, password } = req.body;
    const updates = []; const values = [];
    if (name !== undefined)      { updates.push('name = ?');      values.push(name); }
    if (role !== undefined)      { updates.push('role = ?');      values.push(role); }
    if (is_active !== undefined) { updates.push('is_active = ?'); values.push(is_active); }
    if (password)                { updates.push('password_hash = ?'); values.push(await bcrypt.hash(password, 10)); }
    if (!updates.length) return res.status(400).json({ success: false, message: 'Nothing to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query('SELECT id, name, email, role, is_active FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
});

// DELETE /api/users/:id — deactivate
router.delete('/:id', requireRole('Super Admin'), async (req, res, next) => {
  try {
    if (parseInt(req.params.id) === req.user.id)
      return res.status(400).json({ success: false, message: 'Cannot deactivate yourself' });
    await pool.query('UPDATE users SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User deactivated' });
  } catch (err) { next(err); }
});

module.exports = router;
