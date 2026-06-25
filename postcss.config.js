# Migration Notes: MySQL → PostgreSQL (Supabase)

This document lists every change made to convert this CRM from MySQL
(`mysql2`) to PostgreSQL (`pg` / Supabase).

## Root cause of the reported error

```
operator does not exist: boolean = integer
```

This happened because the schema had already been (partially) converted to
PostgreSQL — `is_active`, `prev_applied`, etc. were declared as `BOOLEAN` —
but the application code still compared/assigned them MySQL-style with the
integers `1` / `0` (e.g. `WHERE is_active = 1`, or binding `1`/`0` as a query
parameter for a boolean column). PostgreSQL does not implicitly cast
`integer` to `boolean` the way MySQL's `TINYINT(1)` pseudo-boolean does, so
every one of those comparisons/assignments failed at runtime.

## 1. Dependencies (`backend/package.json`)
- Removed `mysql2`.
- Kept `pg` (already present) as the only database driver.

## 2. Database layer (`backend/config/db.js`)
Rewritten from scratch as a pure PostgreSQL pool, with a thin compatibility
wrapper so the rest of the (otherwise unmodified) codebase — written against
`mysql2`'s calling convention — keeps working correctly on top of real
Postgres:
- `?` positional placeholders are converted to `$1, $2, ...`.
- Backtick identifiers converted to double quotes (defensive; none were used).
- `INSERT` statements automatically get `RETURNING id` appended (when not
  already present) so `result.insertId` keeps working.
- `result.affectedRows` is now populated from Postgres's real `rowCount`,
  fixing every `DELETE`/`UPDATE` handler that checked `if (!r.affectedRows)`
  (previously always falsy → every delete looked like a 404, even when it
  succeeded).
- Added `pg` type parsers so `NUMERIC`/`DECIMAL` (e.g. `amount`, `rating`) and
  `BIGINT` (e.g. unaliased `COUNT(*)`) come back as JS numbers instead of
  strings — `pg` returns these as strings by default to avoid precision
  loss, but the existing code does arithmetic on them directly
  (`amount - amount_paid`, `cnt + 1`, `.toLocaleString()`), which silently
  produced string concatenation bugs (e.g. lead codes like `"L-031"` instead
  of `"L-004"`) under the raw driver.
- SSL enabled automatically for any non-localhost connection string (required
  by Supabase).

## 3. Schema (`backend/config/schema.sql`, replaces `victoria_crm.sql`)
- `AUTO_INCREMENT` → `SERIAL`
- `TINYINT(1)` → `BOOLEAN` (already mostly done; verified across all tables)
- `ENUM(...)` → `VARCHAR` + `CHECK` constraint (`users.role`) — portable and
  easy to extend without an `ALTER TYPE`
- `DATETIME` → `TIMESTAMP`
- MySQL's `ON UPDATE CURRENT_TIMESTAMP` → a `set_updated_at()` trigger
  function applied to every table with an `updated_at` column
- Added the missing `email_templates.variables JSONB` column (the controller
  already inserted/selected it; the table didn't have it)
- Added indexes on common filter/join columns

## 4. Boolean comparisons & parameters (the actual reported bug)
Fixed in: `authController.js`, `campaignsController.js`,
`employeesController.js`, `dashboardController.js`, `leadsController.js`,
`routes/users.js`:
- `WHERE is_active = 1` → `WHERE is_active = TRUE`
- `SET is_active = 0` → `SET is_active = FALSE`
- `values.push(is_active ? 1 : 0)` → `values.push(!!is_active)` (bind a real
  JS boolean, not an integer)
- Same pattern applied to `prev_applied` (leads) and the `holidays`
  `alert_30/14/7` flags (which additionally had a pre-existing logic bug:
  `alert_30 ? 1 : 1` always evaluated to `1` regardless of input — fixed to
  actually respect the requested value, defaulting to `true`)

## 5. Aggregate queries: `SUM(boolean_expr)` → `COUNT(*) FILTER (...)`
MySQL lets you `SUM(status = 'New')` because boolean expressions coerce to
`1`/`0`. PostgreSQL has no implicit boolean→integer cast, so this raises
`function sum(boolean) does not exist`. Replaced every occurrence (lead
stats, dashboard stats, application/task stats) with PostgreSQL's `COUNT(*)
FILTER (WHERE ...)`, which is the idiomatic equivalent.

## 6. MySQL date functions → PostgreSQL equivalents
| MySQL | PostgreSQL |
|---|---|
| `CURDATE()` | `CURRENT_DATE` |
| `DATEDIFF(a, b)` | `(a::date - b::date)` |
| `MONTH(x)` / `DAY(x)` | `EXTRACT(MONTH FROM x)` / `EXTRACT(DAY FROM x)` |
| `DAYOFYEAR(x)` | `EXTRACT(DOY FROM x)` |
| `DATE_FORMAT(x, '%Y-%m')` | `TO_CHAR(x, 'YYYY-MM')` |
| `DATE_FORMAT(x, '%M %d')` | `TO_CHAR(x, 'Month DD')` |

Applied in `campaignsController.js` (birthday automation), `cron.js`
(birthday + holiday + task cron jobs), and `dashboardController.js`
(holiday countdowns, revenue-by-month report).

## 7. Case-insensitive search: `LIKE` → `ILIKE`
MySQL's default collation makes `LIKE` case-insensitive; PostgreSQL's `LIKE`
is case-sensitive by default. Search endpoints in `leadsController.js` and
`clientsController.js` now use `ILIKE` to preserve the original search
behavior.

## 8. Integer/NULL safety in aggregates
- `COUNT(*) AS cnt` used for generating sequence codes (`L-001`, `C-001`,
  `PAY-001`, `APP-001`) now casts `::int` explicitly (belt-and-suspenders
  alongside the type-parser fix in `db.js`).
- `SUM(...)` on amount columns now wrapped in `COALESCE(..., 0)` so an empty
  `payments` table returns `0` instead of `NULL` (MySQL's `SUM` over no rows
  also returns `NULL`, but several places format the result directly, so
  `0` is safer here).

## 9. `server.js` / `vercel.json` — Vercel serverless compatibility
- `server.js` now exports the Express `app` (`module.exports = app`) so
  `@vercel/node` can use it as a request handler.
- `app.listen()` and `require('./cron')` are now skipped automatically when
  `process.env.VERCEL` is set (Vercel sets this for you) — a serverless
  function can't host a long-running `node-cron` schedule reliably. Local/VPS
  usage (`npm start`) is unaffected and still runs cron jobs as before.

## 10. Testing performed
All of the above was verified end-to-end against a real local PostgreSQL 16
instance with `backend/config/schema.sql` applied:
- Login (the exact `boolean = integer` scenario) ✅
- Lead create/search/stats (sequence codes, `ILIKE`, `FILTER` aggregates) ✅
- Dashboard stats, revenue report (`TO_CHAR` grouping, numeric types) ✅
- Payments create + summary (`COALESCE`) ✅
- Holiday create/list (date arithmetic, boolean flags) ✅
- Email template create (`variables` JSONB column) ✅
- Delete (real 404 vs success via `affectedRows`) ✅
- Employee/user `is_active` toggling ✅
- Birthday automation query (`EXTRACT`/`TO_CHAR`) ✅
