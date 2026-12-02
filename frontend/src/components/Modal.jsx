import React, { useEffect, useRef, useState } from 'react';
import { X, Printer, Download, Palette } from 'lucide-react';
import { downloadElementAsPdf, printElementCleanly } from '../utils/pdf';
import { useAuth } from '../context/AuthContext';
import { DocFormatContext, THEME_PRESETS } from '../context/DocFormatContext';

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-4xl', onPrint, pdfFileName }) {
  const { schoolSettings } = useAuth() || {};
  const docRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const [format, setFormat] = useState({
    template: 'classic',
    color: '#047857',
    orientation: 'portrait',
    showBangla: true,
  });

  useEffect(() => {
    if (open && schoolSettings) {
      setFormat({
        template: schoolSettings.doc_template || 'classic',
        color: schoolSettings.theme_color || '#047857',
        orientation: schoolSettings.doc_orientation || 'portrait',
        showBangla: (schoolSettings.doc_show_bangla ?? 1) === 1,
      });
    }
  }, [open, schoolSettings]);

  if (!open) return null;

  const handleDownloadPdf = async () => {
    if (!docRef.current || downloading) return;
    setDownloading(true);
    try {
      await downloadElementAsPdf(docRef.current, pdfFileName || title || 'document', format.orientation);
    } catch (err) {
      alert('PDF generation failed: ' + (err.message || err));
    } finally {
      setDownloading(false);
    }
  };

  const handleCleanPrint = () => {
    if (!docRef.current) return;
    printElementCleanly(docRef.current, format.orientation);
  };

  const effectiveMaxWidth = onPrint && format.orientation === 'landscape' ? 'max-w-6xl' : maxWidth;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm modal-backdrop-root">
      <div className={`relative w-full ${effectiveMaxWidth} max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl print-sheet`}>
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-6 py-3.5 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-800">{title}</h3>
            <div className="flex items-center gap-2">
              {onPrint && (
                <>
                  <button
                    onClick={handleDownloadPdf}
                    disabled={downloading}
                    className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                    style={{ backgroundColor: format.color }}
                  >
                    <Download className="h-4 w-4" />
                    {downloading ? 'Generating PDF...' : 'Download PDF'}
                  </button>
                  <button
                    onClick={handleCleanPrint}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Printer className="h-4 w-4" />
                    Print (1-Page Vector)
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {onPrint && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                <Palette className="h-3.5 w-3.5" /> Format:
              </span>
              <select
                value={format.template}
                onChange={(e) => setFormat((f) => ({ ...f, template: e.target.value }))}
                className="px-2 py-1 border border-slate-300 rounded-lg font-semibold text-slate-700"
              >
                <option value="classic">Classic Style</option>
                <option value="modern">Modern Banner Style</option>
                <option value="royal">Royal Double-Border</option>
              </select>

              <select
                value={format.orientation}
                onChange={(e) => setFormat((f) => ({ ...f, orientation: e.target.value }))}
                className="px-2 py-1 border border-slate-300 rounded-lg font-semibold text-slate-700"
              >
                <option value="portrait">A4 Portrait</option>
                <option value="landscape">A4 Landscape</option>
              </select>

              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={format.showBangla}
                  onChange={(e) => setFormat((f) => ({ ...f, showBangla: e.target.checked }))}
                  className="accent-emerald-700"
                />
                Bangla + EN
              </label>

              <div className="flex items-center gap-1.5 ml-auto">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    title={p.name}
                    onClick={() => setFormat((f) => ({ ...f, color: p.hex }))}
                    className={`h-5 w-5 rounded-full border-2 ${format.color === p.hex ? 'border-slate-900 scale-110' : 'border-white shadow'}`}
                    style={{ backgroundColor: p.hex }}
                  />
                ))}
                <input
                  type="color"
                  title="Custom Color"
                  value={format.color}
                  onChange={(e) => setFormat((f) => ({ ...f, color: e.target.value }))}
                  className="h-6 w-7 p-0 border border-slate-300 rounded cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        <DocFormatContext.Provider value={format}>
          <div ref={docRef} className="p-6 print-document-area">
            {children}
          </div>
        </DocFormatContext.Provider>
      </div>
    </div>
  );
}
