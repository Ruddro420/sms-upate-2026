import express from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../auth.js';
import { computeStudentExamSummary } from '../grading.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const {
    type = 'fees',
    from_date = '',
    to_date = '',
    class_id = '',
    section_id = '',
    session_id = '',
    status = '',
    fee_type = '',
  } = req.query;

  const db = getDb();
  const from = from_date || '2000-01-01';
  const to = to_date || '2099-12-31';

  if (type === 'fees') {
    let sql = `
      SELECT fp.*, st.student_uid, st.full_name, st.roll_number,
             c.name as class_name, sec.name as section_name, s.name as session_name,
             COALESCE(fp.payment_date, date(fp.created_at)) as effective_date
      FROM fee_payments fp
      JOIN students st ON st.id = fp.student_id
      JOIN classes c ON c.id = st.class_id
      LEFT JOIN sections sec ON sec.id = st.section_id
      JOIN academic_sessions s ON s.id = fp.session_id
      WHERE COALESCE(fp.payment_date, date(fp.created_at)) >= ?
        AND COALESCE(fp.payment_date, date(fp.created_at)) <= ?
    `;
    const params = [from, to];

    if (class_id) {
      sql += ' AND st.class_id = ?';
      params.push(Number(class_id));
    }
    if (section_id) {
      sql += ' AND st.section_id = ?';
      params.push(Number(section_id));
    }
    if (fee_type) {
      sql += ' AND fp.fee_type = ?';
      params.push(fee_type);
    }
    sql += ' ORDER BY effective_date DESC, fp.id DESC';

    const rows = db.prepare(sql).all(...params);
    const totalCollected = rows.reduce((sum, r) => sum + Number(r.paid_amount || 0), 0);
    const byMethod = {};
    for (const r of rows) {
      byMethod[r.payment_method] = (byMethod[r.payment_method] || 0) + Number(r.paid_amount || 0);
    }

    return res.json({
      type: 'fees',
      from,
      to,
      summary: { totalReceipts: rows.length, totalCollected, byMethod },
      rows,
    });
  }

  if (type === 'admissions') {
    let sql = `
      SELECT a.*, c.name as class_name, sec.name as section_name, s.name as session_name,
             date(a.created_at) as apply_date
      FROM admissions a
      JOIN classes c ON c.id = a.applying_class_id
      LEFT JOIN sections sec ON sec.id = a.section_id
      JOIN academic_sessions s ON s.id = a.session_id
      WHERE date(a.created_at) >= ? AND date(a.created_at) <= ?
    `;
    const params = [from, to];
    if (class_id) {
      sql += ' AND a.applying_class_id = ?';
      params.push(Number(class_id));
    }
    if (status) {
      sql += ' AND a.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY a.id DESC';

    const rows = db.prepare(sql).all(...params);
    const approved = rows.filter((r) => r.status === 'Approved').length;
    const pending = rows.filter((r) => r.status === 'Pending').length;
    const rejected = rows.filter((r) => r.status === 'Rejected').length;
    const totalFees = rows
      .filter((r) => r.fee_paid)
      .reduce((sum, r) => sum + Number(r.admission_fee || 0), 0);

    return res.json({
      type: 'admissions',
      from,
      to,
      summary: { total: rows.length, approved, pending, rejected, totalFees },
      rows,
    });
  }

  if (type === 'attendance') {
    let stSql = `
      SELECT st.id, st.student_uid, st.full_name, st.roll_number,
             c.name as class_name, sec.name as section_name
      FROM students st
      JOIN classes c ON c.id = st.class_id
      LEFT JOIN sections sec ON sec.id = st.section_id
      WHERE st.status = 'Active'
    `;
    const stParams = [];
    if (class_id) {
      stSql += ' AND st.class_id = ?';
      stParams.push(Number(class_id));
    }
    if (section_id) {
      stSql += ' AND st.section_id = ?';
      stParams.push(Number(section_id));
    }
    if (session_id) {
      stSql += ' AND st.session_id = ?';
      stParams.push(Number(session_id));
    }
    stSql += ' ORDER BY c.level_order ASC, st.roll_number ASC';

    const students = db.prepare(stSql).all(...stParams);
    const attRows = db
      .prepare(
        `SELECT student_id, status, COUNT(*) as cnt
         FROM attendance
         WHERE attendance_date >= ? AND attendance_date <= ?
         GROUP BY student_id, status`
      )
      .all(from, to);

    const attMap = new Map();
    for (const a of attRows) {
      if (!attMap.has(a.student_id)) attMap.set(a.student_id, { Present: 0, Absent: 0, Late: 0 });
      attMap.get(a.student_id)[a.status] = a.cnt;
    }

    let sumPresent = 0;
    let sumAbsent = 0;
    let sumLate = 0;
    const rows = students.map((st) => {
      const counts = attMap.get(st.id) || { Present: 0, Absent: 0, Late: 0 };
      const total = counts.Present + counts.Absent + counts.Late;
      const pct = total > 0 ? Math.round(((counts.Present + counts.Late) / total) * 100) : 0;
      sumPresent += counts.Present;
      sumAbsent += counts.Absent;
      sumLate += counts.Late;
      return {
        ...st,
        present: counts.Present,
        absent: counts.Absent,
        late: counts.Late,
        total_days: total,
        percentage: pct,
      };
    });

    const grandTotal = sumPresent + sumAbsent + sumLate;
    return res.json({
      type: 'attendance',
      from,
      to,
      summary: {
        totalStudents: rows.length,
        sumPresent,
        sumAbsent,
        sumLate,
        overallRate: grandTotal > 0 ? Math.round(((sumPresent + sumLate) / grandTotal) * 100) : 0,
      },
      rows,
    });
  }

  if (type === 'exams') {
    let exSql = `
      SELECT e.*, c.name as class_name, s.name as session_name
      FROM exams e
      JOIN classes c ON c.id = e.class_id
      JOIN academic_sessions s ON s.id = e.session_id
      WHERE date(e.created_at) >= ? AND date(e.created_at) <= ?
    `;
    const exParams = [from, to];
    if (class_id) {
      exSql += ' AND e.class_id = ?';
      exParams.push(Number(class_id));
    }
    if (session_id) {
      exSql += ' AND e.session_id = ?';
      exParams.push(Number(session_id));
    }
    exSql += ' ORDER BY e.id DESC';

    const exams = db.prepare(exSql).all(...exParams);
    const rows = exams.map((ex) => {
      const marks = db
        .prepare(
          `SELECT em.*, sub.full_marks
           FROM exam_marks em
           JOIN subjects sub ON sub.id = em.subject_id
           WHERE em.exam_id = ?`
        )
        .all(ex.id);

      const byStudent = new Map();
      for (const m of marks) {
        if (!byStudent.has(m.student_id)) byStudent.set(m.student_id, []);
        byStudent.get(m.student_id).push(m);
      }

      let passed = 0;
      let failed = 0;
      let highestGpa = 0;
      for (const stMarks of byStudent.values()) {
        const s = computeStudentExamSummary(stMarks);
        if (s.passed) passed += 1;
        else failed += 1;
        if (s.gpa > highestGpa) highestGpa = s.gpa;
      }

      const totalExaminees = passed + failed;
      return {
        ...ex,
        totalExaminees,
        passed,
        failed,
        passRate: totalExaminees > 0 ? Math.round((passed / totalExaminees) * 100) : 0,
        highestGpa: highestGpa.toFixed(2),
      };
    });

    return res.json({
      type: 'exams',
      from,
      to,
      summary: {
        totalExams: rows.length,
        published: rows.filter((r) => r.is_published).length,
      },
      rows,
    });
  }

  // Default: students roster summary
  let stuSql = `
    SELECT st.*, c.name as class_name, sec.name as section_name, s.name as session_name
    FROM students st
    JOIN classes c ON c.id = st.class_id
    LEFT JOIN sections sec ON sec.id = st.section_id
    JOIN academic_sessions s ON s.id = st.session_id
    WHERE COALESCE(st.admission_date, date(st.created_at)) >= ?
      AND COALESCE(st.admission_date, date(st.created_at)) <= ?
  `;
  const stuParams = [from, to];
  if (class_id) {
    stuSql += ' AND st.class_id = ?';
    stuParams.push(Number(class_id));
  }
  if (section_id) {
    stuSql += ' AND st.section_id = ?';
    stuParams.push(Number(section_id));
  }
  if (status) {
    stuSql += ' AND st.status = ?';
    stuParams.push(status);
  }
  stuSql += ' ORDER BY c.level_order ASC, st.roll_number ASC';

  const rows = db.prepare(stuSql).all(...stuParams);
  return res.json({
    type: 'students',
    from,
    to,
    summary: {
      total: rows.length,
      male: rows.filter((r) => r.gender === 'Male').length,
      female: rows.filter((r) => r.gender === 'Female').length,
      active: rows.filter((r) => r.status === 'Active').length,
    },
    rows,
  });
});

export default router;
