import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Printer, Search, FileSpreadsheet } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/Modal';

export function ReportsPage() {
  const { schoolSettings } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const firstOfMonth = `${today.slice(0, 8)}01`;

  const [structure, setStructure] = useState({ sessions: [], classes: [], sections: [] });
  const [reportType, setReportType] = useState('fees'); // fees | admissions | attendance | exams | students
  const [fromDate, setFromDate] = useState(firstOfMonth);
  const [toDate, setToDate] = useState(today);
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feeType, setFeeType] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pdfModal, setPdfModal] = useState(false);

  useEffect(() => {
    apiRequest('/api/academics/structure').then(setStructure).catch(() => {});
  }, []);

  const loadReport = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        type: reportType,
        from_date: fromDate,
        to_date: toDate,
        class_id: classId,
        section_id: sectionId,
        status: statusFilter,
        fee_type: feeType,
      });
      const res = await apiRequest(`/api/reports?${qs.toString()}`);
      setReportData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [reportType]);

  const setQuickRange = (preset) => {
    const now = new Date();
    const end = now.toISOString().slice(0, 10);
    let start = end;
    if (preset === '7d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      start = d.toISOString().slice(0, 10);
    } else if (preset === 'month') {
      start = `${end.slice(0, 8)}01`;
    } else if (preset === 'year') {
      start = `${end.slice(0, 4)}-01-01`;
    }
    setFromDate(start);
    setToDate(end);
  };

  const exportCsv = () => {
    const rows = reportData?.rows || [];
    if (rows.length === 0) return alert('No rows to export.');
    const keys = Object.keys(rows[0]).filter((k) => k !== 'photo_data');
    const lines = [
      keys.join(','),
      ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportType}-report-${fromDate}-to-${toDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const classSections = structure.sections.filter((sec) => !classId || String(sec.class_id) === String(classId));

  const renderReportContent = () => {
    if (!reportData) return null;
    const rows = reportData.rows || [];
    const s = reportData.summary || {};

    return (
      <div className="pdf-doc bg-white p-5 rounded-xl border border-slate-200 text-slate-900">
        <div className="border-b-2 border-emerald-800 pb-3 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950 uppercase">
              {schoolSettings?.school_name || 'Shapla Ideal High School'}
            </h2>
            <p className="text-xs text-slate-600">
              Report: <strong className="uppercase">{reportType} Report</strong> | Period:{' '}
              <strong>{fromDate}</strong> to <strong>{toDate}</strong>
            </p>
          </div>
          <div className="text-right text-xs text-slate-500">
            Generated: {new Date().toLocaleDateString('en-GB')}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-xs">
          {reportType === 'fees' && (
            <>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-700">Total Fee Collected</div>
                <div className="text-lg font-extrabold text-emerald-900">৳ {Number(s.totalCollected || 0).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500">Total Receipts</div>
                <div className="text-lg font-extrabold">{s.totalReceipts || 0}</div>
              </div>
              {Object.entries(s.byMethod || {}).slice(0, 2).map(([m, amt]) => (
                <div key={m} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-500">{m}</div>
                  <div className="text-lg font-extrabold">৳ {Number(amt).toLocaleString()}</div>
                </div>
              ))}
            </>
          )}
          {reportType === 'admissions' && (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Total Applications</div><div className="text-lg font-extrabold">{s.total}</div></div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="text-emerald-700">Approved</div><div className="text-lg font-extrabold text-emerald-900">{s.approved}</div></div>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200"><div className="text-amber-700">Pending</div><div className="text-lg font-extrabold text-amber-900">{s.pending}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Admission Fees Paid</div><div className="text-lg font-extrabold">৳ {Number(s.totalFees || 0).toLocaleString()}</div></div>
            </>
          )}
          {reportType === 'attendance' && (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Students</div><div className="text-lg font-extrabold">{s.totalStudents}</div></div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="text-emerald-700">Total Present</div><div className="text-lg font-extrabold text-emerald-900">{s.sumPresent}</div></div>
              <div className="p-3 rounded-xl bg-red-50 border border-red-200"><div className="text-red-700">Total Absent</div><div className="text-lg font-extrabold text-red-900">{s.sumAbsent}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Attendance Rate</div><div className="text-lg font-extrabold">{s.overallRate}%</div></div>
            </>
          )}
          {reportType === 'exams' && (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Total Exams</div><div className="text-lg font-extrabold">{s.totalExams}</div></div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="text-emerald-700">Published Exams</div><div className="text-lg font-extrabold text-emerald-900">{s.published}</div></div>
            </>
          )}
          {reportType === 'students' && (
            <>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Total Students</div><div className="text-lg font-extrabold">{s.total}</div></div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200"><div className="text-emerald-700">Active</div><div className="text-lg font-extrabold text-emerald-900">{s.active}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Male</div><div className="text-lg font-extrabold">{s.male}</div></div>
              <div className="p-3 rounded-xl bg-slate-50 border"><div className="text-slate-500">Female</div><div className="text-lg font-extrabold">{s.female}</div></div>
            </>
          )}
        </div>

        {/* Detailed Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse border border-slate-300">
            <thead className="bg-slate-100 uppercase text-slate-700">
              {reportType === 'fees' && (
                <tr>
                  <th className="p-2 border">Date</th>
                  <th className="p-2 border">Receipt No</th>
                  <th className="p-2 border">Student ID & Name</th>
                  <th className="p-2 border">Class</th>
                  <th className="p-2 border">Fee Type</th>
                  <th className="p-2 border">Method</th>
                  <th className="p-2 border text-right">Amount</th>
                </tr>
              )}
              {reportType === 'admissions' && (
                <tr>
                  <th className="p-2 border">Date</th>
                  <th className="p-2 border">App No</th>
                  <th className="p-2 border">Applicant</th>
                  <th className="p-2 border">Class</th>
                  <th className="p-2 border">Phone</th>
                  <th className="p-2 border">Status</th>
                  <th className="p-2 border text-right">Fee</th>
                </tr>
              )}
              {reportType === 'attendance' && (
                <tr>
                  <th className="p-2 border">Roll</th>
                  <th className="p-2 border">Student ID</th>
                  <th className="p-2 border">Name</th>
                  <th className="p-2 border">Class</th>
                  <th className="p-2 border text-center">Present</th>
                  <th className="p-2 border text-center">Absent</th>
                  <th className="p-2 border text-center">Late</th>
                  <th className="p-2 border text-center">Rate</th>
                </tr>
              )}
              {reportType === 'exams' && (
                <tr>
                  <th className="p-2 border">Exam Name</th>
                  <th className="p-2 border">Class & Session</th>
                  <th className="p-2 border text-center">Examinees</th>
                  <th className="p-2 border text-center">Passed</th>
                  <th className="p-2 border text-center">Failed</th>
                  <th className="p-2 border text-center">Pass %</th>
                  <th className="p-2 border text-center">Top GPA</th>
                </tr>
              )}
              {reportType === 'students' && (
                <tr>
                  <th className="p-2 border">Admission Date</th>
                  <th className="p-2 border">Student ID</th>
                  <th className="p-2 border">Name</th>
                  <th className="p-2 border">Class & Roll</th>
                  <th className="p-2 border">Gender</th>
                  <th className="p-2 border">Phone</th>
                  <th className="p-2 border">Status</th>
                </tr>
              )}
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="hover:bg-slate-50">
                  {reportType === 'fees' && (
                    <>
                      <td className="p-2 border">{r.effective_date}</td>
                      <td className="p-2 border font-bold text-emerald-800">{r.receipt_no}</td>
                      <td className="p-2 border">{r.full_name} ({r.student_uid})</td>
                      <td className="p-2 border">{r.class_name}</td>
                      <td className="p-2 border">{r.fee_type} ({r.month_label})</td>
                      <td className="p-2 border">{r.payment_method}</td>
                      <td className="p-2 border text-right font-bold">৳ {Number(r.paid_amount).toLocaleString()}</td>
                    </>
                  )}
                  {reportType === 'admissions' && (
                    <>
                      <td className="p-2 border">{r.apply_date}</td>
                      <td className="p-2 border font-bold text-emerald-800">{r.application_no}</td>
                      <td className="p-2 border">{r.full_name}</td>
                      <td className="p-2 border">{r.class_name}</td>
                      <td className="p-2 border">{r.guardian_phone}</td>
                      <td className="p-2 border font-semibold">{r.status}</td>
                      <td className="p-2 border text-right">৳ {Number(r.admission_fee || 0).toLocaleString()}</td>
                    </>
                  )}
                  {reportType === 'attendance' && (
                    <>
                      <td className="p-2 border font-bold">{r.roll_number}</td>
                      <td className="p-2 border font-semibold text-emerald-800">{r.student_uid}</td>
                      <td className="p-2 border">{r.full_name}</td>
                      <td className="p-2 border">{r.class_name} {r.section_name ? `(${r.section_name})` : ''}</td>
                      <td className="p-2 border text-center text-emerald-700 font-bold">{r.present}</td>
                      <td className="p-2 border text-center text-red-600 font-bold">{r.absent}</td>
                      <td className="p-2 border text-center text-amber-600 font-bold">{r.late}</td>
                      <td className="p-2 border text-center font-bold">{r.percentage}%</td>
                    </>
                  )}
                  {reportType === 'exams' && (
                    <>
                      <td className="p-2 border font-bold">{r.name}</td>
                      <td className="p-2 border">{r.class_name} ({r.session_name})</td>
                      <td className="p-2 border text-center">{r.totalExaminees}</td>
                      <td className="p-2 border text-center text-emerald-700 font-bold">{r.passed}</td>
                      <td className="p-2 border text-center text-red-600 font-bold">{r.failed}</td>
                      <td className="p-2 border text-center font-bold">{r.passRate}%</td>
                      <td className="p-2 border text-center font-bold">{r.highestGpa}</td>
                    </>
                  )}
                  {reportType === 'students' && (
                    <>
                      <td className="p-2 border">{r.admission_date}</td>
                      <td className="p-2 border font-bold text-emerald-800">{r.student_uid}</td>
                      <td className="p-2 border font-semibold">{r.full_name}</td>
                      <td className="p-2 border">{r.class_name} • Roll {r.roll_number}</td>
                      <td className="p-2 border">{r.gender}</td>
                      <td className="p-2 border">{r.guardian_phone}</td>
                      <td className="p-2 border font-semibold">{r.status}</td>
                    </>
                  )}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-6 text-center text-slate-500">
                    No records found for this date range ({fromDate} to {toDate}).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-emerald-700" />
            Date-Range School Reports (তারিখ অনুযায়ী রিপোর্ট)
          </h2>
          <p className="text-xs text-slate-500">
            Generate Fee Collection, Admission, Attendance, Exam, and Student Roster reports for any specific date range.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold hover:bg-slate-100"
          >
            <FileSpreadsheet className="h-4 w-4" /> Export Excel/CSV
          </button>
          <button
            onClick={() => setPdfModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
          >
            <Printer className="h-4 w-4" /> Print / Download PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'fees', label: 'Fee Collection Report' },
            { id: 'admissions', label: 'Admission Report' },
            { id: 'attendance', label: 'Attendance Report' },
            { id: 'exams', label: 'Exam & Result Summary' },
            { id: 'students', label: 'Student Roster' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setReportType(t.id)}
              className={`px-3.5 py-2 rounded-xl font-bold ${
                reportType === t.id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 items-end">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">From Date</label>
            <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full p-2 border rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">To Date</label>
            <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full p-2 border rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Class</label>
            <select value={classId} onChange={(e) => { setClassId(e.target.value); setSectionId(''); }} className="w-full p-2 border rounded-xl">
              <option value="">All Classes</option>
              {structure.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {(reportType === 'attendance' || reportType === 'fees' || reportType === 'students') && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Section</label>
              <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-full p-2 border rounded-xl">
                <option value="">All Sections</option>
                {classSections.map((sec) => <option key={sec.id} value={sec.id}>{sec.name}</option>)}
              </select>
            </div>
          )}
          {reportType === 'fees' && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Fee Type</label>
              <select value={feeType} onChange={(e) => setFeeType(e.target.value)} className="w-full p-2 border rounded-xl">
                <option value="">All Fee Types</option>
                <option>Monthly Tuition Fee</option>
                <option>Exam Fee</option>
                <option>Regular Fee</option>
                <option>Session Fee</option>
                <option>Admission Fee</option>
              </select>
            </div>
          )}
          {reportType === 'admissions' && (
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full p-2 border rounded-xl">
                <option value="">All</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 lg:col-span-2">
            <button type="button" onClick={() => setQuickRange('today')} className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold">Today</button>
            <button type="button" onClick={() => setQuickRange('7d')} className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold">7 Days</button>
            <button type="button" onClick={() => setQuickRange('month')} className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold">This Month</button>
            <button type="button" onClick={() => setQuickRange('year')} className="px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold">This Year</button>
            <button
              type="button"
              onClick={loadReport}
              disabled={loading}
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center gap-1 ml-auto"
            >
              <Search className="h-3.5 w-3.5" /> {loading ? 'Loading...' : 'Generate'}
            </button>
          </div>
        </div>
      </div>

      {renderReportContent()}

      <Modal
        open={pdfModal}
        onClose={() => setPdfModal(false)}
        title={`Report — ${reportType.toUpperCase()} (${fromDate} to ${toDate})`}
        pdfFileName={`${reportType}-report-${fromDate}-to-${toDate}`}
        onPrint={() => window.print()}
      >
        {renderReportContent()}
      </Modal>
    </div>
  );
}
