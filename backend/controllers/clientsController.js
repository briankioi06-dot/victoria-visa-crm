const { pool } = require('../config/db');

const clientSelect = `
  SELECT c.*, e.name AS consultant_name
  FROM clients c
  LEFT JOIN employees e ON c.consultant_id = e.id
`;

const getClients = async (req, res, next) => {
  try {
    const { search } = req.query;
    let where = ''; let params = [];
    if (search) {
      where = 'WHERE c.full_name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.passport_number LIKE ?';
      const s = `%${search}%`;
      params = [s, s, s, s];
    }
    const [rows] = await pool.query(`${clientSelect} ${where} ORDER BY c.created_at DESC`, params);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) { next(err); }
};

const getClientById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${clientSelect} WHERE c.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Client not found' });
    const [apps] = await pool.query('SELECT * FROM applications WHERE client_id = ? ORDER BY created_at DESC', [req.params.id]);
    const [docs] = await pool.query('SELECT * FROM documents WHERE client_id = ? ORDER BY doc_type', [req.params.id]);
    const [pays] = await pool.query('SELECT * FROM payments WHERE client_id = ? ORDER BY payment_date DESC', [req.params.id]);
    const [comms] = await pool.query('SELECT cm.*, e.name AS consultant_name FROM communications cm LEFT JOIN employees e ON cm.consultant_id = e.id WHERE cm.client_id = ? ORDER BY cm.comm_time DESC', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], applications: apps, documents: docs, payments: pays, communications: comms } });
  } catch (err) { next(err); }
};

const createClient = async (req, res, next) => {
  try {
    const { full_name, passport_number, nationality, date_of_birth, gender,
      education_level, employment_status, marital_status, address,
      emergency_contact, consultant_id, email, phone, lead_id } = req.body;
    if (!full_name) return res.status(400).json({ success: false, message: 'full_name is required' });
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM clients');
    const client_code = `C-${String(cnt + 1).padStart(3, '0')}`;
    const [result] = await pool.query(
      `INSERT INTO clients (client_code,lead_id,full_name,passport_number,nationality,date_of_birth,gender,
       education_level,employment_status,marital_status,address,emergency_contact,consultant_id,email,phone)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [client_code, lead_id || null, full_name, passport_number, nationality, date_of_birth,
       gender, education_level, employment_status, marital_status, address,
       emergency_contact, consultant_id || null, email, phone]
    );
    if (lead_id) await pool.query("UPDATE leads SET status = 'Converted' WHERE id = ?", [lead_id]);
    const [newClient] = await pool.query(`${clientSelect} WHERE c.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newClient[0] });
  } catch (err) { next(err); }
};

const updateClient = async (req, res, next) => {
  try {
    const fields = ['full_name','passport_number','nationality','date_of_birth','gender',
      'education_level','employment_status','marital_status','address','emergency_contact',
      'consultant_id','email','phone'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE clients SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${clientSelect} WHERE c.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteClient = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Client not found' });
    res.json({ success: true, message: 'Client deleted' });
  } catch (err) { next(err); }
};

module.exports = { getClients, getClientById, createClient, updateClient, deleteClient };
