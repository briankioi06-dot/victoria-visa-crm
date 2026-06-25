const { pool } = require('../config/db');

const leadSelect = `
  SELECT l.*, e.name AS consultant_name
  FROM leads l
  LEFT JOIN employees e ON l.consultant_id = e.id
`;

// GET /api/leads
const getLeads = async (req, res, next) => {
  try {
    const { status, destination, consultant, score, search, limit = 100, offset = 0 } = req.query;
    let where = [];
    let params = [];

    if (status)      { where.push('l.status = ?');            params.push(status); }
    if (destination) { where.push('l.destination = ?');       params.push(destination); }
    if (score)       { where.push('l.score = ?');             params.push(score); }
    if (consultant)  { where.push('e.name = ?');              params.push(consultant); }
    if (search) {
      where.push('(l.full_name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.destination LIKE ?)');
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(`${leadSelect} ${whereStr} ORDER BY l.created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), parseInt(offset)]);
    const [countRows] = await pool.query(`SELECT COUNT(*) AS total FROM leads l LEFT JOIN employees e ON l.consultant_id = e.id ${whereStr}`, params);
    const total = countRows[0].total;

    res.json({ success: true, total, data: rows });
  } catch (err) { next(err); }
};

// GET /api/leads/:id
const getLeadById = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`${leadSelect} WHERE l.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Lead not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
};

// POST /api/leads
const createLead = async (req, res, next) => {
  try {
    const {
      full_name, phone, whatsapp, email, nationality, current_country,
      destination, visa_type, lead_source, platform, campaign,
      consultant_id, status, call_status, score, follow_up_date,
      education, prev_applied, notes
    } = req.body;

    if (!full_name) return res.status(400).json({ success: false, message: 'full_name is required' });

    // Auto-generate lead_code
    const [[{ cnt }]] = await pool.query('SELECT COUNT(*) AS cnt FROM leads');
    const lead_code = `L-${String(cnt + 1).padStart(3, '0')}`;

    const [result] = await pool.query(
      `INSERT INTO leads (lead_code,full_name,phone,whatsapp,email,nationality,current_country,
       destination,visa_type,lead_source,platform,campaign,consultant_id,status,call_status,
       score,follow_up_date,education,prev_applied,notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [lead_code, full_name, phone, whatsapp, email, nationality || 'Kenyan',
       current_country || 'Kenya', destination, visa_type, lead_source, platform,
       campaign, consultant_id || null, status || 'New', call_status || '',
       score || '', follow_up_date || null, education, prev_applied ? 1 : 0, notes]
    );

    const [newLead] = await pool.query(`${leadSelect} WHERE l.id = ?`, [result.insertId]);
    res.status(201).json({ success: true, data: newLead[0] });
  } catch (err) { next(err); }
};

// PUT /api/leads/:id
const updateLead = async (req, res, next) => {
  try {
    const fields = ['full_name','phone','whatsapp','email','nationality','current_country',
      'destination','visa_type','lead_source','platform','campaign','consultant_id',
      'status','call_status','score','follow_up_date','education','prev_applied','notes'];
    const updates = [];
    const values = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); }
    });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query(`${leadSelect} WHERE l.id = ?`, [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

// DELETE /api/leads/:id
const deleteLead = async (req, res, next) => {
  try {
    const [r] = await pool.query('DELETE FROM leads WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ success: false, message: 'Lead not found' });
    res.json({ success: true, message: 'Lead deleted' });
  } catch (err) { next(err); }
};

// GET /api/leads/stats/summary
const getLeadStats = async (req, res, next) => {
  try {
    const [[stats]] = await pool.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status='New') AS new_leads,
        SUM(status='Follow Up') AS follow_up,
        SUM(status='Not Converted') AS not_converted,
        SUM(status='Converted') AS converted,
        SUM(score='Warm') AS warm,
        SUM(score='Cold') AS cold,
        SUM(score='Hot') AS hot,
        SUM(lead_source='Facebook') AS facebook,
        SUM(lead_source='Instagram') AS instagram
      FROM leads
    `);
    const [byDest] = await pool.query(`SELECT destination, COUNT(*) AS count FROM leads GROUP BY destination ORDER BY count DESC`);
    const [byVisa] = await pool.query(`SELECT visa_type, COUNT(*) AS count FROM leads GROUP BY visa_type ORDER BY count DESC`);
    res.json({ success: true, data: { ...stats, byDestination: byDest, byVisaType: byVisa } });
  } catch (err) { next(err); }
};

module.exports = { getLeads, getLeadById, createLead, updateLead, deleteLead, getLeadStats };
