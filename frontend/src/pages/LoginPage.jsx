import React, { useState } from 'react';
import { GraduationCap, Lock, User, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage({ onBackPublic }) {
  const { login, schoolSettings } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="text-white p-6 text-center relative" style={{ backgroundColor: schoolSettings?.theme_color || '#065f46' }}>
          <button
            onClick={onBackPublic}
            className="absolute left-4 top-4 inline-flex items-center gap-1 text-xs bg-black/20 hover:bg-black/30 px-2.5 py-1.5 rounded-lg"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Portal
          </button>
          <div className="h-14 w-14 rounded-2xl bg-white/15 mx-auto flex items-center justify-center mb-3 overflow-hidden">
            {schoolSettings?.logo_data ? (
              <img src={schoolSettings.logo_data} alt="Logo" className="h-full w-full object-contain bg-white p-1" />
            ) : (
              <GraduationCap className="h-8 w-8 text-amber-300" />
            )}
          </div>
          <h1 className="text-xl font-extrabold">{schoolSettings?.school_name || 'School Management System'}</h1>
          <p className="text-sm text-emerald-100 font-bangla">{schoolSettings?.school_name_bn || 'অ্যাডমিন ও স্টাফ লগইন'}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Username</label>
            <div className="relative">
              <User className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:border-emerald-500 focus:outline-none"
                placeholder="Enter username"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:border-emerald-500 focus:outline-none"
                placeholder="Enter password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm transition disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In to School Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
