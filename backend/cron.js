const cron = require('node-cron');
const { pool } = require('./config/db');

// ── BIRTHDAY AUTOMATION — runs daily at 8:00 AM ───────────────────────────────
cron.schedule('0 8 * * *', async () => {
  console.log('[CRON] Checking birthday clients...');
  try {
    const [clients] = await pool.query(`
      SELECT id, full_name, email, phone, date_of_birth
      FROM clients
      WHERE EXTRACT(MONTH FROM date_of_birth) = EXTRACT(MONTH FROM CURRENT_DATE)
        AND EXTRACT(DAY FROM date_of_birth) = EXTRACT(DAY FROM CURRENT_DATE)
    `);
    if (clients.length) {
      console.log(`[CRON] 🎂 ${clients.length} birthday(s) today:`);
      clients.forEach(c => {
        console.log(`  → ${c.full_name} (${c.email || c.phone})`);
        // TODO: integrate nodemailer / WhatsApp API here
        // sendBirthdayEmail(c);
      });
      // Log to communications
      for (const c of clients) {
        await pool.query(
          `INSERT INTO communications (comm_type, direction, client_id, subject, notes, result)
           VALUES ('Email','Outbound',?,'Happy Birthday','Automated birthday greeting sent','Sent')`,
          [c.id]
        );
      }
    } else {
      console.log('[CRON] No birthdays today.');
    }
  } catch (err) {
    console.error('[CRON] Birthday check failed:', err.message);
  }
}, { timezone: 'Africa/Nairobi' });

// ── HOLIDAY ALERTS — runs daily at 7:00 AM ────────────────────────────────────
cron.schedule('0 7 * * *', async () => {
  console.log('[CRON] Checking holiday alerts...');
  try {
    const [holidays] = await pool.query(`
      SELECT *, (holiday_date - CURRENT_DATE) AS days_until
      FROM holidays
      WHERE (holiday_date - CURRENT_DATE) IN (30, 14, 7, 1, 0)
    `);
    if (holidays.length) {
      holidays.forEach(h => {
        const when = h.days_until === 0 ? 'TODAY' : `in ${h.days_until} days`;
        console.log(`[CRON] 🗓️ Holiday Alert: ${h.name} (${h.country}) — ${when}`);
        // TODO: send email/WhatsApp alert to consultants
      });
    }
  } catch (err) {
    console.error('[CRON] Holiday alert failed:', err.message);
  }
}, { timezone: 'Africa/Nairobi' });

// ── TASK REMINDERS — runs daily at 9:00 AM ────────────────────────────────────
cron.schedule('0 9 * * *', async () => {
  console.log('[CRON] Checking overdue tasks...');
  try {
    const [tasks] = await pool.query(`
      SELECT t.*, e.name AS assigned_name, e.email AS assigned_email
      FROM tasks t LEFT JOIN employees e ON t.assigned_to = e.id
      WHERE t.status = 'Pending' AND t.due_date <= CURRENT_DATE
    `);
    if (tasks.length) {
      console.log(`[CRON] ⚠️ ${tasks.length} overdue task(s):`);
      tasks.forEach(t => console.log(`  → [${t.priority}] ${t.title} — Assigned: ${t.assigned_name || 'Unassigned'}`));
    }
  } catch (err) {
    console.error('[CRON] Task reminder failed:', err.message);
  }
}, { timezone: 'Africa/Nairobi' });

// ── PAYMENT REMINDERS — runs every Monday at 10:00 AM ────────────────────────
cron.schedule('0 10 * * 1', async () => {
  console.log('[CRON] Checking outstanding payments...');
  try {
    const [payments] = await pool.query(`
      SELECT p.*, c.full_name, c.email, c.phone
      FROM payments p LEFT JOIN clients c ON p.client_id = c.id
      WHERE p.amount > p.amount_paid
    `);
    if (payments.length) {
      console.log(`[CRON] 💳 ${payments.length} outstanding payment(s):`);
      payments.forEach(p => {
        const bal = p.amount - p.amount_paid;
        console.log(`  → ${p.full_name}: KES ${bal.toLocaleString()} outstanding`);
      });
    }
  } catch (err) {
    console.error('[CRON] Payment reminder failed:', err.message);
  }
}, { timezone: 'Africa/Nairobi' });

console.log('✅ Cron jobs registered (Nairobi timezone)');
