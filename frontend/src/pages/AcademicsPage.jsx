import React, { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Edit3, Layers, BookOpen, Calendar, Users } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { Modal } from '../components/Modal';

export function AcademicsPage() {
  const [tab, setTab] = useState('classes'); // 'classes' | 'subjects' | 'sessions' | 'teachers'
  const [structure, setStructure] = useState({ sessions: [], classes: [], sections: [], subjects: [] });
  const [teachers, setTeachers] = useState([]);
  const [msg, setMsg] = useState('');

  // Forms
  const [newClass, setNewClass] = useState({ name: '', name_bn: '', level_order: 1, has_groups: false });
  const [editingClass, setEditingClass] = useState(null);

  const [newSection, setNewSection] = useState({ class_id: '', name: '', capacity: 50 });
  const [editingSection, setEditingSection] = useState(null);

  const [newSession, setNewSession] = useState('');
  const [editingSession, setEditingSession] = useState(null);

  const [subjectClassFilter, setSubjectClassFilter] = useState('');
  const [newSubject, setNewSubject] = useState({
    class_id: '',
    code: '',
    name: '',
    name_bn: '',
    group_name: 'All',
    full_marks: 100,
    pass_marks: 33,
    cq_max: 70,
    mcq_max: 30,
    practical_max: 0,
  });
  const [editingSubject, setEditingSubject] = useState(null);

  const [newTeacher, setNewTeacher] = useState({
    full_name: '',
    full_name_bn: '',
    designation: 'Assistant Teacher',
    subject_specialty: '',
    qualification: '',
    phone: '',
    email: '',
  });
  const [editingTeacher, setEditingTeacher] = useState(null);

  const load = async () => {
    const [st, tc] = await Promise.all([apiRequest('/api/academics/structure'), apiRequest('/api/academics/teachers')]);
    setStructure(st);
    setTeachers(tc.teachers || []);
    const firstClsId = st.classes?.[0]?.id ? String(st.classes[0].id) : '';
    setNewSection((p) => ({ ...p, class_id: p.class_id || firstClsId }));
    setNewSubject((p) => ({ ...p, class_id: p.class_id || firstClsId }));
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  // Classes handlers
  const handleAddClass = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/academics/classes', { method: 'POST', body: JSON.stringify(newClass) });
      setNewClass({ name: '', name_bn: '', level_order: (structure.classes?.length || 0) + 1, has_groups: false });
      flash('New class added!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/academics/classes/${editingClass.id}`, { method: 'PUT', body: JSON.stringify(editingClass) });
      setEditingClass(null);
      flash('Class updated!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteClass = async (c) => {
    if (!confirm(`Delete class "${c.name}"?`)) return;
    try {
      await apiRequest(`/api/academics/classes/${c.id}`, { method: 'DELETE' });
      flash('Class deleted.');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  // Sections handlers
  const handleAddSection = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/academics/sections', { method: 'POST', body: JSON.stringify(newSection) });
      setNewSection((p) => ({ ...p, name: '', capacity: 50 }));
      flash('Section added!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveSection = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/academics/sections/${editingSection.id}`, { method: 'PUT', body: JSON.stringify(editingSection) });
      setEditingSection(null);
      flash('Section updated!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSection = async (sec) => {
    if (!confirm(`Delete section "${sec.name}" from ${sec.class_name}?`)) return;
    await apiRequest(`/api/academics/sections/${sec.id}`, { method: 'DELETE' });
    flash('Section removed.');
    load();
  };

  // Sessions handlers
  const addSession = async (e) => {
    e.preventDefault();
    if (!newSession.trim()) return;
    try {
      await apiRequest('/api/academics/sessions', { method: 'POST', body: JSON.stringify({ name: newSession }) });
      setNewSession('');
      flash('Session added!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const saveEditSession = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/academics/sessions/${editingSession.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editingSession.name }),
      });
      setEditingSession(null);
      flash('Session updated!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteSession = async (s) => {
    if (!confirm(`Delete session "${s.name}"?`)) return;
    try {
      await apiRequest(`/api/academics/sessions/${s.id}`, { method: 'DELETE' });
      flash('Session deleted.');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const activateSession = async (id) => {
    await apiRequest(`/api/academics/sessions/${id}/activate`, { method: 'PUT' });
    flash('Active session changed!');
    load();
  };

  // Subjects handlers
  const addSubject = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/api/academics/subjects', { method: 'POST', body: JSON.stringify(newSubject) });
      setNewSubject((p) => ({ ...p, code: '', name: '', name_bn: '' }));
      flash('Subject added!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const saveEditSubject = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/academics/subjects/${editingSubject.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingSubject),
      });
      setEditingSubject(null);
      flash('Subject updated!');
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  // Teachers handlers
  const addTeacher = async (e) => {
    e.preventDefault();
    await apiRequest('/api/academics/teachers', { method: 'POST', body: JSON.stringify(newTeacher) });
    setNewTeacher({ full_name: '', full_name_bn: '', designation: 'Assistant Teacher', subject_specialty: '', qualification: '', phone: '', email: '' });
    flash('Teacher added!');
    load();
  };

  const saveEditTeacher = async (e) => {
    e.preventDefault();
    await apiRequest(`/api/academics/teachers/${editingTeacher.id}`, {
      method: 'PUT',
      body: JSON.stringify(editingTeacher),
    });
    setEditingTeacher(null);
    flash('Teacher details updated!');
    load();
  };

  const filteredSubjects = subjectClassFilter
    ? structure.subjects.filter((s) => String(s.class_id) === String(subjectClassFilter))
    : structure.subjects;

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap gap-2">
        {[
          { id: 'classes', label: 'Classes & Sections (শ্রেণি ও শাখা)', icon: Layers },
          { id: 'subjects', label: 'Subjects (বিষয়)', icon: BookOpen },
          { id: 'sessions', label: 'Academic Sessions (শিক্ষাবর্ষ)', icon: Calendar },
          { id: 'teachers', label: 'Teachers & Staff (শিক্ষক ও স্টাফ)', icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
                tab === t.id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">{msg}</div>}

      {/* TAB 1: CLASSES & SECTIONS */}
      {tab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Classes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-slate-800">Classes (শ্রেণি ব্যবস্থাপনা)</h3>
            <form onSubmit={handleAddClass} className="grid grid-cols-2 gap-2.5 text-xs">
              <input
                type="text"
                required
                placeholder="Class Name (e.g. Class 5 / Play) *"
                value={newClass.name}
                onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                className="p-2 border rounded-xl"
              />
              <input
                type="text"
                placeholder="বাংলা নাম (যেমন: পঞ্চম শ্রেণি)"
                value={newClass.name_bn}
                onChange={(e) => setNewClass({ ...newClass, name_bn: e.target.value })}
                className="p-2 border rounded-xl font-bangla"
              />
              <input
                type="number"
                placeholder="Order (e.g. 5)"
                value={newClass.level_order}
                onChange={(e) => setNewClass({ ...newClass, level_order: e.target.value })}
                className="p-2 border rounded-xl"
              />
              <label className="inline-flex items-center gap-2 px-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(newClass.has_groups)}
                  onChange={(e) => setNewClass({ ...newClass, has_groups: e.target.checked })}
                />
                Has Science/Arts/Com?
              </label>
              <button type="submit" className="col-span-2 py-2 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1">
                <Plus className="h-4 w-4" /> Add Class (শ্রেণি যোগ করুন)
              </button>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {structure.classes.map((c) => (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border text-xs">
                  <div>
                    <strong className="text-sm text-slate-900">{c.name}</strong>{' '}
                    <span className="text-emerald-700 font-bangla">({c.name_bn})</span>
                    <div className="text-slate-500">
                      Order: {c.level_order} • {c.has_groups ? 'Groups Enabled (Science/Humanities/Business)' : 'General'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setEditingClass({ ...c, has_groups: Boolean(c.has_groups) })}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteClass(c)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                      title="Delete Class"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sections */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-slate-800">Sections (শাখা ব্যবস্থাপনা)</h3>
            <form onSubmit={handleAddSection} className="grid grid-cols-3 gap-2 text-xs">
              <select
                required
                value={newSection.class_id}
                onChange={(e) => setNewSection({ ...newSection, class_id: e.target.value })}
                className="p-2 border rounded-xl"
              >
                {structure.classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Section Name (e.g. A / Golap) *"
                value={newSection.name}
                onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                className="p-2 border rounded-xl"
              />
              <input
                type="number"
                placeholder="Capacity"
                value={newSection.capacity}
                onChange={(e) => setNewSection({ ...newSection, capacity: e.target.value })}
                className="p-2 border rounded-xl"
              />
              <button type="submit" className="col-span-3 py-2 rounded-xl bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1">
                <Plus className="h-4 w-4" /> Add Section (শাখা যোগ করুন)
              </button>
            </form>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {structure.sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border text-xs">
                  <div>
                    <strong className="text-sm text-slate-900">{sec.class_name} — {sec.name}</strong>
                    <div className="text-slate-500">Capacity: {sec.capacity} students</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setEditingSection({ ...sec })}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteSection(sec)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                      title="Delete Section"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUBJECTS */}
      {tab === 'subjects' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-800">Class-wise Subjects (শ্রেণিভিত্তিক বিষয় ও নম্বর বণ্টন)</h3>
            <select
              value={subjectClassFilter}
              onChange={(e) => setSubjectClassFilter(e.target.value)}
              className="p-2 border rounded-xl text-xs"
            >
              <option value="">Filter: All Classes</option>
              {structure.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <form onSubmit={addSubject} className="grid grid-cols-2 md:grid-cols-10 gap-2 text-xs">
            <select value={newSubject.class_id} onChange={(e) => setNewSubject({ ...newSubject, class_id: e.target.value })} className="p-2 border rounded-xl md:col-span-2">
              {structure.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="text" required placeholder="Code (101)" value={newSubject.code} onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })} className="p-2 border rounded-xl" />
            <input type="text" required placeholder="Subject Name *" value={newSubject.name} onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })} className="p-2 border rounded-xl md:col-span-2" />
            <input type="text" placeholder="বাংলা নাম" value={newSubject.name_bn} onChange={(e) => setNewSubject({ ...newSubject, name_bn: e.target.value })} className="p-2 border rounded-xl font-bangla" />
            <input type="number" placeholder="Full" title="Full Marks" value={newSubject.full_marks} onChange={(e) => setNewSubject({ ...newSubject, full_marks: e.target.value })} className="p-2 border rounded-xl" />
            <input type="number" placeholder="CQ" title="CQ Max" value={newSubject.cq_max} onChange={(e) => setNewSubject({ ...newSubject, cq_max: e.target.value })} className="p-2 border rounded-xl" />
            <input type="number" placeholder="MCQ" title="MCQ Max" value={newSubject.mcq_max} onChange={(e) => setNewSubject({ ...newSubject, mcq_max: e.target.value })} className="p-2 border rounded-xl" />
            <input type="number" placeholder="Prac" title="Practical Max" value={newSubject.practical_max} onChange={(e) => setNewSubject({ ...newSubject, practical_max: e.target.value })} className="p-2 border rounded-xl" />
            <button type="submit" className="px-3 py-2 rounded-xl bg-emerald-700 text-white font-bold md:col-span-10">Add Subject</button>
          </form>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b uppercase text-slate-600">
                <tr>
                  <th className="p-2.5">Class</th>
                  <th className="p-2.5">Code</th>
                  <th className="p-2.5">Subject</th>
                  <th className="p-2.5">Full / Pass</th>
                  <th className="p-2.5">CQ / MCQ / Prac</th>
                  <th className="p-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubjects.map((sub) => (
                  <tr key={sub.id}>
                    <td className="p-2.5 font-semibold">{sub.class_name}</td>
                    <td className="p-2.5">{sub.code}</td>
                    <td className="p-2.5 font-medium">{sub.name} {sub.name_bn ? <span className="text-slate-500 font-bangla">({sub.name_bn})</span> : null}</td>
                    <td className="p-2.5">{sub.full_marks} / {sub.pass_marks}</td>
                    <td className="p-2.5">CQ: {sub.cq_max} | MCQ: {sub.mcq_max} | Prac: {sub.practical_max}</td>
                    <td className="p-2.5 text-right space-x-2">
                      <button
                        onClick={() => setEditingSubject({ ...sub })}
                        className="px-2 py-1 rounded border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100"
                      >
                        Edit
                      </button>
                      <button
                        onClick={async () => {
                          if (!confirm(`Delete subject "${sub.name}"?`)) return;
                          await apiRequest(`/api/academics/subjects/${sub.id}`, { method: 'DELETE' });
                          load();
                        }}
                        className="text-red-600 hover:underline font-semibold"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SESSIONS */}
      {tab === 'sessions' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 max-w-xl">
          <h3 className="font-bold text-slate-800">Academic Sessions (শিক্ষাবর্ষ)</h3>
          <form onSubmit={addSession} className="flex gap-2">
            <input type="text" placeholder="e.g. 2027" value={newSession} onChange={(e) => setNewSession(e.target.value)} className="flex-1 p-2 border rounded-xl text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
              <Plus className="h-4 w-4" /> Add Session
            </button>
          </form>
          <div className="space-y-2">
            {structure.sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border">
                <span className="font-bold text-sm">Session {s.name}</span>
                <div className="flex items-center gap-2">
                  {s.is_active ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Active
                    </span>
                  ) : (
                    <button onClick={() => activateSession(s.id)} className="px-3 py-1 rounded-lg bg-slate-200 text-xs font-semibold hover:bg-emerald-600 hover:text-white">
                      Set Active
                    </button>
                  )}
                  <button
                    onClick={() => setEditingSession({ ...s })}
                    className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                  >
                    Edit
                  </button>
                  {!s.is_active && (
                    <button onClick={() => deleteSession(s)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: TEACHERS */}
      {tab === 'teachers' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="font-bold text-slate-800">Teachers & Staff Directory (শিক্ষক ও স্টাফ)</h3>
          <form onSubmit={addTeacher} className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
            <input type="text" required placeholder="Teacher / Staff Name *" value={newTeacher.full_name} onChange={(e) => setNewTeacher({ ...newTeacher, full_name: e.target.value })} className="p-2 border rounded-xl" />
            <input type="text" required placeholder="Phone *" value={newTeacher.phone} onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })} className="p-2 border rounded-xl" />
            <input type="text" placeholder="Designation" value={newTeacher.designation} onChange={(e) => setNewTeacher({ ...newTeacher, designation: e.target.value })} className="p-2 border rounded-xl" />
            <input type="text" placeholder="Subject Specialty" value={newTeacher.subject_specialty} onChange={(e) => setNewTeacher({ ...newTeacher, subject_specialty: e.target.value })} className="p-2 border rounded-xl" />
            <button type="submit" className="px-3 py-2 rounded-xl bg-emerald-700 text-white font-bold">Add Teacher / Staff</button>
          </form>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {teachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border text-xs gap-2">
                <div>
                  <strong className="text-sm">{t.full_name}</strong> ({t.teacher_code})
                  <span className={`ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                    {t.status}
                  </span>
                  <div className="text-slate-500">{t.designation} • {t.subject_specialty || 'General'} • {t.phone}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => setEditingTeacher({ ...t })}
                    className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 font-semibold hover:bg-amber-100 inline-flex items-center gap-1"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={async () => {
                      if (!confirm(`Delete ${t.full_name}?`)) return;
                      await apiRequest(`/api/academics/teachers/${t.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Class Modal */}
      <Modal open={Boolean(editingClass)} onClose={() => setEditingClass(null)} title={`Edit Class — ${editingClass?.name || ''}`} maxWidth="max-w-md">
        {editingClass && (
          <form onSubmit={handleSaveClass} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class Name (English) *</label>
              <input type="text" required value={editingClass.name} onChange={(e) => setEditingClass({ ...editingClass, name: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">বাংলা নাম</label>
              <input type="text" value={editingClass.name_bn} onChange={(e) => setEditingClass({ ...editingClass, name_bn: e.target.value })} className="w-full p-2 border rounded-xl font-bangla" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Level Order</label>
              <input type="number" value={editingClass.level_order} onChange={(e) => setEditingClass({ ...editingClass, level_order: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={Boolean(editingClass.has_groups)} onChange={(e) => setEditingClass({ ...editingClass, has_groups: e.target.checked })} />
              Has Groups (Science / Humanities / Business Studies)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingClass(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold">Save Class</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Section Modal */}
      <Modal open={Boolean(editingSection)} onClose={() => setEditingSection(null)} title={`Edit Section — ${editingSection?.name || ''}`} maxWidth="max-w-md">
        {editingSection && (
          <form onSubmit={handleSaveSection} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class *</label>
              <select value={editingSection.class_id} onChange={(e) => setEditingSection({ ...editingSection, class_id: e.target.value })} className="w-full p-2 border rounded-xl">
                {structure.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Section Name *</label>
              <input type="text" required value={editingSection.name} onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Capacity</label>
              <input type="number" value={editingSection.capacity} onChange={(e) => setEditingSection({ ...editingSection, capacity: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingSection(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold">Save Section</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Subject Modal */}
      <Modal open={Boolean(editingSubject)} onClose={() => setEditingSubject(null)} title={`Edit Subject — ${editingSubject?.name || ''}`} maxWidth="max-w-lg">
        {editingSubject && (
          <form onSubmit={saveEditSubject} className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
              <select value={editingSubject.class_id} onChange={(e) => setEditingSubject({ ...editingSubject, class_id: e.target.value })} className="w-full p-2 border rounded-xl">
                {structure.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Code *</label>
              <input type="text" required value={editingSubject.code} onChange={(e) => setEditingSubject({ ...editingSubject, code: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject Name *</label>
              <input type="text" required value={editingSubject.name} onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">বাংলা নাম</label>
              <input type="text" value={editingSubject.name_bn || ''} onChange={(e) => setEditingSubject({ ...editingSubject, name_bn: e.target.value })} className="w-full p-2 border rounded-xl font-bangla" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Marks</label>
              <input type="number" value={editingSubject.full_marks} onChange={(e) => setEditingSubject({ ...editingSubject, full_marks: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pass Marks</label>
              <input type="number" value={editingSubject.pass_marks} onChange={(e) => setEditingSubject({ ...editingSubject, pass_marks: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">CQ Max</label>
              <input type="number" value={editingSubject.cq_max} onChange={(e) => setEditingSubject({ ...editingSubject, cq_max: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">MCQ Max</label>
              <input type="number" value={editingSubject.mcq_max} onChange={(e) => setEditingSubject({ ...editingSubject, mcq_max: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Practical Max</label>
              <input type="number" min="0" value={editingSubject.practical_max ?? 0} onChange={(e) => setEditingSubject({ ...editingSubject, practical_max: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Group</label>
              <select value={editingSubject.group_name || 'All'} onChange={(e) => setEditingSubject({ ...editingSubject, group_name: e.target.value })} className="w-full p-2 border rounded-xl">
                <option value="All">All</option>
                <option value="General">General</option>
                <option value="Science">Science</option>
                <option value="Humanities">Humanities</option>
                <option value="Business Studies">Business Studies</option>
              </select>
            </div>
            <div className="col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingSubject(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold">Save Subject</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Session Modal */}
      <Modal open={Boolean(editingSession)} onClose={() => setEditingSession(null)} title="Edit Academic Session" maxWidth="max-w-sm">
        {editingSession && (
          <form onSubmit={saveEditSession} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Session Name *</label>
              <input type="text" required value={editingSession.name} onChange={(e) => setEditingSession({ ...editingSession, name: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSession(null)} className="px-4 py-2 rounded-xl border">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold">Save</button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Teacher Modal */}
      <Modal
        open={Boolean(editingTeacher)}
        onClose={() => setEditingTeacher(null)}
        title={`Edit Teacher / Staff — ${editingTeacher?.full_name || ''}`}
        maxWidth="max-w-xl"
      >
        {editingTeacher && (
          <form onSubmit={saveEditTeacher} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
              <input type="text" required value={editingTeacher.full_name} onChange={(e) => setEditingTeacher({ ...editingTeacher, full_name: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">নাম (বাংলায়)</label>
              <input type="text" value={editingTeacher.full_name_bn || ''} onChange={(e) => setEditingTeacher({ ...editingTeacher, full_name_bn: e.target.value })} className="w-full p-2 border rounded-xl font-bangla" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Designation *</label>
              <input type="text" required value={editingTeacher.designation} onChange={(e) => setEditingTeacher({ ...editingTeacher, designation: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject Specialty</label>
              <input type="text" value={editingTeacher.subject_specialty || ''} onChange={(e) => setEditingTeacher({ ...editingTeacher, subject_specialty: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Qualification</label>
              <input type="text" value={editingTeacher.qualification || ''} onChange={(e) => setEditingTeacher({ ...editingTeacher, qualification: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
              <input type="text" required value={editingTeacher.phone} onChange={(e) => setEditingTeacher({ ...editingTeacher, phone: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
              <input type="email" value={editingTeacher.email || ''} onChange={(e) => setEditingTeacher({ ...editingTeacher, email: e.target.value })} className="w-full p-2 border rounded-xl" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select value={editingTeacher.status || 'Active'} onChange={(e) => setEditingTeacher({ ...editingTeacher, status: e.target.value })} className="w-full p-2 border rounded-xl">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingTeacher(null)} className="px-4 py-2 rounded-xl border border-slate-300">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-bold">Save Changes</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
