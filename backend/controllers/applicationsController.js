const { pool } = require('../config/db');

const appSelect = `
  SELECT a.*, c.full_name AS client_name, c.client_code, e.name AS consultant_name
  FROM applications a
  LEFT JOIN clients c ON a.client_id = c.id
  LEFT JOIN employees e ON a.consultant_id = e.id
`;

const getApplications = async (req, res, next) => {
  try {
    const { status, client_id } = req.query;
    let where = []; let params = [];
    if (status)    { where.push('a.status = ?');    params.push(status); }
    if (client_id) { where.push('a.client_id = ?'); params.push(client_id); }
    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(`${appSelect} ${whereStr} ORDER BY a.created_at DESC`, params);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) { next(err); }
};

const getApplicationById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${appSelect} WHERE a.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Application not found' });
    const [docs] = await pool.query('SELECT * FROM documents WHERE application_id = ?', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], documents: docs } });
  } catch (err) { next(err); }
};

const createApplication = async (req, res, next) => {
  try {
    const { client_id, country, visa_type, intake_date, travel_date,
      application_date, submission_date, decision_date, status, consultant_id, notes } = req.body;
    if (!client_id) return res.status(400).json({ success: false, message: 'client_id is required' });
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM applications');
    const app_code = `APP-${String(cnt + 1).padStart(3, '0')}`;
    const [result] = await pool.query(
      `INSERT INTO applications (app_code,client_id,country,visa_type,intake_date,travel_date,
       application_date,submission_date,decision_date,status,consultant_id,notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [app_code, client_id, country, visa_type, intake_date || null, travel_date || null,
       application_date || null, submission_date || null, decision_date || null,
       status || 'Documents Pending', consultant_id || null, notes]
    );
    const [newApp] = await pool.query(`${appSelect} WHERE a.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newApp[0] });
  } catch (err) { next(err); }
};

const updateApplication = async (req, res, next) => {
  try {
    const fields = ['country','visa_type','intake_date','travel_date','application_date',
      'submission_date','decision_date','status','consultant_id','notes'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f] || null); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE applications SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${appSelect} WHERE a.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteApplication = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM applications WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Application not found' });
    res.json({ success: true, message: 'Application deleted' });
  } catch (err) { next(err); }
};

module.exports = { getApplications, getApplicationById, createApplication, updateApplication, deleteApplication };
