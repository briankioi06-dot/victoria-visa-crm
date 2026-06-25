const { pool } = require('../config/db');

const paySelect = `
  SELECT p.*, c.full_name AS client_name, c.client_code, a.app_code
  FROM payments p
  LEFT JOIN clients c ON p.client_id = c.id
  LEFT JOIN applications a ON p.application_id = a.id
`;

const getPayments = async (req, res, next) => {
  try {
    const { client_id } = req.query;
    const where = client_id ? 'WHERE p.client_id = ?' : '';
    const params = client_id ? [client_id] : [];
    const [rows] = await pool.query(`${paySelect} ${where} ORDER BY p.payment_date DESC`, params);
    const [[summary]] = await pool.query(`SELECT SUM(amount) AS total_amount, SUM(amount_paid) AS total_paid, SUM(amount - amount_paid) AS total_outstanding FROM payments`);
    res.json({ success: true, total: rows.length, summary, data: rows });
  } catch (err) { next(err); }
};

const createPayment = async (req, res, next) => {
  try {
    const { client_id, application_id, service_type, amount, amount_paid, payment_method, payment_date, receipt_number, notes } = req.body;
    if (!client_id || !amount) return res.status(400).json({ success: false, message: 'client_id and amount required' });
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM payments');
    const payment_code = `PAY-${String(cnt + 1).padStart(3, '0')}`;
    const rcpt = receipt_number || `RCP-${String(cnt + 1).padStart(3, '0')}`;
    const [result] = await pool.query(
      `INSERT INTO payments (payment_code,client_id,application_id,service_type,amount,amount_paid,payment_method,payment_date,receipt_number,notes,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [payment_code, client_id, application_id || null, service_type, amount, amount_paid || 0, payment_method || 'M-Pesa', payment_date || null, rcpt, notes, req.user?.id || null]
    );
    const [newPay] = await pool.query(`${paySelect} WHERE p.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newPay[0] });
  } catch (err) { next(err); }
};

const updatePayment = async (req, res, next) => {
  try {
    const fields = ['service_type','amount','amount_paid','payment_method','payment_date','receipt_number','notes'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE payments SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${paySelect} WHERE p.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deletePayment = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM payments WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Payment not found' });
    res.json({ success: true, message: 'Payment deleted' });
  } catch (err) { next(err); }
};

module.exports = { getPayments, createPayment, updatePayment, deletePayment };
