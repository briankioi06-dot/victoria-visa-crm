const { pool } = require('../config/db');

const getDashboardStats = async (req, res, next) => {
  try {
    const [[leads]] = await pool.query(`
      SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'New') AS new_leads,
        COUNT(*) FILTER (WHERE status = 'Follow Up') AS follow_up,
        COUNT(*) FILTER (WHERE status = 'Not Converted') AS not_converted,
        COUNT(*) FILTER (WHERE status = 'Converted') AS converted,
        COUNT(*) FILTER (WHERE score = 'Warm') AS warm,
        COUNT(*) FILTER (WHERE score = 'Cold') AS cold,
        COUNT(*) FILTER (WHERE lead_source = 'Facebook') AS facebook,
        COUNT(*) FILTER (WHERE lead_source = 'Instagram') AS instagram
      FROM leads`);

    const [[clients]] = await pool.query('SELECT COUNT(*)::int AS total FROM clients');
    const [[apps]] = await pool.query(`
      SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Approved') AS approved,
        COUNT(*) FILTER (WHERE status = 'Rejected') AS rejected,
        COUNT(*) FILTER (WHERE status NOT IN ('Approved','Rejected','Closed')) AS in_progress
      FROM applications`);
    const [[payments]] = await pool.query(`
      SELECT
        COALESCE(SUM(amount), 0) AS total_revenue,
        COALESCE(SUM(CASE WHEN amount_paid > 0 THEN amount ELSE 0 END), 0) AS total_collected,
        COALESCE(SUM(CASE WHEN amount_paid = 0 OR amount_paid IS NULL THEN amount ELSE 0 END), 0) AS outstanding
      FROM payments`);
    const [[tasks_]] = await pool.query(`
      SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'Pending') AS pending,
        COUNT(*) FILTER (WHERE status = 'Completed') AS completed
      FROM tasks`);

    const [byDest] = await pool.query(`SELECT destination AS name, COUNT(*)::int AS leads FROM leads GROUP BY destination ORDER BY leads DESC LIMIT 8`);
    const [byVisa] = await pool.query(`SELECT visa_type AS name, COUNT(*)::int AS leads FROM leads GROUP BY visa_type ORDER BY leads DESC`);
    const [consultPerf] = await pool.query(`
      SELECT e.id, e.name, e.target_leads AS target, e.rating,
        COUNT(DISTINCT l.id) AS leads,
        COUNT(DISTINCT c.id) AS clients,
        COUNT(DISTINCT CASE WHEN l.status='Converted' THEN l.id END) AS conversions
      FROM employees e
      LEFT JOIN leads l ON l.consultant_id = e.id
      LEFT JOIN clients c ON c.consultant_id = e.id
      WHERE e.is_active = TRUE
      GROUP BY e.id ORDER BY leads DESC`);
    const [recentLeads] = await pool.query(`
      SELECT l.id, l.lead_code, l.full_name, l.destination, l.visa_type, l.status, l.created_at, e.name AS consultant_name
      FROM leads l LEFT JOIN employees e ON l.consultant_id = e.id
      ORDER BY l.created_at DESC LIMIT 8`);
    const [upcomingTasks] = await pool.query(`
      SELECT t.*, e.name AS assigned_name, c.full_name AS client_name
      FROM tasks t LEFT JOIN employees e ON t.assigned_to = e.id LEFT JOIN clients c ON t.client_id = c.id
      WHERE t.status = 'Pending' AND t.due_date >= CURRENT_DATE
      ORDER BY t.due_date ASC LIMIT 5`);
    const [holidayAlerts] = await pool.query(`
      SELECT *, (holiday_date - CURRENT_DATE) AS days_until
      FROM holidays WHERE holiday_date >= CURRENT_DATE
      ORDER BY holiday_date ASC LIMIT 6`);

    res.json({
      success: true, data: {
        leads, clients, applications: apps, payments, tasks: tasks_,
        byDestination: byDest, byVisaType: byVisa,
        consultantPerformance: consultPerf,
        recentLeads, upcomingTasks, holidayAlerts,
      }
    });
  } catch (err) { next(err); }
};

