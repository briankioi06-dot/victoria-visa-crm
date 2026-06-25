const { pool } = require('../config/db');

const apptSelect = `
  SELECT a.*, c.full_name AS client_name, l.full_name AS lead_name, e.name AS consultant_name
  FROM appointments a
  LEFT JOIN clients c ON a.client_id = c.id
  LEFT JOIN leads l ON a.lead_id = l.id
  LEFT JOIN employees e ON a.consultant_id = e.id
`;

const getAppointments = async (req, res, next) => {
  try {
    const { status, consultant_id, date_from, date_to } = req.query;
    let where = []; let params = [];
    if (status)        { where.push('a.status = ?');             params.push(status); }
    if (consultant_id) { where.push('a.consultant_id = ?');      params.push(consultant_id); }
    if (date_from)     { where.push('a.appointment_date >= ?');  params.push(date_from); }
    if (date_to)       { where.push('a.appointment_date <= ?');  params.push(date_to); }
    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(`${apptSelect} ${whereStr} ORDER BY a.appointment_date ASC, a.appointment_time ASC`, params);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) { next(err); }
};

const getAppointmentById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${apptSelect} WHERE a.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Appointment not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

const createAppointment = async (req, res, next) => {
  try {
    const { title, type, client_id, lead_id, consultant_id,
      appointment_date, appointment_time, duration_mins, location, status, notes } = req.body;
    if (!title || !appointment_date)
      return res.status(400).json({ success: false, message: 'title and appointment_date are required' });
    const [result] = await pool.query(
      `INSERT INTO appointments (title,type,client_id,lead_id,consultant_id,appointment_date,
       appointment_time,duration_mins,location,status,notes,created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [title, type || 'Consultation', client_id || null, lead_id || null,
       consultant_id || null, appointment_date, appointment_time || null,
       duration_mins || 60, location, status || 'Scheduled', notes, req.user?.id || null]
    );
    const [newAppt] = await pool.query(`${apptSelect} WHERE a.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newAppt[0] });
  } catch (err) { next(err); }
};

const updateAppointment = async (req, res, next) => {
  try {
    const fields = ['title','type','client_id','lead_id','consultant_id',
      'appointment_date','appointment_time','duration_mins','location','status','notes'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f] || null); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE appointments SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${apptSelect} WHERE a.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteAppointment = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM appointments WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Appointment not found' });
    res.json({ success: true, message: 'Appointment deleted' });
  } catch (err) { next(err); }
};

module.exports = { getAppointments, getAppointmentById, createAppointment, updateAppointment, deleteAppointment };
