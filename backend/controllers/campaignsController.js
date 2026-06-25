const { pool } = require('../config/db');

// ── EMAIL TEMPLATES ───────────────────────────────────────────────────────────
const getTemplates = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM email_templates WHERE is_active = TRUE ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const createTemplate = async (req, res, next) => {
  try {
    const { name, template_type, subject, body_html, body_text, variables } = req.body;
    if (!name || !subject || !body_html) return res.status(400).json({ success: false, message: 'name, subject and body_html required' });
    const [result] = await pool.query(
      'INSERT INTO email_templates (name,template_type,subject,body_html,body_text,variables,created_by) VALUES (?,?,?,?,?,?,?)',
      [name, template_type || 'Custom', subject, body_html, body_text, JSON.stringify(variables || []), req.user?.id || null]
    );
    const [tpl] = await pool.query('SELECT * FROM email_templates WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: tpl[0] });
  } catch (err) { next(err); }
};

const updateTemplate = async (req, res, next) => {
  try {
    const fields = ['name','template_type','subject','body_html','body_text','is_active'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE email_templates SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query('SELECT * FROM email_templates WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

const deleteTemplate = async (req, res, next) => {
  try {
    await pool.query('UPDATE email_templates SET is_active = FALSE WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Template deactivated' });
  } catch (err) { next(err); }
};

// ── CAMPAIGNS ─────────────────────────────────────────────────────────────────
const getCampaigns = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.*, t.name AS template_name, u.name AS created_by_name
      FROM campaigns c
      LEFT JOIN email_templates t ON c.template_id = t.id
      LEFT JOIN users u ON c.created_by = u.id
      ORDER BY c.created_at DESC`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const createCampaign = async (req, res, next) => {
  try {
    const { name, campaign_type, template_id, scheduled_at, target_segment, notes } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name is required' });
    const [result] = await pool.query(
      'INSERT INTO campaigns (name,campaign_type,template_id,scheduled_at,target_segment,notes,created_by) VALUES (?,?,?,?,?,?,?)',
      [name, campaign_type || 'Email', template_id || null, scheduled_at || null, target_segment, notes, req.user?.id || null]
    );
    const [camp] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: camp[0] });
  } catch (err) { next(err); }
};

const updateCampaign = async (req, res, next) => {
  try {
    const fields = ['name','campaign_type','template_id','status','scheduled_at','target_segment','notes'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = ?`); values.push(req.body[f] || null); } });
    if (!updates.length) return res.status(400).json({ success: false, message: 'No fields to update' });
    values.push(req.params.id);
    await pool.query(`UPDATE campaigns SET ${updates.join(', ')} WHERE id = ?`, values);
    const [updated] = await pool.query('SELECT * FROM campaigns WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

// Birthday automation - get clients with birthday today/this month
const getBirthdayClients = async (req, res, next) => {
  try {
    const { scope = 'today' } = req.query;
    let condition = scope === 'month'
      ? "EXTRACT(MONTH FROM date_of_birth) = EXTRACT(MONTH FROM CURRENT_DATE)"
      : "EXTRACT(DOY FROM date_of_birth) = EXTRACT(DOY FROM CURRENT_DATE)";
    const [rows] = await pool.query(
      `SELECT id, full_name, email, phone, date_of_birth, TO_CHAR(date_of_birth, 'Month DD') AS birthday_text
       FROM clients WHERE ${condition} ORDER BY EXTRACT(DAY FROM date_of_birth)`
    );
    res.json({ success: true, count: rows.length, data: rows });
  } catch (err) { next(err); }
};

module.exports = {
  getTemplates, createTemplate, updateTemplate, deleteTemplate,
  getCampaigns, createCampaign, updateCampaign, getBirthdayClients
};
