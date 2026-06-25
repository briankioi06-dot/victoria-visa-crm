-- ============================================================
-- Victoria Visa Consultants CRM - Supabase / PostgreSQL Schema
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- ── USERS ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(50) DEFAULT 'Consultant',
  is_active     BOOLEAN DEFAULT true,
  last_login    TIMESTAMP,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- ── EMPLOYEES ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
  id            SERIAL PRIMARY KEY,
  user_id       INT REFERENCES users(id) ON DELETE SET NULL,
  name          VARCHAR(150) NOT NULL,
  email         VARCHAR(191) NOT NULL UNIQUE,
  phone         VARCHAR(30),
  role          VARCHAR(100) DEFAULT 'Consultant',
  target_leads  INT DEFAULT 10,
  rating        DECIMAL(3,1) DEFAULT 4.5,
  is_active     BOOLEAN DEFAULT true,
  created_at    TIMESTAMP DEFAULT NOW(),
  updated_at    TIMESTAMP DEFAULT NOW()
);

-- ── LEADS ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leads (
  id              SERIAL PRIMARY KEY,
  lead_code       VARCHAR(20) UNIQUE,
  full_name       VARCHAR(150) NOT NULL,
  phone           VARCHAR(30),
  whatsapp        VARCHAR(30),
  email           VARCHAR(191),
  nationality     VARCHAR(80) DEFAULT 'Kenyan',
  current_country VARCHAR(80) DEFAULT 'Kenya',
  destination     VARCHAR(80),
  visa_type       VARCHAR(80),
  lead_source     VARCHAR(80),
  platform        VARCHAR(40),
  campaign        VARCHAR(150),
  consultant_id   INT REFERENCES employees(id) ON DELETE SET NULL,
  status          VARCHAR(50) DEFAULT 'New',
  call_status     VARCHAR(30) DEFAULT '',
  score           VARCHAR(20) DEFAULT '',
  follow_up_date  DATE,
  education       VARCHAR(80),
  prev_applied    BOOLEAN DEFAULT false,
  notes           TEXT,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── CLIENTS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS clients (
  id                SERIAL PRIMARY KEY,
  client_code       VARCHAR(20) UNIQUE,
  lead_id           INT REFERENCES leads(id) ON DELETE SET NULL,
  full_name         VARCHAR(150) NOT NULL,
  passport_number   VARCHAR(50),
  nationality       VARCHAR(80),
  date_of_birth     DATE,
  gender            VARCHAR(20),
  education_level   VARCHAR(80),
  employment_status VARCHAR(80),
  marital_status    VARCHAR(40),
  address           TEXT,
  emergency_contact VARCHAR(200),
  consultant_id     INT REFERENCES employees(id) ON DELETE SET NULL,
  email             VARCHAR(191),
  phone             VARCHAR(30),
  joined_date       DATE DEFAULT CURRENT_DATE,
  created_at        TIMESTAMP DEFAULT NOW(),
  updated_at        TIMESTAMP DEFAULT NOW()
);

-- ── APPLICATIONS ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS applications (
  id               SERIAL PRIMARY KEY,
  app_code         VARCHAR(20) UNIQUE,
  client_id        INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  country          VARCHAR(80),
  visa_type        VARCHAR(100),
  intake_date      DATE,
  travel_date      DATE,
  application_date DATE,
  submission_date  DATE,
  decision_date    DATE,
  status           VARCHAR(50) DEFAULT 'Documents Pending',
  consultant_id    INT REFERENCES employees(id) ON DELETE SET NULL,
  notes            TEXT,
  created_at       TIMESTAMP DEFAULT NOW(),
  updated_at       TIMESTAMP DEFAULT NOW()
);

-- ── DOCUMENTS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id              SERIAL PRIMARY KEY,
  client_id       INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  application_id  INT REFERENCES applications(id) ON DELETE SET NULL,
  doc_type        VARCHAR(100) NOT NULL,
  status          VARCHAR(50) DEFAULT 'Missing',
  file_name       VARCHAR(255),
  file_path       VARCHAR(500),
  file_size       INT,
  expiry_date     DATE,
  notes           TEXT,
  verified_by     INT REFERENCES users(id) ON DELETE SET NULL,
  verified_at     TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── PAYMENTS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id              SERIAL PRIMARY KEY,
  payment_code    VARCHAR(20) UNIQUE,
  client_id       INT NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  application_id  INT REFERENCES applications(id) ON DELETE SET NULL,
  service_type    VARCHAR(150),
  amount          DECIMAL(12,2) DEFAULT 0,
  amount_paid     DECIMAL(12,2) DEFAULT 0,
  payment_method  VARCHAR(50) DEFAULT 'M-Pesa',
  payment_date    DATE,
  receipt_number  VARCHAR(50),
  notes           TEXT,
  created_by      INT REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── TASKS ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasks (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(255) NOT NULL,
  description     TEXT,
  task_type       VARCHAR(50) DEFAULT 'Follow Up',
  priority        VARCHAR(20) DEFAULT 'Medium',
  status          VARCHAR(30) DEFAULT 'Pending',
  assigned_to     INT REFERENCES employees(id) ON DELETE SET NULL,
  client_id       INT REFERENCES clients(id) ON DELETE SET NULL,
  lead_id         INT REFERENCES leads(id) ON DELETE SET NULL,
  due_date        DATE,
  completed_at    TIMESTAMP,
  created_by      INT REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── APPOINTMENTS ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id              SERIAL PRIMARY KEY,
  title           VARCHAR(255) NOT NULL,
  type            VARCHAR(50) DEFAULT 'Consultation',
  client_id       INT REFERENCES clients(id) ON DELETE SET NULL,
  lead_id         INT REFERENCES leads(id) ON DELETE SET NULL,
  consultant_id   INT REFERENCES employees(id) ON DELETE SET NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME,
  duration_mins   INT DEFAULT 60,
  location        VARCHAR(255),
  status          VARCHAR(30) DEFAULT 'Scheduled',
  notes           TEXT,
  reminder_sent   BOOLEAN DEFAULT false,
  created_by      INT REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── COMMUNICATIONS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS communications (
  id              SERIAL PRIMARY KEY,
  comm_type       VARCHAR(30) NOT NULL,
  direction       VARCHAR(20) DEFAULT 'Outbound',
  client_id       INT REFERENCES clients(id) ON DELETE SET NULL,
  lead_id         INT REFERENCES leads(id) ON DELETE SET NULL,
  consultant_id   INT REFERENCES employees(id) ON DELETE SET NULL,
  subject         VARCHAR(255),
  notes           TEXT,
  result          VARCHAR(100),
  comm_time       TIMESTAMP DEFAULT NOW(),
  created_at      TIMESTAMP DEFAULT NOW()
);

-- ── EMAIL TEMPLATES ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS email_templates (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(150) NOT NULL,
  template_type   VARCHAR(50) DEFAULT 'Custom',
  subject         VARCHAR(255) NOT NULL,
  body_html       TEXT NOT NULL,
  body_text       TEXT,
  is_active       BOOLEAN DEFAULT true,
  created_by      INT REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- ── CAMPAIGNS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id               SERIAL PRIMARY KEY,
  name             VARCHAR(150) NOT NULL,
  campaign_type    VARCHAR(50) DEFAULT 'Email',
  template_id      INT REFERENCES email_templates(id) ON DELETE SET NULL,
  status           VARCHAR(30) DEFAULT 'Draft',
  scheduled_at     TIMESTAMP,
  sent_at          TIMESTAMP,
  target_segment   VARCHAR(100),
  total_recipients INT DEFAULT 0,
  sent_count       INT DEFAULT 0,
  open_count       INT DEFAULT 0,
  click_count      INT DEFAULT 0,
  notes            TEXT,
  created_by       INT REFERENCES users(id) ON DELETE SET NULL,
  created_at       TIMESTAMP DEFAULT NOW(),
  updated_at       TIMESTAMP DEFAULT NOW()
);

-- ── HOLIDAYS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS holidays (
  id              SERIAL PRIMARY KEY,
  name            VARCHAR(150) NOT NULL,
  holiday_date    DATE NOT NULL,
  country         VARCHAR(80) DEFAULT 'Kenya',
  holiday_type    VARCHAR(50) DEFAULT 'Public Holiday',
  alert_30        BOOLEAN DEFAULT true,
  alert_14        BOOLEAN DEFAULT true,
  alert_7         BOOLEAN DEFAULT true,
  alert_same_day  BOOLEAN DEFAULT true,
  notes           TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- ── AUDIT LOGS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id              SERIAL PRIMARY KEY,
  user_id         INT REFERENCES users(id) ON DELETE SET NULL,
  action          VARCHAR(100) NOT NULL,
  table_name      VARCHAR(80),
  record_id       INT,
  old_values      JSON,
  new_values      JSON,
  ip_address      VARCHAR(45),
  user_agent      TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- ── SEED DATA ─────────────────────────────────────────────────────────────────

-- Default admin user (password: Admin@123)
INSERT INTO users (name, email, password_hash, role) VALUES
('Super Admin',  'admin@victoriavisa.co.ke', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Super Admin'),
('Essy Mwangi',  'essy@victoriavisa.co.ke',  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Consultant'),
('Maggy Kamau',  'maggy@victoriavisa.co.ke', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Consultant'),
('Nasra Ahmed',  'nasra@victoriavisa.co.ke', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Consultant')
ON CONFLICT (email) DO NOTHING;

-- Employees
INSERT INTO employees (user_id, name, email, phone, role, target_leads, rating) VALUES
(2, 'Essy',  'essy@victoriavisa.co.ke',  '+254700000010', 'Consultant', 10, 4.8),
(3, 'Maggy', 'maggy@victoriavisa.co.ke', '+254700000011', 'Consultant',  8, 4.2),
(4, 'Nasra', 'nasra@victoriavisa.co.ke', '+254700000012', 'Consultant', 10, 4.6)
ON CONFLICT (email) DO NOTHING;

-- Leads
INSERT INTO leads (lead_code,full_name,phone,whatsapp,email,nationality,destination,visa_type,lead_source,platform,consultant_id,status,call_status,score,follow_up_date,notes,education,created_at) VALUES
('L-001','Kelu Elsy','+254724843423','+254724843423','awuonawuon@gmail.com','Kenyan','Australia','Visit Visa','Instagram','ig',1,'Follow Up','Answered','Warm','2026-04-06','Friend in AU. Will ask for invitation.','High School','2026-04-05'),
('L-002','Stacyy Joy Zighe','+254723339549','+254723339549','sharrifnoor0@gmail.com','Kenyan','Australia','Family Reunion','Facebook','fb',NULL,'New','Unanswered','',NULL,'','Bachelor','2026-04-05'),
('L-003','Anne Nduta','+254786182373','+254786182373','gurukulsonu@gmail.com','Kenyan','Canada','Visit Visa','Facebook','fb',1,'New','Answered','',NULL,'WhatsApp','Bachelor','2026-04-05'),
('L-004','Sharrif Noor','+263772676154','+263772676154','eastglowtrade@gmail.com','Zimbabwean','Australia','Tourist Visa','Facebook','fb',NULL,'New','Unanswered','',NULL,'','Bachelor','2026-04-05'),
('L-005','Jeffrey Hudson','+254703131711','+254703131711','kaltumaabdi@gmail.com','Kenyan','UK','Visit Visa','Instagram','ig',2,'Follow Up','Mteja','',NULL,'WhatsApp','Some College','2026-04-05'),
('L-006','Kiplangat Gabriel','+254722656510','+254722656510','ismaelabdi@gmail.com','Kenyan','USA','Tourist Visa','Facebook','fb',1,'New','Answered','Cold',NULL,'','High School','2026-04-05'),
('L-007','Claris Ayiera','+254703661400','+254703661400','jacobwamalwa@yahoo.com','Kenyan','Schengen','Tourist Visa','Facebook','fb',1,'Follow Up','Answered','Cold',NULL,'Waiting for passport','Bachelor','2026-04-05'),
('L-008','Marther Nyabeki','+254716329204','+254716329204','paulnguithi@gmail.com','Kenyan','Canada','Visit Visa','Facebook','fb',1,'Follow Up','Answered','Warm',NULL,'Call later','High School','2026-04-05'),
('L-009','Erick Munene','+254720991970','+254720991970','bensonimbwaga@yahoo.com','Kenyan','USA','Study Visa','Facebook','fb',1,'Follow Up','Answered','Warm','2026-04-06','','High School','2026-04-05'),
('L-010','Ndoro Onesimo','+254783587370','+254783587370','machariajay@gmail.com','Kenyan','Australia','Visit Visa','Instagram','ig',1,'Follow Up','Answered','Warm','2026-04-07','','High School','2026-04-05'),
('L-011','Roy Kangogo','+254727605101','+254727605101','kipsgifton@gmail.com','Kenyan','Schengen','Visit Visa','Instagram','ig',1,'Follow Up','Answered','Cold','2026-04-09','','Bachelor','2026-04-05'),
('L-012','Griffin Imbwaga','+254708695285','+254708695285','eddylaurent@gmail.com','Kenyan','Canada','Study Visa','Instagram','ig',2,'Not Converted','','',NULL,'NOT PICKING','Bachelor','2026-04-05'),
('L-013','Mwangi Boniface','+254711918535','+254711918535','mwangiboniface@gmail.com','Kenyan','Canada','Visit Visa','Facebook','fb',2,'Not Converted','','',NULL,'UNREACHABLE','High School','2026-04-05'),
('L-014','Kintu Ibrahim','+254712364116','+254712364116','','Kenyan','Canada','Study Visa','Instagram','ig',2,'Not Converted','','',NULL,'TO CALL BACK','High School','2026-04-05'),
('L-015','Abdulrahman Kassim','+254722528639','+254722528639','benawrashray@gmail.com','Kenyan','Schengen','Family Reunion','Instagram','ig',2,'Not Converted','Answered','',NULL,'Call back later','Post-Grad','2026-04-06'),
('L-016','Naftary Githinji','+254727099922','+254727099922','lrineokola@yahoo.com','Kenyan','Schengen','Tourist Visa','Facebook','fb',1,'Follow Up','Answered','Warm',NULL,'Denied before - Germany visa','High School','2026-04-06'),
('L-017','Philip Otieno','+254716120137','+254716120137','dhoof37@gmail.com','Kenyan','UK','Study Visa','Facebook','fb',3,'Follow Up','Answered','Warm','2026-04-29','Student visa - wants to visit office','Bachelor','2026-04-29'),
('L-018','Ann Ngugi','+254720807482','+254720807482','kangogoroy@gmail.com','Kenyan','Germany','Work Visa','Facebook','fb',3,'Follow Up','Answered','Warm','2026-05-04','EU work visa','Bachelor','2026-05-04'),
('L-019','Ismail Noor Abdi','+254722369069','+254722369069','yieri2002@yahoo.com','Kenyan','UK','Visit Visa','Facebook','fb',1,'Follow Up','Answered','Warm',NULL,'','Bachelor','2026-04-06'),
('L-020','Asha Farida','+254734295324','+254734295324','edwardm616@gmail.com','Kenyan','USA','Study Visa','Facebook','fb',1,'Follow Up','Answered','',NULL,'J1 visa Call back','Post-Grad','2026-04-07')
ON CONFLICT (lead_code) DO NOTHING;

-- Clients
INSERT INTO clients (client_code,lead_id,full_name,passport_number,nationality,date_of_birth,gender,education_level,employment_status,marital_status,address,emergency_contact,consultant_id,email,phone,joined_date) VALUES
('C-001',17,'Philip Otieno','KE1234567','Kenyan','1995-03-15','Male','Bachelor','Employed','Single','Nairobi, Kenya','Jane Otieno +254700000001',3,'dhoof37@gmail.com','+254716120137','2026-04-29'),
('C-002',18,'Ann Ngugi','KE2345678','Kenyan','1990-07-22','Female','Bachelor','Self-Employed','Married','Nairobi, Kenya','Peter Ngugi +254700000002',3,'kangogoroy@gmail.com','+254720807482','2026-05-04'),
('C-003',16,'Naftary Githinji','KE3456789','Kenyan','1988-11-10','Female','High School','Employed','Single','Kiambu, Kenya','Tom Githinji +254700000003',1,'lrineokola@yahoo.com','+254727099922','2026-04-06'),
('C-004',19,'Ismail Noor Abdi','KE4567890','Kenyan','1993-01-25','Male','Bachelor','Employed','Single','Mombasa, Kenya','Ahmed Abdi +254700000004',1,'yieri2002@yahoo.com','+254722369069','2026-04-06')
ON CONFLICT (client_code) DO NOTHING;

-- Applications
INSERT INTO applications (app_code,client_id,country,visa_type,intake_date,travel_date,application_date,submission_date,decision_date,status,consultant_id,notes) VALUES
('APP-001',1,'UK','Student Visa (Tier 4)','2026-09-01','2026-08-20','2026-05-01',NULL,NULL,'Documents Pending',3,'Needs bank statements & offer letter'),
('APP-002',2,'Germany','Work Visa (EU Blue Card)',NULL,'2026-07-01','2026-05-10','2026-05-20',NULL,'Under Review',3,'Submitted to German embassy'),
('APP-003',3,'Schengen','Tourist Visa',NULL,'2026-08-15','2026-04-10','2026-04-25',NULL,'Awaiting Decision',1,'Previously denied – strengthening application'),
('APP-004',4,'UK','Visit Visa',NULL,'2026-07-10','2026-04-08','2026-04-20','2026-05-15','Approved',1,'Approved ✓')
ON CONFLICT (app_code) DO NOTHING;

-- Documents
INSERT INTO documents (client_id,application_id,doc_type,status) VALUES
(1,1,'Passport','Verified'),(1,1,'Academic Certificates','Uploaded'),(1,1,'Bank Statements','Missing'),
(1,1,'Employment Documents','Missing'),(1,1,'Police Clearance','Missing'),
(2,2,'Passport','Verified'),(2,2,'Academic Certificates','Verified'),(2,2,'Bank Statements','Verified'),
(2,2,'Employment Documents','Verified'),(2,2,'Police Clearance','Uploaded'),(2,2,'Invitation Letters','Verified'),
(3,3,'Passport','Uploaded'),(3,3,'Academic Certificates','Uploaded'),(3,3,'Bank Statements','Needs Correction'),
(4,4,'Passport','Verified'),(4,4,'Academic Certificates','Verified'),(4,4,'Bank Statements','Verified'),
(4,4,'Employment Documents','Verified'),(4,4,'Police Clearance','Verified'),(4,4,'Medical Reports','Verified'),
(4,4,'Invitation Letters','Verified'),(4,4,'Travel Insurance','Verified'),(4,4,'Visa Forms','Verified');

-- Payments
INSERT INTO payments (payment_code,client_id,application_id,service_type,amount,amount_paid,payment_method,payment_date,receipt_number) VALUES
('PAY-001',1,1,'UK Student Visa Consultation',25000,10000,'M-Pesa','2026-05-01','RCP-001'),
('PAY-002',2,2,'EU Work Visa Consultation',30000,30000,'Bank Transfer','2026-05-10','RCP-002'),
('PAY-003',3,3,'Schengen Tourist Visa',15000,15000,'Cash','2026-04-10','RCP-003'),
('PAY-004',4,4,'UK Visit Visa',18000,18000,'M-Pesa','2026-04-08','RCP-004')
ON CONFLICT (payment_code) DO NOTHING;

-- Tasks
INSERT INTO tasks (title,task_type,priority,status,assigned_to,client_id,due_date) VALUES
('Follow up Philip Otieno - bank statements','Document Collection','High','Pending',3,1,'2026-06-20'),
('WhatsApp Ann Ngugi – embassy appointment','WhatsApp','High','Pending',3,2,'2026-06-19'),
('Call back Kintu Ibrahim','Call','Medium','Pending',2,NULL,'2026-06-21'),
('Collect passport copy – Naftary Githinji','Document Collection','Medium','Pending',1,3,'2026-06-22'),
('Send visa approval email to Ismail Noor Abdi','Email','Low','Completed',1,4,'2026-06-18'),
('Schedule consultation Ann Ngugi','Appointment','High','Pending',3,2,'2026-06-21');

-- Appointments
INSERT INTO appointments (title,type,client_id,consultant_id,appointment_date,appointment_time,duration_mins,location,status,notes) VALUES
('Philip Otieno - Document Review','Document Collection',1,3,'2026-06-25','10:00:00',60,'Victoria Visa Office','Scheduled','Bring all original documents'),
('Ann Ngugi - Application Submission','Consultation',2,3,'2026-06-27','14:00:00',90,'Victoria Visa Office','Scheduled','Final review before submission'),
('Naftary Githinji - Follow Up Call','Phone Call',3,1,'2026-06-23','11:00:00',30,'Phone','Confirmed','Discuss bank statement correction');

-- Communications
INSERT INTO communications (comm_type,direction,client_id,consultant_id,notes,result,comm_time) VALUES
('Call','Outbound',1,3,'Discussed missing documents','Answered','2026-06-18 10:30:00'),
('WhatsApp','Outbound',2,3,'Sent embassy appointment reminder','Delivered','2026-06-18 09:15:00'),
('Email','Outbound',4,1,'Sent visa approval congratulations','Sent','2026-06-17 14:00:00'),
('Call','Inbound',3,1,'Asked about Schengen application status','Answered','2026-06-16 15:30:00');

-- Holidays
INSERT INTO holidays (name,holiday_date,country,holiday_type,alert_30,alert_14,alert_7,alert_same_day) VALUES
('Madaraka Day','2026-06-01','Kenya','Public Holiday',true,true,true,true),
('Eid al-Adha','2026-06-26','Global','Religious Holiday',true,true,true,true),
('Canada Day','2026-07-01','Canada','Public Holiday',true,false,true,true),
('UK Summer Bank Holiday','2026-08-31','UK','Public Holiday',true,true,true,true),
('German Embassy Closure','2026-10-03','Germany','Embassy Closure',true,true,true,true),
('Diwali','2026-11-08','Global','Religious Holiday',true,true,true,true');

-- Email Templates
INSERT INTO email_templates (name,template_type,subject,body_html,is_active) VALUES
('Birthday Wishes','Birthday','Happy Birthday from Victoria Visa Consultants! 🎂','<p>Dear {{client_name}},</p><p>Wishing you a wonderful birthday! 🎂🎉</p><p>As you celebrate today, we hope your travel dreams come true. Our team at Victoria Visa Consultants is always here to help make that happen.</p><p>With warm wishes,<br/>Victoria Visa Consultants Team</p>',true),
('Visa Approved','Visa Approval','🎉 Congratulations! Your Visa has been Approved','<p>Dear {{client_name}},</p><p>We are thrilled to inform you that your <strong>{{visa_type}}</strong> visa to <strong>{{destination}}</strong> has been <span style="color:green">APPROVED!</span></p><p>Please visit our office to collect your documents.</p><p>Best regards,<br/>Victoria Visa Consultants</p>',true),
('Follow Up','Follow Up','Following up on your visa inquiry','<p>Dear {{lead_name}},</p><p>Thank you for your interest in our visa consultation services. We wanted to follow up on your inquiry regarding a <strong>{{visa_type}}</strong> to <strong>{{destination}}</strong>.</p><p>Please feel free to contact us to schedule a free consultation.</p><p>Best regards,<br/>{{consultant_name}}<br/>Victoria Visa Consultants</p>',true),
('Madaraka Day Greetings','Holiday','Happy Madaraka Day from Victoria Visa Consultants! 🇰🇪','<p>Dear {{client_name}},</p><p>Wishing you and your family a Happy Madaraka Day! 🇰🇪</p><p>May this day bring you joy, pride, and the spirit of freedom.</p><p>From all of us at Victoria Visa Consultants.</p>',true);
