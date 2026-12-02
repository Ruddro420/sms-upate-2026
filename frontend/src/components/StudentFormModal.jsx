import React, { useEffect, useState } from 'react';
import { apiRequest, fileToBase64 } from '../utils/api';
import { Modal } from './Modal';

export function StudentFormModal({ open, onClose, student, structure, onSaved }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const activeSess = structure?.sessions?.find((s) => s.is_active) || structure?.sessions?.[0];
    const firstCls = structure?.classes?.[0];
    if (student) {
      setForm({
        session_id: String(student.session_id || ''),
        class_id: String(student.class_id || ''),
        section_id: student.section_id ? String(student.section_id) : '',
        group_name: student.group_name || 'General',
        roll_number: student.roll_number ?? '',
        status: student.status || 'Active',
        full_name: student.full_name || '',
        full_name_bn: student.full_name_bn || '',
        father_name: student.father_name || '',
        father_name_bn: student.father_name_bn || '',
        mother_name: student.mother_name || '',
        mother_name_bn: student.mother_name_bn || '',
        dob: student.dob || '',
        birth_reg_no: student.birth_reg_no || '',
        gender: student.gender || 'Male',
        religion: student.religion || 'Islam',
        blood_group: student.blood_group || 'O+',
        guardian_phone: student.guardian_phone || '',
        present_address: student.present_address || '',
        permanent_address: student.permanent_address || '',
        photo_data: student.photo_data || '',
      });
    } else {
      setForm({
        session_id: activeSess ? String(activeSess.id) : '',
        class_id: firstCls ? String(firstCls.id) : '',
        section_id: '',
        group_name: 'General',
        roll_number: '',
        status: 'Active',
        full_name: '',
        full_name_bn: '',
        father_name: '',
        father_name_bn: '',
        mother_name: '',
        mother_name_bn: '',
        dob: '',
        birth_reg_no: '',
        gender: 'Male',
        religion: 'Islam',
        blood_group: 'O+',
        guardian_phone: '',
        present_address: '',
        permanent_address: '',
        photo_data: '',
      });
    }
  }, [open, student, structure]);

  const classSections = (structure?.sections || []).filter((sec) => String(sec.class_id) === String(form.class_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (student) {
        await apiRequest(`/api/students/${student.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onSaved?.('Student details updated successfully.');
      } else {
        const res = await apiRequest('/api/students', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onSaved?.(`Student registered! ID: ${res.student_uid}, Roll: ${res.roll_number}`);
      }
      onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={student ? `Edit Student — ${student.full_name} (${student.student_uid})` : 'Register New Student'}
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Session *</label>
          <select
            value={form.session_id || ''}
            onChange={(e) => setForm({ ...form, session_id: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
            required
          >
            {(structure?.sessions || []).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Class *</label>
          <select
            value={form.class_id || ''}
            onChange={(e) => setForm({ ...form, class_id: e.target.value, section_id: '' })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
            required
          >
            {(structure?.classes || []).map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Section</label>
          <select
            value={form.section_id || ''}
            onChange={(e) => setForm({ ...form, section_id: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          >
            <option value="">Auto Select</option>
            {classSections.map((sec) => (
              <option key={sec.id} value={sec.id}>{sec.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Roll Number</label>
            <input
              type="number"
              placeholder="Auto"
              value={form.roll_number ?? ''}
              onChange={(e) => setForm({ ...form, roll_number: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Group</label>
            <select
              value={form.group_name || 'General'}
              onChange={(e) => setForm({ ...form, group_name: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-xl"
            >
              <option>General</option>
              <option>Science</option>
              <option>Humanities</option>
              <option>Business Studies</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name (English) *</label>
          <input
            type="text"
            required
            value={form.full_name || ''}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">শিক্ষার্থীর নাম (বাংলায়)</label>
          <input
            type="text"
            value={form.full_name_bn || ''}
            onChange={(e) => setForm({ ...form, full_name_bn: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl font-bangla"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Father's Name *</label>
          <input
            type="text"
            required
            value={form.father_name || ''}
            onChange={(e) => setForm({ ...form, father_name: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Mother's Name *</label>
          <input
            type="text"
            required
            value={form.mother_name || ''}
            onChange={(e) => setForm({ ...form, mother_name: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth *</label>
          <input
            type="date"
            required
            value={form.dob || ''}
            onChange={(e) => setForm({ ...form, dob: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Birth Registration No</label>
          <input
            type="text"
            value={form.birth_reg_no || ''}
            onChange={(e) => setForm({ ...form, birth_reg_no: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Gender</label>
            <select
              value={form.gender || 'Male'}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-xl"
            >
              <option>Male</option>
              <option>Female</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Blood Group</label>
            <select
              value={form.blood_group || 'O+'}
              onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-xl"
            >
              <option value="">N/A</option>
              <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
              <option>O+</option><option>O-</option><option>AB+</option><option>AB-</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Guardian Phone *</label>
          <input
            type="text"
            required
            value={form.guardian_phone || ''}
            onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Present Address *</label>
          <input
            type="text"
            required
            value={form.present_address || ''}
            onChange={(e) => setForm({ ...form, present_address: e.target.value })}
            className="w-full p-2.5 border border-slate-300 rounded-xl"
          />
        </div>
        {student && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={form.status || 'Active'}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full p-2.5 border border-slate-300 rounded-xl"
            >
              <option value="Active">Active</option>
              <option value="Graduated">Graduated</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        )}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Photo (Optional)</label>
          <div className="flex items-center gap-3">
            {form.photo_data && (
              <img src={form.photo_data} alt="Preview" className="h-12 w-12 rounded-lg object-cover border" />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const b64 = await fileToBase64(file, 320);
                  setForm({ ...form, photo_data: b64 });
                }
              }}
              className="text-xs"
            />
          </div>
        </div>
        <div className="md:col-span-2 flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-300">
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-emerald-700 text-white font-semibold hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : student ? 'Update Student' : 'Save Student'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