const getRevenueReport = async (req, res, next) => {
  try {
    const [monthly] = await pool.query(`
      SELECT TO_CHAR(payment_date, 'YYYY-MM') AS month,
        COALESCE(SUM(amount), 0) AS total,
        COALESCE(SUM(CASE WHEN amount_paid > 0 THEN amount ELSE 0 END), 0) AS collected,
        COALESCE(SUM(CASE WHEN amount_paid = 0 OR amount_paid IS NULL THEN amount ELSE 0 END), 0) AS outstanding,
        COUNT(*)::int AS count
      FROM payments GROUP BY TO_CHAR(payment_date, 'YYYY-MM') ORDER BY month DESC LIMIT 12`);
    const [byMethod] = await pool.query(`SELECT payment_method, COALESCE(SUM(CASE WHEN amount_paid > 0 THEN amount ELSE 0 END), 0) AS total FROM payments GROUP BY payment_method`);
    res.json({ success: true, data: { monthly, byMethod } });
  } catch (err) { next(err); }
};

const getHolidays = async (req, res, next) => {
  try {
    const [rows] = await pool.query(`SELECT *, (holiday_date - CURRENT_DATE) AS days_until FROM holidays ORDER BY holiday_date ASC`);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const createHoliday = async (req, res, next) => {
  try {
    const { name, holiday_date, country, holiday_type, alert_30, alert_14, alert_7, notes } = req.body;
    if (!name || !holiday_date) return res.status(400).json({ success: false, message: 'name and holiday_date required' });
    const [result] = await pool.query(
      'INSERT INTO holidays (name,holiday_date,country,holiday_type,alert_30,alert_14,alert_7,notes) VALUES (?,?,?,?,?,?,?,?)',
      [name, holiday_date, country || 'Kenya', holiday_type || 'Public Holiday',
        alert_30 === false ? false : true,
        alert_14 === false ? false : true,
        alert_7 === false ? false : true,
        notes]
    );
    const [h] = await pool.query('SELECT *, (holiday_date - CURRENT_DATE) AS days_until FROM holidays WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: h[0] });
  } catch (err) { next(err); }
};

const getCommunications = async (req, res, next) => {
  try {
    const { client_id, limit = 20 } = req.query;
    const where = client_id ? 'WHERE cm.client_id = ?' : '';
    const params = client_id ? [client_id, parseInt(limit)] : [parseInt(limit)];
    const [rows] = await pool.query(`
      SELECT cm.*, c.full_name AS client_name, e.name AS consultant_name
      FROM communications cm
      LEFT JOIN clients c ON cm.client_id = c.id
      LEFT JOIN employees e ON cm.consultant_id = e.id
      ${where} ORDER BY cm.comm_time DESC LIMIT ?`, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const createCommunication = async (req, res, next) => {
  try {
    const { comm_type, direction, client_id, lead_id, consultant_id, subject, notes, result: commResult } = req.body;
    const [r] = await pool.query(
      'INSERT INTO communications (comm_type,direction,client_id,lead_id,consultant_id,subject,notes,result) VALUES (?,?,?,?,?,?,?,?)',
      [comm_type, direction || 'Outbound', client_id || null, lead_id || null, consultant_id || null, subject, notes, commResult]
    );
    res.status(201).json({ success: true, id: r.insertId });
  } catch (err) { next(err); }
};

const getDocuments = async (req, res, next) => {
  try {
    const { client_id } = req.query;
    const where = client_id ? 'WHERE d.client_id = ?' : '';
    const params = client_id ? [client_id] : [];
    const [rows] = await pool.query(`
      SELECT d.*, c.full_name AS client_name
      FROM documents d LEFT JOIN clients c ON d.client_id = c.id
      ${where} ORDER BY d.client_id, d.doc_type`, params);
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
};

const updateDocument = async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    await pool.query('UPDATE documents SET status = ?, notes = ? WHERE id = ?', [status, notes, req.params.id]);
    if (status === 'Verified') {
      await pool.query('UPDATE documents SET verified_by = ?, verified_at = NOW() WHERE id = ?', [req.user?.id || null, req.params.id]);
    }
    const [updated] = await pool.query('SELECT * FROM documents WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated[0] });
  } catch (err) { next(err); }
};

module.exports = {
  getDashboardStats, getRevenueReport,
  getHolidays, createHoliday,
  getCommunications, createCommunication,
  getDocuments, updateDocument
};
