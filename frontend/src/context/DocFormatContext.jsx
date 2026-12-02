import React, { createContext, useContext } from 'react';

export const THEME_PRESETS = [
  { name: 'Emerald Green', hex: '#047857' },
  { name: 'Royal Blue', hex: '#1d4ed8' },
  { name: 'Deep Indigo', hex: '#4338ca' },
  { name: 'Maroon Red', hex: '#9f1239' },
  { name: 'Ocean Teal', hex: '#0f766e' },
  { name: 'Slate Dark', hex: '#1e293b' },
];

export const DocFormatContext = createContext(null);

export function useDocFormat(settings) {
  const ctx = useContext(DocFormatContext);
  const s = settings || {};
  return {
    color: ctx?.color || s.theme_color || '#047857',
    template: ctx?.template || s.doc_template || 'classic',
    orientation: ctx?.orientation || s.doc_orientation || 'portrait',
    showBangla: ctx?.showBangla !== undefined ? ctx.showBangla : (s.doc_show_bangla ?? 1) === 1,
    admitInstructions:
      s.admit_instructions ||
      'পরীক্ষা শুরুর ৩০ মিনিট পূর্বে আসন গ্রহণ করতে হবে। প্রবেশপত্র ব্যতীত পরীক্ষায় অংশগ্রহণ করা যাবে না। মোবাইল ফোন বা ইলেকট্রনিক ডিভাইস আনা সম্পূর্ণ নিষিদ্ধ।',
  };
}
