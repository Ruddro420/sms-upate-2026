import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword, ROLE_PRESETS } from './auth.js';
import { calculateGrade } from './grading.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(__dirname, '../data');
export const DB_PATH = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(DATA_DIR, 'school.db');

let dbInstance = null;
let dbEngine = 'unknown';

function cleanSqlParams(params) {
  return params.map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

function createSqlJsWrapper(rawDb, dbFilePath) {
  const persist = () => {
    const data = rawDb.export();
    const tmpPath = `${dbFilePath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, dbFilePath);
  };

  return {
    exec(sql) {
      rawDb.exec(sql);
      if (!/^\s*PRAGMA\s+/i.test(sql) || /wal_checkpoint/i.test(sql)) {
        persist();
      }
    },
    prepare(sql) {
      return {
        run(...params) {
          rawDb.run(sql, cleanSqlParams(params));
          const meta = rawDb.exec('SELECT last_insert_rowid() AS id, changes() AS changes');
          const row = meta?.[0]?.values?.[0] || [0, 0];
          persist();
          return { lastInsertRowid: row[0], changes: row[1] };
        },
        get(...params) {
          const stmt = rawDb.prepare(sql);
          try {
            stmt.bind(cleanSqlParams(params));
            return stmt.step() ? stmt.getAsObject() : undefined;
          } finally {
            stmt.free();
          }
        },
        all(...params) {
          const stmt = rawDb.prepare(sql);
          try {
            stmt.bind(cleanSqlParams(params));
            const rows = [];
            while (stmt.step()) {
              rows.push(stmt.getAsObject());
            }
            return rows;
          } finally {
            stmt.free();
          }
        },
      };
    },
    close() {
      persist();
      rawDb.close();
    },
  };
}

export async function initDb({ forceSqlJs = false } = {}) {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  let loadedNative = false;
  if (!forceSqlJs) {
    try {
      const sqliteMod = await import('node:sqlite');
      if (sqliteMod?.DatabaseSync) {
        const nativeDb = new sqliteMod.DatabaseSync(DB_PATH);
        nativeDb.exec('PRAGMA journal_mode = WAL;');
        nativeDb.exec('PRAGMA foreign_keys = ON;');
        dbInstance = nativeDb;
        dbEngine = 'node:sqlite';
        loadedNative = true;
      }
    } catch {
      loadedNative = false;
    }
  }

  if (!loadedNative) {
    const { default: initSqlJs } = await import('sql.js');
    const SQL = await initSqlJs();
    const existingBuffer = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH) : null;
    const rawDb = existingBuffer ? new SQL.Database(existingBuffer) : new SQL.Database();
    rawDb.exec('PRAGMA foreign_keys = ON;');
    dbInstance = createSqlJsWrapper(rawDb, DB_PATH);
    dbEngine = 'sql.js';
  }

  initSchema(dbInstance);
  seedIfEmpty(dbInstance);
  runDemoCleanupV1(dbInstance);
  return dbInstance;
}

export function getDbEngine() {
  return dbEngine;
}

export function getDb() {
  if (!dbInstance) {
    throw new Error('Database not initialized yet. Call await initDb() at startup.');
  }
  return dbInstance;
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS school_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      school_name TEXT NOT NULL,
      school_name_bn TEXT NOT NULL,
      eiin TEXT NOT NULL,
      school_code TEXT DEFAULT '',
      established_year TEXT DEFAULT '1995',
      address TEXT NOT NULL,
      address_bn TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      website TEXT DEFAULT '',
      headmaster_name TEXT NOT NULL,
      headmaster_name_bn TEXT NOT NULL,
      motto TEXT DEFAULT 'Knowledge is Power',
      logo_data TEXT DEFAULT '',
      theme_color TEXT DEFAULT '#047857',
      doc_template TEXT DEFAULT 'classic',
      doc_orientation TEXT DEFAULT 'portrait',
      doc_show_bangla INTEGER DEFAULT 1,
      admit_instructions TEXT DEFAULT 'পরীক্ষা শুরুর ৩০ মিনিট পূর্বে আসন গ্রহণ করতে হবে। প্রবেশপত্র ব্যতীত পরীক্ষায় অংশগ্রহণ করা যাবে না। মোবাইল ফোন বা ইলেকট্রনিক ডিভাইস আনা সম্পূর্ণ নিষিদ্ধ।',
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      full_name_bn TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      designation TEXT DEFAULT '',
      role_key TEXT NOT NULL DEFAULT 'office_assistant',
      role_label TEXT NOT NULL DEFAULT 'Office Assistant',
      permissions_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      avatar_url TEXT DEFAULT '',
      last_login TEXT DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS academic_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      name_bn TEXT NOT NULL,
      level_order INTEGER NOT NULL DEFAULT 1,
      has_groups INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 60,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE,
      UNIQUE(class_id, name)
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      class_id INTEGER NOT NULL,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      name_bn TEXT DEFAULT '',
      group_name TEXT DEFAULT 'All',
      full_marks INTEGER NOT NULL DEFAULT 100,
      pass_marks INTEGER NOT NULL DEFAULT 33,
      cq_max INTEGER NOT NULL DEFAULT 70,
      mcq_max INTEGER NOT NULL DEFAULT 30,
      practical_max INTEGER NOT NULL DEFAULT 0,
      is_optional INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      teacher_code TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      full_name_bn TEXT DEFAULT '',
      designation TEXT NOT NULL,
      subject_specialty TEXT DEFAULT '',
      qualification TEXT DEFAULT '',
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      joining_date TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_uid TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      full_name_bn TEXT DEFAULT '',
      father_name TEXT NOT NULL,
      father_name_bn TEXT DEFAULT '',
      mother_name TEXT NOT NULL,
      mother_name_bn TEXT DEFAULT '',
      dob TEXT NOT NULL,
      birth_reg_no TEXT DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'Male',
      religion TEXT NOT NULL DEFAULT 'Islam',
      blood_group TEXT DEFAULT '',
      guardian_phone TEXT NOT NULL,
      guardian_nid TEXT DEFAULT '',
      present_address TEXT NOT NULL,
      permanent_address TEXT DEFAULT '',
      previous_school TEXT DEFAULT '',
      photo_data TEXT DEFAULT '',
      session_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      section_id INTEGER DEFAULT NULL,
      group_name TEXT DEFAULT 'General',
      roll_number INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      admission_date TEXT DEFAULT CURRENT_DATE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS student_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      session_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      section_id INTEGER DEFAULT NULL,
      group_name TEXT DEFAULT 'General',
      roll_number INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      promoted_from_enrollment_id INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (class_id) REFERENCES classes(id),
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
      UNIQUE(student_id, session_id, class_id)
    );

    CREATE TABLE IF NOT EXISTS admissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_no TEXT UNIQUE NOT NULL,
      session_id INTEGER NOT NULL,
      applying_class_id INTEGER NOT NULL,
      section_id INTEGER DEFAULT NULL,
      group_name TEXT DEFAULT 'General',
      full_name TEXT NOT NULL,
      full_name_bn TEXT DEFAULT '',
      father_name TEXT NOT NULL,
      father_name_bn TEXT DEFAULT '',
      mother_name TEXT NOT NULL,
      mother_name_bn TEXT DEFAULT '',
      dob TEXT NOT NULL,
      birth_reg_no TEXT DEFAULT '',
      gender TEXT NOT NULL DEFAULT 'Male',
      religion TEXT NOT NULL DEFAULT 'Islam',
      blood_group TEXT DEFAULT '',
      guardian_phone TEXT NOT NULL,
      guardian_nid TEXT DEFAULT '',
      present_address TEXT NOT NULL,
      permanent_address TEXT DEFAULT '',
      previous_school TEXT DEFAULT '',
      photo_data TEXT DEFAULT '',
      admission_fee REAL NOT NULL DEFAULT 1500,
      fee_paid INTEGER NOT NULL DEFAULT 0,
      payment_ref TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending',
      enrolled_student_id INTEGER DEFAULT NULL,
      enrolled_student_uid TEXT DEFAULT '',
      assigned_roll INTEGER DEFAULT NULL,
      remarks TEXT DEFAULT '',
      created_by INTEGER DEFAULT NULL,
      approved_by INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      approved_at TEXT DEFAULT NULL,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (applying_class_id) REFERENCES classes(id),
      FOREIGN KEY (enrolled_student_id) REFERENCES students(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_bn TEXT DEFAULT '',
      exam_type TEXT NOT NULL DEFAULT 'Annual',
      session_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      start_date TEXT DEFAULT '',
      end_date TEXT DEFAULT '',
      is_published INTEGER NOT NULL DEFAULT 0,
      published_at TEXT DEFAULT NULL,
      published_by INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (session_id) REFERENCES academic_sessions(id),
      FOREIGN KEY (class_id) REFERENCES classes(id),
      UNIQUE(name, session_id, class_id)
    );

    CREATE TABLE IF NOT EXISTS exam_routines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      subject_id INTEGER NOT NULL,
      exam_date TEXT NOT NULL,
      start_time TEXT NOT NULL DEFAULT '10:00 AM',
      end_time TEXT NOT NULL DEFAULT '01:00 PM',
      room_no TEXT DEFAULT 'Hall-1',
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
      UNIQUE(exam_id, subject_id)
    );

    CREATE TABLE IF NOT EXISTS exam_marks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exam_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      subject_id INTEGER NOT NULL,
      cq_marks REAL NOT NULL DEFAULT 0,
      mcq_marks REAL NOT NULL DEFAULT 0,
      practical_marks REAL NOT NULL DEFAULT 0,
      total_marks REAL NOT NULL DEFAULT 0,
      grade TEXT NOT NULL DEFAULT 'F',
      gpa REAL NOT NULL DEFAULT 0.0,
      is_absent INTEGER NOT NULL DEFAULT 0,
      entered_by INTEGER DEFAULT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE CASCADE,
      UNIQUE(exam_id, student_id, subject_id)
    );

    CREATE TABLE IF NOT EXISTS promotion_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      from_session_id INTEGER NOT NULL,
      to_session_id INTEGER NOT NULL,
      from_class_id INTEGER NOT NULL,
      to_class_id INTEGER DEFAULT NULL,
      new_roll INTEGER DEFAULT NULL,
      action_type TEXT NOT NULL DEFAULT 'Promoted',
      gpa_at_promotion REAL DEFAULT NULL,
      promoted_by INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      section_id INTEGER DEFAULT NULL,
      session_id INTEGER NOT NULL,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Present',
      remarks TEXT DEFAULT '',
      marked_by INTEGER DEFAULT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      UNIQUE(student_id, attendance_date)
    );

    CREATE TABLE IF NOT EXISTS fee_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_no TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL,
      session_id INTEGER NOT NULL,
      fee_type TEXT NOT NULL,
      month_label TEXT DEFAULT '',
      amount REAL NOT NULL,
      paid_amount REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'Cash',
      payment_date TEXT DEFAULT CURRENT_DATE,
      collected_by INTEGER DEFAULT NULL,
      remarks TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      serial_no TEXT UNIQUE NOT NULL,
      student_id INTEGER NOT NULL,
      passing_year TEXT NOT NULL,
      exam_name TEXT NOT NULL DEFAULT 'Annual Examination',
      gpa_obtained TEXT DEFAULT '',
      character_note TEXT NOT NULL DEFAULT 'Good moral character and disciplined conduct',
      character_note_bn TEXT NOT NULL DEFAULT 'তার স্বভাব-চরিত্র অত্যন্ত ভালো ও প্রশংসনীয়',
      issue_date TEXT DEFAULT CURRENT_DATE,
      issued_by INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      title_bn TEXT DEFAULT '',
      content TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      is_public INTEGER NOT NULL DEFAULT 1,
      published_date TEXT DEFAULT CURRENT_DATE,
      created_by INTEGER DEFAULT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS system_flags (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe migrations for existing school.db installations
  const cols = db.prepare('PRAGMA table_info(school_settings)').all().map((c) => c.name);
  const migrations = [
    ['theme_color', "TEXT DEFAULT '#047857'"],
    ['doc_template', "TEXT DEFAULT 'classic'"],
    ['doc_orientation', "TEXT DEFAULT 'portrait'"],
    ['doc_show_bangla', 'INTEGER DEFAULT 1'],
    ['admit_instructions', "TEXT DEFAULT 'পরীক্ষা শুরুর ৩০ মিনিট পূর্বে আসন গ্রহণ করতে হবে। প্রবেশপত্র ব্যতীত পরীক্ষায় অংশগ্রহণ করা যাবে না। মোবাইল ফোন বা ইলেকট্রনিক ডিভাইস আনা সম্পূর্ণ নিষিদ্ধ।'"],
  ];
  for (const [col, def] of migrations) {
    if (!cols.includes(col)) {
      db.exec(`ALTER TABLE school_settings ADD COLUMN ${col} ${def};`);
    }
  }
}

const DEFAULT_HEADMASTER_USER = process.env.HEADMASTER_USERNAME || 'headmaster';
const DEFAULT_HEADMASTER_PASS = process.env.HEADMASTER_PASSWORD || 'Hm@2026!Sms';

function seedIfEmpty(db) {
  const existingSettings = db.prepare('SELECT id FROM school_settings WHERE id = 1').get();
  if (existingSettings) return;

  // 1. Clean default school settings (customizable from Settings page)
  db.prepare(`
    INSERT INTO school_settings (
      id, school_name, school_name_bn, eiin, school_code, established_year,
      address, address_bn, phone, email, website, headmaster_name, headmaster_name_bn, motto
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    'School Management System',
    'বিদ্যালয় ব্যবস্থাপনা সিস্টেম',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    'Headmaster',
    'প্রধান শিক্ষক',
    'শিক্ষা, শৃঙ্খলা, প্রগতি'
  );

  // 2. Primary Headmaster account only (staff accounts can be created inside Users & Roles)
  db.prepare(`
    INSERT INTO users (username, password_hash, full_name, full_name_bn, email, phone, designation, role_key, role_label, permissions_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    DEFAULT_HEADMASTER_USER,
    hashPassword(DEFAULT_HEADMASTER_PASS),
    'Headmaster',
    'প্রধান শিক্ষক',
    '',
    '',
    'Headmaster / Principal',
    'super_admin',
    ROLE_PRESETS.super_admin.label,
    JSON.stringify(ROLE_PRESETS.super_admin.permissions)
  );

  // 3. Active academic session
  db.prepare('INSERT INTO academic_sessions (name, is_active) VALUES (?, ?)').run('2026', 1);

  // 4. Essential Bangladesh secondary class structure, sections & core NCTB subjects
  const classDefs = [
    { name: 'Class 6', name_bn: 'ষষ্ঠ শ্রেণি', order: 6, has_groups: 0 },
    { name: 'Class 7', name_bn: 'সপ্তম শ্রেণি', order: 7, has_groups: 0 },
    { name: 'Class 8', name_bn: 'অষ্টম শ্রেণি', order: 8, has_groups: 0 },
    { name: 'Class 9', name_bn: 'নবম শ্রেণি', order: 9, has_groups: 1 },
    { name: 'Class 10', name_bn: 'দশম শ্রেণি', order: 10, has_groups: 1 },
  ];

  const insertClass = db.prepare('INSERT INTO classes (name, name_bn, level_order, has_groups) VALUES (?, ?, ?, ?)');
  const insertSection = db.prepare('INSERT INTO sections (class_id, name, capacity) VALUES (?, ?, ?)');
  const insertSubject = db.prepare(`
    INSERT INTO subjects (class_id, code, name, name_bn, group_name, full_marks, pass_marks, cq_max, mcq_max, practical_max)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const c of classDefs) {
    const info = insertClass.run(c.name, c.name_bn, c.order, c.has_groups);
    const cid = Number(info.lastInsertRowid);
    insertSection.run(cid, 'Section A', 50);
    insertSection.run(cid, 'Section B', 50);

    insertSubject.run(cid, '101', 'Bangla', 'বাংলা', 'All', 100, 33, 70, 30, 0);
    insertSubject.run(cid, '107', 'English', 'ইংরেজি', 'All', 100, 33, 100, 0, 0);
    insertSubject.run(cid, '109', 'Mathematics', 'গণিত', 'All', 100, 33, 70, 30, 0);
    insertSubject.run(cid, '127', 'General Science', 'বিজ্ঞান', 'All', 100, 33, 70, 30, 0);
    insertSubject.run(cid, '150', 'Bangladesh & Global Studies', 'বাংলাদেশ ও বিশ্বপরিচয়', 'All', 100, 33, 70, 30, 0);
    insertSubject.run(cid, '154', 'ICT', 'তথ্য ও যোগাযোগ প্রযুক্তি', 'All', 50, 17, 25, 25, 0);
  }

  db.prepare("INSERT OR REPLACE INTO system_flags (key, value) VALUES ('demo_cleanup_v1', 'done')").run();
}

function runDemoCleanupV1(db) {
  const alreadyDone = db.prepare("SELECT value FROM system_flags WHERE key = 'demo_cleanup_v1'").get();
  if (alreadyDone?.value === 'done') return;

  // 1. Remove seeded demo staff users
  db.prepare("DELETE FROM users WHERE username IN ('admission', 'exam', 'accounts')").run();

  // 2. Rotate seeded Headmaster username & password cleanly
  const hmUser = db.prepare("SELECT * FROM users WHERE username = 'admin' OR id = 1 ORDER BY id ASC LIMIT 1").get();
  if (hmUser) {
    db.prepare(`
      UPDATE users SET
        username = ?,
        password_hash = ?,
        full_name = CASE WHEN full_name = 'Md. Shafiqul Islam' THEN 'Headmaster' ELSE full_name END,
        full_name_bn = CASE WHEN full_name_bn = 'মোঃ শফিকুল ইসলাম' THEN 'প্রধান শিক্ষক' ELSE full_name_bn END,
        email = CASE WHEN email = 'headmaster@shaplahighschool.edu.bd' THEN '' ELSE email END,
        phone = CASE WHEN phone = '01711-000111' THEN '' ELSE phone END
      WHERE id = ?
    `).run(DEFAULT_HEADMASTER_USER, hashPassword(DEFAULT_HEADMASTER_PASS), hmUser.id);
  }

  // 3. Remove fake demo school profile if still untouched
  const settings = db.prepare('SELECT * FROM school_settings WHERE id = 1').get();
  if (settings && settings.school_name === 'Shapla Ideal High School') {
    db.prepare(`
      UPDATE school_settings SET
        school_name = 'School Management System',
        school_name_bn = 'বিদ্যালয় ব্যবস্থাপনা সিস্টেম',
        eiin = '',
        school_code = '',
        established_year = '',
        address = '',
        address_bn = '',
        phone = '',
        email = '',
        website = '',
        headmaster_name = 'Headmaster',
        headmaster_name_bn = 'প্রধান শিক্ষক',
        motto = 'শিক্ষা, শৃঙ্খলা, প্রগতি',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = 1
    `).run();
  }

  // 4. Delete only exact seeded demo records (preserving all user-created records)
  db.prepare("DELETE FROM testimonials WHERE serial_no = 'TST-2026-001'").run();
  db.prepare("DELETE FROM fee_payments WHERE receipt_no IN ('RCP-2026-0001', 'RCP-2026-0002')").run();
  db.prepare("DELETE FROM admissions WHERE application_no = 'ADM-2026-0001' AND full_name = 'Arafat Hossain'").run();
  db.prepare("DELETE FROM students WHERE student_uid IN ('202606001', '202606002', '202606003', '202609001', '202609002')").run();
  db.prepare("DELETE FROM teachers WHERE teacher_code IN ('TCH-001', 'TCH-002', 'TCH-003', 'TCH-004') AND email LIKE '%@shaplahighschool.edu.bd'").run();
  db.prepare("DELETE FROM exams WHERE name IN ('Half-Yearly Examination 2026', 'Annual Examination 2026') AND start_date IN ('2026-06-10', '2026-11-28')").run();
  db.prepare(`
    DELETE FROM notices WHERE title IN (
      'Admission Open for Academic Session 2026-2027',
      'Half-Yearly Exam 2026 Result Published',
      'Annual Exam 2026 Admit Card Distribution'
    )
  `).run();

  db.prepare("INSERT OR REPLACE INTO system_flags (key, value) VALUES ('demo_cleanup_v1', 'done')").run();
}
