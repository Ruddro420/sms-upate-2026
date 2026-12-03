import React, { useEffect, useState } from 'react';
import { Database, Download, Save, Bell, Plus, Trash2, Palette, FileText, X } from 'lucide-react';
import { apiRequest, apiUrl, fileToBase64, getStoredToken } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { hasPermission } from '../utils/permissions';
import { THEME_PRESETS } from '../context/DocFormatContext';

export function SettingsNoticesPage() {
  const { user, refreshSettings } = useAuth();
  const canSettings = hasPermission(user, 'settings:manage');
  const canNotices = hasPermission(user, 'notices:manage');

  const [settings, setSettings] = useState(null);
  const [dbInfo, setDbInfo] = useState(null);
  const [notices, setNotices] = useState([]);
  const [noticeForm, setNoticeForm] = useState({ title: '', title_bn: '', content: '', category: 'General', is_public: 1 });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [sData, nData] = await Promise.all([apiRequest('/api/certificates/settings'), apiRequest('/api/certificates/notices')]);
    setSettings(sData.settings);
    setDbInfo(sData.dbInfo);
    setNotices(nData.notices || []);
  };

  useEffect(() => {
    load();
  }, []);

  const saveSettings = async (e) => {
    e.preventDefault();
    await apiRequest('/api/certificates/settings', { method: 'PUT', body: JSON.stringify(settings) });
    await refreshSettings();
    setMsg('School profile, logo, theme color & PDF format settings saved!');
  };

  const downloadBackup = async (type) => {
    const token = getStoredToken();
    const res = await fetch(apiUrl(`/api/certificates/backup/${type}`), {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = type === 'sqlite' ? `school-backup-${new Date().toISOString().slice(0, 10)}.db` : `school-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const publishNotice = async (e) => {
    e.preventDefault();
    await apiRequest('/api/certificates/notices', { method: 'POST', body: JSON.stringify(noticeForm) });
    setNoticeForm({ title: '', title_bn: '', content: '', category: 'General', is_public: 1 });
    load();
  };

  const themeColor = settings?.theme_color || '#047857';

  return (
    <div className="space-y-6">
      {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold">{msg}</div>}

      {/* Free Unlimited Database Info & Backup */}
      {canSettings && dbInfo && (
        <div
          className="text-white rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4"
          style={{ background: `linear-gradient(135deg, #0f172a, ${themeColor})` }}
        >
          <div>
            <div className="flex items-center gap-2 text-emerald-200 text-xs font-bold uppercase mb-1">
              <Database className="h-4 w-4" /> Free Unlimited Database Engine
            </div>
            <h3 className="text-lg font-extrabold">{dbInfo.engine}</h3>
            <p className="text-xs text-slate-200 mt-1">
              Zero monthly fee, zero row limit, zero cloud quota. Database size: {(dbInfo.dbSizeBytes / 1024).toFixed(1)} KB
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => downloadBackup('sqlite')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold"
            >
              <Download className="h-4 w-4" /> Download SQLite (.db) Backup
            </button>
            <button
              onClick={() => downloadBackup('json')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold"
            >
              <Download className="h-4 w-4" /> Export JSON Backup
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* School Settings */}
        {canSettings && settings && (
          <form onSubmit={saveSettings} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-sm">
            <h3 className="font-bold text-slate-800">School Profile, Logo & Theme Settings (স্কুলের তথ্য ও কালার)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">School Name (English)</label>
                <input type="text" value={settings.school_name} onChange={(e) => setSettings({ ...settings, school_name: e.target.value })} className="w-full p-2 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">বিদ্যালয়ের নাম (বাংলায়)</label>
                <input type="text" value={settings.school_name_bn} onChange={(e) => setSettings({ ...settings, school_name_bn: e.target.value })} className="w-full p-2 border rounded-xl font-bangla" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">EIIN Number</label>
                <input type="text" value={settings.eiin} onChange={(e) => setSettings({ ...settings, eiin: e.target.value })} className="w-full p-2 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input type="text" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full p-2 border rounded-xl" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
                <input type="text" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full p-2 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Headmaster Name</label>
                <input type="text" value={settings.headmaster_name} onChange={(e) => setSettings({ ...settings, headmaster_name: e.target.value })} className="w-full p-2 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">School Logo (লোগো আপলোড)</label>
                <div className="flex items-center gap-3">
                  {settings.logo_data ? (
                    <div className="relative h-12 w-12 rounded-xl border border-slate-300 bg-white p-1 shrink-0">
                      <img src={settings.logo_data} alt="School Logo" className="h-full w-full object-contain" />
                      <button
                        type="button"
                        title="Remove Logo"
                        onClick={() => setSettings({ ...settings, logo_data: '' })}
                        className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="h-12 w-12 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400 shrink-0">
                      No Logo
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const b64 = await fileToBase64(f, 240);
                        setSettings({ ...settings, logo_data: b64 });
                      }
                    }}
                    className="text-xs w-full"
                  />
                </div>
              </div>
            </div>

            {/* Theme Color */}
            <div className="border-t border-slate-200 pt-3">
              <label className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <Palette className="h-4 w-4" style={{ color: themeColor }} />
                Platform & PDF Theme Color (থিম ও ডকুমেন্ট কালার)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => setSettings({ ...settings, theme_color: p.hex })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
                      themeColor === p.hex ? 'border-slate-900 bg-slate-100' : 'border-slate-200'
                    }`}
                  >
                    <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: p.hex }} />
                    {p.name}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">
                  Custom:
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => setSettings({ ...settings, theme_color: e.target.value })}
                    className="h-5 w-7 p-0 border-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Default PDF Document Formats */}
            <div className="border-t border-slate-200 pt-3 space-y-3">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileText className="h-4 w-4" style={{ color: themeColor }} />
                Default PDF Format (Admit Card, Marksheet, Forms, Slips)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="block text-slate-500 mb-1">Template Style</span>
                  <select
                    value={settings.doc_template || 'classic'}
                    onChange={(e) => setSettings({ ...settings, doc_template: e.target.value })}
                    className="w-full p-2 border rounded-xl"
                  >
                    <option value="classic">Classic Bordered</option>
                    <option value="modern">Modern Banner</option>
                    <option value="royal">Royal Double-Border</option>
                  </select>
                </div>
                <div>
                  <span className="block text-slate-500 mb-1">Default Orientation</span>
                  <select
                    value={settings.doc_orientation || 'portrait'}
                    onChange={(e) => setSettings({ ...settings, doc_orientation: e.target.value })}
                    className="w-full p-2 border rounded-xl"
                  >
                    <option value="portrait">A4 Portrait</option>
                    <option value="landscape">A4 Landscape</option>
                  </select>
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={(settings.doc_show_bangla ?? 1) === 1}
                      onChange={(e) => setSettings({ ...settings, doc_show_bangla: e.target.checked ? 1 : 0 })}
                    />
                    Show Bangla + EN
                  </label>
                </div>
              </div>
              <div>
                <span className="block text-xs text-slate-500 mb-1">Admit Card Instructions (প্রবেশপত্রের নির্দেশাবলি)</span>
                <textarea
                  rows="2"
                  value={settings.admit_instructions || ''}
                  onChange={(e) => setSettings({ ...settings, admit_instructions: e.target.value })}
                  className="w-full p-2 border rounded-xl text-xs font-bangla"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-bold hover:opacity-90"
              style={{ backgroundColor: themeColor }}
            >
              <Save className="h-4 w-4" /> Save All Settings
            </button>
          </form>
        )}

        {/* Notice Board */}
        {canNotices && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Bell className="h-5 w-5" style={{ color: themeColor }} /> Notice Board Management (নোটিশ)
            </h3>
            <form onSubmit={publishNotice} className="space-y-2.5 text-sm">
              <input type="text" required placeholder="Notice Title (English)" value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })} className="w-full p-2 border rounded-xl" />
              <input type="text" placeholder="নোটিশ শিরোনাম (বাংলা)" value={noticeForm.title_bn} onChange={(e) => setNoticeForm({ ...noticeForm, title_bn: e.target.value })} className="w-full p-2 border rounded-xl font-bangla" />
              <textarea required rows="2" placeholder="Notice content..." value={noticeForm.content} onChange={(e) => setNoticeForm({ ...noticeForm, content: e.target.value })} className="w-full p-2 border rounded-xl" />
              <div className="flex justify-between items-center">
                <select value={noticeForm.category} onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })} className="p-2 border rounded-xl text-xs">
                  <option>General</option>
                  <option>Admission</option>
                  <option>Exam</option>
                  <option>Result</option>
                  <option>Holiday</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold hover:opacity-90"
                  style={{ backgroundColor: themeColor }}
                >
                  <Plus className="h-4 w-4" /> Publish Notice
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {notices.map((n) => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-50 border flex justify-between items-start gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{n.title}</div>
                    <div className="text-slate-500">{n.published_date} • {n.category}</div>
                  </div>
                  <button
                    onClick={async () => {
                      await apiRequest(`/api/certificates/notices/${n.id}`, { method: 'DELETE' });
                      load();
                    }}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
