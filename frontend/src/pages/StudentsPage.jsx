import React, { useEffect, useState } from 'react';
import { Eye, Plus, Search, CreditCard, Edit3, Trash2 } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { hasPermission } from '../utils/permissions';
import { Modal } from '../components/Modal';
import { StudentIdCardDoc } from '../components/PrintableDocs';
import { StudentFormModal } from '../components/StudentFormModal';

export function StudentsPage({ onOpenStudentProfile }) {
  const { user, schoolSettings } = useAuth();
  const canManage = hasPermission(user, 'students:manage');

  const [students, setStudents] = useState([]);
  const [structure, setStructure] = useState({ sessions: [], classes: [], sections: [] });
  const [filters, setFilters] = useState({ session_id: '', class_id: '', status: 'Active', search: '' });
  const [formModal, setFormModal] = useState({ open: false, student: null });
  const [idCardStudent, setIdCardStudent] = useState(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [stData, listData] = await Promise.all([
      apiRequest('/api/academics/structure'),
      apiRequest(
        `/api/students?session_id=${filters.session_id}&class_id=${filters.class_id}&status=${filters.status}&search=${encodeURIComponent(
          filters.search
        )}`
      ),
    ]);
    setStructure(stData);
    setStudents(listData.students || []);
  };

  useEffect(() => {
    load();
  }, [filters.session_id, filters.class_id, filters.status]);

  const handleDelete = async (st) => {
    if (!confirm(`Delete student "${st.full_name}" (ID: ${st.student_uid})? This will also remove their marks, attendance, and fee records.`)) {
      return;
    }
    try {
      const res = await apiRequest(`/api/students/${st.id}`, { method: 'DELETE' });
      setMsg(res.message);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Students Directory (শিক্ষার্থী তালিকা)</h2>
          <p className="text-xs text-slate-500">Click any student or search by Student ID Number to view details, edit, or delete.</p>
        </div>
        {canManage && (
          <button
            onClick={() => setFormModal({ open: true, student: null })}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" /> Register Student
          </button>
        )}
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">
          {msg}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center">
        <select
          value={filters.session_id}
          onChange={(e) => setFilters({ ...filters, session_id: e.target.value })}
          className="p-2 border border-slate-300 rounded-xl text-sm"
        >
          <option value="">All Sessions</option>
          {structure.sessions.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <select
          value={filters.class_id}
          onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}
          className="p-2 border border-slate-300 rounded-xl text-sm"
        >
          <option value="">All Classes</option>
          {structure.classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="p-2 border border-slate-300 rounded-xl text-sm"
        >
          <option value="Active">Active</option>
          <option value="Graduated">Graduated</option>
          <option value="Inactive">Inactive</option>
          <option value="All">All</option>
        </select>

        <div className="flex flex-1 min-w-[200px] gap-2">
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search Student ID, Name, Roll, Phone..."
            className="flex-1 p-2 border border-slate-300 rounded-xl text-sm"
          />
          <button onClick={load} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1">
            <Search className="h-3.5 w-3.5" /> Search
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr>
              <th className="p-3.5">Student ID</th>
              <th className="p-3.5">Student Name</th>
              <th className="p-3.5">Class & Section</th>
              <th className="p-3.5">Roll</th>
              <th className="p-3.5">Guardian Phone</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((st) => (
              <tr key={st.id} className="hover:bg-slate-50">
                <td className="p-3.5 font-extrabold text-emerald-800">{st.student_uid}</td>
                <td className="p-3.5">
                  <div className="font-semibold text-slate-900">{st.full_name}</div>
                  {st.full_name_bn && <div className="text-xs text-slate-500 font-bangla">{st.full_name_bn}</div>}
                </td>
                <td className="p-3.5">
                  {st.class_name} {st.section_name ? `(${st.section_name})` : ''}
                  <div className="text-xs text-slate-500">Session {st.session_name}</div>
                </td>
                <td className="p-3.5 font-bold">{st.roll_number}</td>
                <td className="p-3.5">{st.guardian_phone}</td>
                <td className="p-3.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    st.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {st.status}
                  </span>
                </td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    <button
                      onClick={() => setIdCardStudent(st)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1"
                    >
                      <CreditCard className="h-3.5 w-3.5" /> ID Card
                    </button>
                    <button
                      onClick={() => onOpenStudentProfile(st.student_uid)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 inline-flex items-center gap-1"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </button>
                    {canManage && (
                      <>
                        <button
                          onClick={() => setFormModal({ open: true, student: st })}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(st)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200"
                          title="Delete Student"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {students.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">No students found.</div>
        )}
      </div>

      <StudentFormModal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, student: null })}
        student={formModal.student}
        structure={structure}
        onSaved={(message) => {
          setMsg(message);
          load();
        }}
      />

      <Modal
        open={Boolean(idCardStudent)}
        onClose={() => setIdCardStudent(null)}
        title="Student Identity Card"
        pdfFileName={`Student-ID-Card-${idCardStudent?.student_uid || 'student'}`}
        maxWidth="max-w-lg"
        onPrint={() => window.print()}
      >
        <StudentIdCardDoc student={idCardStudent} settings={schoolSettings} />
      </Modal>
    </div>
  );
}
