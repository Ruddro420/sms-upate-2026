import React from 'react';
import { useDocFormat } from '../context/DocFormatContext';

function getDocWrapperClass(template) {
  if (template === 'royal') return 'border-8 border-double rounded-xl';
  if (template === 'modern') return 'border-2 rounded-2xl shadow-sm overflow-hidden';
  return 'border-2 rounded-xl';
}

function amountToWords(num) {
  const n = Math.floor(Number(num) || 0);
  if (n === 0) return 'Zero Taka Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const convertHundreds = (v) => {
    let str = '';
    if (v >= 100) {
      str += ones[Math.floor(v / 100)] + ' Hundred ';
      v %= 100;
    }
    if (v >= 20) {
      str += tens[Math.floor(v / 10)] + (v % 10 ? ' ' + ones[v % 10] : '');
    } else if (v > 0) {
      str += ones[v];
    }
    return str.trim();
  };
  let rem = n;
  const parts = [];
  if (rem >= 100000) {
    parts.push(convertHundreds(Math.floor(rem / 100000)) + ' Lakh');
    rem %= 100000;
  }
  if (rem >= 1000) {
    parts.push(convertHundreds(Math.floor(rem / 1000)) + ' Thousand');
    rem %= 1000;
  }
  if (rem > 0) {
    parts.push(convertHundreds(rem));
  }
  return parts.join(' ') + ' Taka Only';
}

function PaySlipCopy({
  copyLabel,
  copyLabelBn,
  settings,
  slipTitle,
  slipTitleBn,
  receiptNo,
  dateStr,
  isPaid,
  paymentMethod,
  infoRows,
  feeRows,
  totalAmount,
  footerNote,
  collectedBy,
}) {
  const s = settings || {};
  const fmt = useDocFormat(settings);
  const c = fmt.color;
  const isModern = fmt.template === 'modern';
  const isRoyal = fmt.template === 'royal';

  return (
    <div
      className={`bg-white p-3.5 text-slate-900 text-[11px] leading-snug ${
        isRoyal ? 'border-4 border-double rounded-lg' : 'border-2 rounded-lg'
      }`}
      style={{ borderColor: c }}
    >
      {/* Compact Header */}
      <div
        className={`flex items-center justify-between pb-2 mb-2.5 gap-2 ${
          isModern ? 'rounded-md px-3 py-2 text-white' : 'border-b-2'
        }`}
        style={isModern ? { backgroundColor: c } : { borderColor: c }}
      >
        <div className="flex items-center gap-2.5">
          {s.logo_data ? (
            <img src={s.logo_data} alt="Logo" className="h-10 w-10 object-contain rounded bg-white p-0.5 shrink-0" />
          ) : (
            <div
              className="h-10 w-10 rounded-full text-white flex items-center justify-center font-bold text-base shrink-0"
              style={{ backgroundColor: isModern ? 'rgba(255,255,255,0.2)' : c }}
            >
              {(s.school_name || 'S')[0]}
            </div>
          )}
          <div>
            <h2
              className="text-sm font-extrabold uppercase tracking-tight leading-tight"
              style={{ color: isModern ? '#ffffff' : c }}
            >
              {s.school_name || 'School Management System'}
            </h2>
            {fmt.showBangla && (
              <p
                className="text-xs font-bold font-bangla leading-tight"
                style={{ color: isModern ? '#e2e8f0' : c }}
              >
                {s.school_name_bn || 'বিদ্যালয় ব্যবস্থাপনা সিস্টেম'}
              </p>
            )}
            <p className={`text-[10px] ${isModern ? 'text-white/90' : 'text-slate-600'}`}>
              {[s.address, s.eiin ? `EIIN: ${s.eiin}` : '', s.phone].filter(Boolean).join(' | ')}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span
            className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider leading-normal"
            style={isModern ? { backgroundColor: '#ffffff', color: c } : { backgroundColor: '#0f172a', color: '#ffffff' }}
          >
            {copyLabel}
          </span>
          {fmt.showBangla && (
            <div className={`text-[10px] font-bangla mt-0.5 ${isModern ? 'text-white/80' : 'text-slate-500'}`}>
              {copyLabelBn}
            </div>
          )}
        </div>
      </div>

      {/* Slip Bar */}
      <div
        className="flex items-center justify-between border rounded px-3 py-1.5 mb-2.5"
        style={{ backgroundColor: `${c}12`, borderColor: `${c}44` }}
      >
        <div>
          <span className="font-bold text-xs uppercase" style={{ color: c }}>{slipTitle}</span>
          {fmt.showBangla && <span className="font-bangla ml-1.5 text-[11px]" style={{ color: c }}>({slipTitleBn})</span>}
          <div className="text-[10px] text-slate-600">
            Receipt / Slip No: <strong className="text-xs" style={{ color: c }}>{receiptNo}</strong>
          </div>
        </div>
        <div className="text-right">
          <span
            className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[10px] font-bold leading-normal text-white"
            style={{ backgroundColor: isPaid ? c : '#d97706' }}
          >
            {isPaid ? (fmt.showBangla ? 'PAID / পরিশোধিত' : 'PAID') : (fmt.showBangla ? 'DUE / বকেয়া' : 'DUE')}
          </span>
          <div className="text-[10px] text-slate-600 mt-0.5">
            Date: <strong>{dateStr}</strong> • {paymentMethod}
          </div>
        </div>
      </div>

      {/* Student Info Grid */}
      <div className="grid grid-cols-3 gap-x-3 gap-y-1 bg-slate-50 border border-slate-200 rounded px-3 py-2 mb-2.5 text-[11px]">
        {infoRows.map((row, idx) => (
          <div key={idx} className={row.span2 ? 'col-span-2' : ''}>
            <span className="text-slate-500">{row.label}: </span>
            <strong className={row.highlight ? 'text-emerald-800' : 'text-slate-900'}>{row.value}</strong>
          </div>
        ))}
      </div>

      {/* Fee Table */}
      <table className="w-full border-collapse border border-slate-300 text-[11px] mb-2">
        <thead className="bg-slate-100 text-[10px] uppercase text-slate-700">
          <tr>
            <th className="py-1 px-2 text-left border border-slate-300 w-8">Sl</th>
            <th className="py-1 px-2 text-left border border-slate-300">Fee Description / ফির বিবরণ</th>
            <th className="py-1 px-2 text-left border border-slate-300">Details / Reference</th>
            <th className="py-1 px-2 text-right border border-slate-300 w-28">Amount (BDT)</th>
          </tr>
        </thead>
        <tbody>
          {feeRows.map((fr, idx) => (
            <tr key={idx}>
              <td className="py-1 px-2 border border-slate-300">{String(idx + 1).padStart(2, '0')}</td>
              <td className="py-1 px-2 border border-slate-300 font-semibold">{fr.title}</td>
              <td className="py-1 px-2 border border-slate-300 text-slate-600">{fr.detail}</td>
              <td className="py-1 px-2 border border-slate-300 text-right font-bold">
                ৳ {Number(fr.amount || 0).toLocaleString()}
              </td>
            </tr>
          ))}
          <tr className="bg-emerald-50 font-bold">
            <td colSpan="2" className="py-1 px-2 border border-slate-300 text-[10px] text-slate-700 font-normal">
              <strong>In Words:</strong> {amountToWords(totalAmount)}
            </td>
            <td className="py-1 px-2 border border-slate-300 text-right">Total / মোট:</td>
            <td className="py-1 px-2 border border-slate-300 text-right text-emerald-900 text-xs">
              ৳ {Number(totalAmount || 0).toLocaleString()}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Compact Signatures */}
      <div className="flex justify-between items-end pt-5 text-[10px]">
        <div className="text-center border-t border-slate-400 pt-1 w-36">
          Student / Guardian<br />শিক্ষার্থী / অভিভাবক
        </div>
        <div className="text-center text-slate-400 text-[9px] px-2">
          {footerNote}
          {collectedBy ? <div>Collected by: {collectedBy}</div> : null}
        </div>
        <div className="text-center border-t border-slate-400 pt-1 w-40">
          Accounts Officer & Seal<br />আদায়কারী ও অফিস সিল
        </div>
      </div>
    </div>
  );
}

function DualA4PaySlip({ settings, ...props }) {
  return (
    <div className="pdf-doc a4-pay-slip bg-white text-slate-900">
      <PaySlipCopy
        copyLabel="Student Copy"
        copyLabelBn="শিক্ষার্থী কপি"
        settings={settings}
        {...props}
      />

      <div className="my-3 flex items-center gap-2 text-[10px] text-slate-400 select-none">
        <span>✂</span>
        <div className="flex-1 border-b border-dashed border-slate-400" />
        <span className="uppercase tracking-widest font-semibold">Cut Here / এখান থেকে কাটুন</span>
        <div className="flex-1 border-b border-dashed border-slate-400" />
      </div>

      <PaySlipCopy
        copyLabel="Office Copy"
        copyLabelBn="অফিস কপি"
        settings={settings}
        {...props}
      />
    </div>
  );
}

function SchoolHeader({ settings, subtitle, subtitleBn }) {
  const s = settings || {};
  const fmt = useDocFormat(settings);
  const c = fmt.color;
  const isModern = fmt.template === 'modern';

  return (
    <div
      className={`pb-3 mb-4 text-center relative ${isModern ? 'rounded-xl p-4 text-white' : 'border-b-2'}`}
      style={isModern ? { backgroundColor: c } : { borderColor: c }}
    >
      <div className="flex items-center justify-center gap-4">
        {s.logo_data ? (
          <img src={s.logo_data} alt="Logo" className="h-16 w-16 object-contain rounded-lg bg-white p-1 shrink-0" />
        ) : (
          <div
            className="h-14 w-14 rounded-full text-white flex items-center justify-center font-bold text-xl shrink-0"
            style={{ backgroundColor: isModern ? 'rgba(255,255,255,0.2)' : c }}
          >
            {(s.school_name || 'S')[0]}
          </div>
        )}
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight uppercase"
            style={{ color: isModern ? '#ffffff' : c }}
          >
            {s.school_name || 'School Management System'}
          </h1>
          {fmt.showBangla && (
            <p className="text-lg font-bold font-bangla" style={{ color: isModern ? '#e2e8f0' : c }}>
              {s.school_name_bn || 'বিদ্যালয় ব্যবস্থাপনা সিস্টেম'}
            </p>
          )}
          <p className={`text-xs ${isModern ? 'text-white/90' : 'text-slate-600'}`}>
            {[s.address, s.eiin ? `EIIN: ${s.eiin}` : '', s.phone ? `Phone: ${s.phone}` : ''].filter(Boolean).join(' | ')}
          </p>
        </div>
      </div>
      {(subtitle || subtitleBn) && (
        <div className="mt-3 flex justify-center">
          <span
            className="inline-flex items-center justify-center rounded-full border px-6 py-1.5 text-sm font-bold uppercase tracking-wider leading-normal"
            style={
              isModern
                ? { backgroundColor: '#ffffff', color: c, borderColor: '#ffffff' }
                : { backgroundColor: `${c}12`, color: c, borderColor: c }
            }
          >
            {subtitle} {fmt.showBangla && subtitleBn ? ` / ${subtitleBn}` : ''}
          </span>
        </div>
      )}
    </div>
  );
}

// 1. VORTI FORM (ভর্তি ফর্ম)
export function VortiFormDoc({ admission, settings }) {
  const fmt = useDocFormat(settings);
  if (!admission) return null;
  const c = fmt.color;
  return (
    <div
      className={`pdf-doc bg-white p-6 text-slate-900 text-sm ${getDocWrapperClass(fmt.template)}`}
      style={{ borderColor: c }}
    >
      <SchoolHeader settings={settings} subtitle="Admission Form" subtitleBn="ভর্তি ফর্ম" />

      <div className="flex justify-between items-start gap-4 mb-4">
        <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 flex-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
          <div><span className="text-slate-500">Application No:</span> <strong className="text-emerald-800">{admission.application_no}</strong></div>
          <div><span className="text-slate-500">Session / শিক্ষাবর্ষ:</span> <strong>{admission.session_name}</strong></div>
          <div><span className="text-slate-500">Applying Class / শ্রেণি:</span> <strong>{admission.class_name}</strong></div>
          <div><span className="text-slate-500">Group / বিভাগ:</span> <strong>{admission.group_name || 'General'}</strong></div>
          <div><span className="text-slate-500">Status:</span> <strong>{admission.status}</strong></div>
          <div><span className="text-slate-500">Date:</span> <strong>{(admission.created_at || '').slice(0, 10)}</strong></div>
        </div>
        <div className="w-28 h-32 border-2 border-dashed border-slate-400 rounded-lg flex items-center justify-center overflow-hidden bg-slate-50 shrink-0">
          {admission.photo_data ? (
            <img src={admission.photo_data} alt="Student" className="w-full h-full object-cover" />
          ) : (
            <span className="text-[11px] text-slate-400 text-center px-2">Passport Photo<br />ছবি</span>
          )}
        </div>
      </div>

      <table className="w-full border-collapse border border-slate-300 text-sm mb-6">
        <tbody>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold w-1/3 border-r border-slate-300">Student's Name (English)</td>
            <td className="p-2.5 font-bold uppercase">{admission.full_name}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300 font-bangla">শিক্ষার্থীর নাম (বাংলায়)</td>
            <td className="p-2.5 font-bangla">{admission.full_name_bn || '—'}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Father's Name / পিতার নাম</td>
            <td className="p-2.5">{admission.father_name} {admission.father_name_bn ? `(${admission.father_name_bn})` : ''}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Mother's Name / মাতার নাম</td>
            <td className="p-2.5">{admission.mother_name} {admission.mother_name_bn ? `(${admission.mother_name_bn})` : ''}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Date of Birth / জন্ম তারিখ</td>
            <td className="p-2.5">{admission.dob}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Birth Reg. No / জন্ম নিবন্ধন নং</td>
            <td className="p-2.5">{admission.birth_reg_no || '—'}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Gender / Religion / Blood Group</td>
            <td className="p-2.5">{admission.gender} | {admission.religion} | Blood: {admission.blood_group || 'N/A'}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Guardian Phone / অভিভাবকের মোবাইল</td>
            <td className="p-2.5 font-semibold">{admission.guardian_phone}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Present Address / বর্তমান ঠিকানা</td>
            <td className="p-2.5">{admission.present_address}</td>
          </tr>
          <tr>
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">Previous School / পূর্ববর্তী বিদ্যালয়</td>
            <td className="p-2.5">{admission.previous_school || '—'}</td>
          </tr>
        </tbody>
      </table>

      <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 text-xs text-slate-700 mb-12 font-bangla">
        <strong>অঙ্গীকারনামা / Declaration:</strong> আমি অঙ্গীকার করছি যে, উপরে বর্ণিত সকল তথ্য সম্পূর্ণ সত্য এবং আমি ও আমার সন্তান বিদ্যালয়ের সকল নিয়ম-শৃঙ্খলা মেনে চলতে বাধ্য থাকিব।
      </div>

      <div className="flex justify-between items-end pt-6 text-xs">
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Guardian Signature<br />অভিভাবকের স্বাক্ষর
        </div>
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Admission Officer<br />ভর্তি কর্মকর্তা
        </div>
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Headmaster<br />প্রধান শিক্ষক
        </div>
      </div>
    </div>
  );
}

// 1B. BLANK / FRESH ADMISSION FORM (ফাঁকা ভর্তি ফর্ম)
export function BlankVortiFormDoc({ settings, activeSession }) {
  const fmt = useDocFormat(settings);
  const c = fmt.color;
  const line = <span className="inline-block w-full border-b border-dotted border-slate-500 h-4">&nbsp;</span>;
  return (
    <div
      className={`pdf-doc bg-white p-6 text-slate-900 text-sm ${getDocWrapperClass(fmt.template)}`}
      style={{ borderColor: c }}
    >
      <SchoolHeader settings={settings} subtitle="Admission Application Form" subtitleBn="ভর্তি আবেদন ফর্ম" />

      <div className="flex justify-between items-start gap-4 mb-4">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 flex-1 bg-slate-50 p-3.5 rounded-lg border border-slate-300 text-xs">
          <div><span className="text-slate-600 block">Form / Serial No (Office Use):</span><div className="border-b border-dotted border-slate-500 h-5" /></div>
          <div><span className="text-slate-600 block">Academic Session / শিক্ষাবর্ষ:</span><strong className="text-sm">{activeSession || '202______'}</strong></div>
          <div><span className="text-slate-600 block">Applying Class / শ্রেণি:</span><div className="border-b border-dotted border-slate-500 h-5" /></div>
          <div><span className="text-slate-600 block">Group / বিভাগ (If Class 9-10):</span><div className="text-[11px] pt-1">☐ General &nbsp; ☐ Science &nbsp; ☐ Humanities &nbsp; ☐ Business</div></div>
        </div>
        <div className="w-28 h-32 border-2 border-dashed border-slate-500 rounded-lg flex items-center justify-center bg-slate-50 shrink-0 text-center px-2">
          <span className="text-[11px] text-slate-500">Attach 1 Copy<br />Passport Size<br />Photo<br />(পাসপোর্ট ছবি)</span>
        </div>
      </div>

      <table className="w-full border-collapse border border-slate-300 text-xs mb-5">
        <tbody>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold w-1/3 border-r border-slate-300">1. Student's Name (English Block Letters)</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300 font-bangla">২. শিক্ষার্থীর নাম (বাংলায়)</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">3. Father's Name / পিতার নাম</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">4. Mother's Name / মাতার নাম</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">5. Date of Birth / জন্ম তারিখ</td>
            <td className="p-2.5">Day: ______ / Month: ______ / Year: ________</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">6. Birth Registration No / জন্ম নিবন্ধন নং</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">7. Gender / Religion / Blood Group</td>
            <td className="p-2.5">☐ Male &nbsp; ☐ Female &nbsp; | &nbsp; Religion: ____________ &nbsp; | &nbsp; Blood Group: ________</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">8. Guardian Mobile & NID No</td>
            <td className="p-2.5">Mobile: _______________________ &nbsp; | &nbsp; NID: _________________________</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">9. Present Address / বর্তমান ঠিকানা</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">10. Permanent Address / স্থায়ী ঠিকানা</td>
            <td className="p-2.5">{line}</td>
          </tr>
          <tr>
            <td className="p-2.5 bg-slate-50 font-semibold border-r border-slate-300">11. Previous School & Last Class</td>
            <td className="p-2.5">{line}</td>
          </tr>
        </tbody>
      </table>

      <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 text-xs text-slate-700 mb-10 font-bangla">
        <strong>অঙ্গীকারনামা / Declaration:</strong> আমি এই মর্মে অঙ্গীকার করছি যে, উপরে বর্ণিত সকল তথ্য সম্পূর্ণ সত্য এবং আমি ও আমার সন্তান বিদ্যালয়ের সকল নিয়ম-শৃঙ্খলা মেনে চলতে বাধ্য থাকিব। সংযুক্ত কাগজপত্র: (১) জন্ম নিবন্ধনের ফটোকপি (২) ২ কপি পাসপোর্ট সাইজ ছবি (৩) পূর্ববর্তী বিদ্যালয়ের ছাড়পত্র / প্রশংসাপত্র (প্রযোজ্য ক্ষেত্রে)।
      </div>

      <div className="flex justify-between items-end pt-6 text-xs">
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Guardian Signature & Date<br />অভিভাবকের স্বাক্ষর ও তারিখ
        </div>
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Admission Officer<br />ভর্তি কর্মকর্তা
        </div>
        <div className="text-center border-t border-slate-500 pt-1.5 w-44">
          Headmaster<br />প্রধান শিক্ষক
        </div>
      </div>
    </div>
  );
}

// 2. VORTI SLIP (ভর্তি স্লিপ / রসিদ) — Dual Copy 1 A4 Page
export function VortiSlipDoc({ admission, settings }) {
  if (!admission) return null;
  const infoRows = [
    { label: 'Student Name', value: admission.full_name, span2: true },
    { label: 'Status', value: admission.status, highlight: true },
    { label: 'Father', value: admission.father_name },
    { label: 'Class & Session', value: `${admission.class_name} (${admission.session_name})` },
    { label: 'Mobile', value: admission.guardian_phone },
  ];
  if (admission.enrolled_student_uid) {
    infoRows.push(
      { label: 'Student ID', value: admission.enrolled_student_uid, highlight: true },
      { label: 'Assigned Roll', value: admission.assigned_roll, highlight: true },
      { label: 'Section', value: admission.section_name || '—' }
    );
  }
  return (
    <DualA4PaySlip
      settings={settings}
      slipTitle="Admission Confirmation & Fee Slip"
      slipTitleBn="ভর্তি স্লিপ ও রসিদ"
      receiptNo={admission.application_no}
      dateStr={(admission.created_at || new Date().toISOString()).slice(0, 10)}
      isPaid={Boolean(admission.fee_paid)}
      paymentMethod={admission.payment_ref || 'Cash Counter'}
      infoRows={infoRows}
      feeRows={[
        {
          title: 'Admission & Form Processing Fee (ভর্তি ফি)',
          detail: `Class: ${admission.class_name} | Ref: ${admission.payment_ref || 'Counter'}`,
          amount: admission.admission_fee || 1500,
        },
      ]}
      totalAmount={admission.admission_fee || 1500}
      footerNote="Preserve this slip for ID card & book collection."
    />
  );
}

// 3. ADMIT CARD (প্রবেশপত্র)
export function AdmitCardDoc({ student, exam, routine, settings }) {
  const fmt = useDocFormat(settings);
  if (!student || !exam) return null;
  const c = fmt.color;
  return (
    <div
      className={`pdf-doc bg-white p-6 text-slate-900 text-sm mb-6 ${getDocWrapperClass(fmt.template)}`}
      style={{ borderColor: c }}
    >
      <SchoolHeader settings={settings} subtitle="Admit Card" subtitleBn="প্রবেশপত্র" />

      <div className="text-center mb-4">
        <h2 className="text-base font-bold text-slate-800">
          {exam.name} {fmt.showBangla && exam.name_bn ? `(${exam.name_bn})` : ''}
        </h2>
        <p className="text-xs text-slate-500">Academic Session: {exam.session_name}</p>
      </div>

      <div
        className="flex justify-between items-start gap-4 mb-5 border rounded-lg p-4"
        style={{ backgroundColor: `${c}0d`, borderColor: `${c}33` }}
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 flex-1">
          <div><span className="text-slate-500 text-xs block">Student ID Number</span><strong className="text-base" style={{ color: c }}>{student.student_uid}</strong></div>
          <div><span className="text-slate-500 text-xs block">Class Roll {fmt.showBangla ? '/ রোল নং' : ''}</span><strong className="text-base">{student.roll_number}</strong></div>
          <div><span className="text-slate-500 text-xs block">Student Name</span><strong className="uppercase">{student.full_name}</strong></div>
          <div><span className="text-slate-500 text-xs block">Class & Section</span><strong>{student.class_name} {student.section_name ? `(${student.section_name})` : ''}</strong></div>
          <div><span className="text-slate-500 text-xs block">Father's Name</span><span>{student.father_name}</span></div>
          <div><span className="text-slate-500 text-xs block">Mother's Name</span><span>{student.mother_name}</span></div>
        </div>
        <div className="w-24 h-28 border border-slate-400 rounded bg-white flex items-center justify-center overflow-hidden shrink-0">
          {student.photo_data ? (
            <img src={student.photo_data} alt={student.full_name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-[10px] text-slate-400 text-center">Student Photo</span>
          )}
        </div>
      </div>

      {routine && routine.length > 0 && (
        <div className="mb-5">
          <p className="text-xs font-bold uppercase text-slate-600 mb-1.5">
            Exam Schedule {fmt.showBangla ? '/ পরীক্ষার সময়সূচি' : ''}
          </p>
          <table className="w-full border-collapse border border-slate-300 text-xs">
            <thead style={{ backgroundColor: fmt.template === 'modern' ? c : '#f1f5f9', color: fmt.template === 'modern' ? '#ffffff' : '#0f172a' }}>
              <tr>
                <th className="border border-slate-300 p-1.5 text-left">Code</th>
                <th className="border border-slate-300 p-1.5 text-left">Subject</th>
                <th className="border border-slate-300 p-1.5 text-center">Date</th>
                <th className="border border-slate-300 p-1.5 text-center">Time</th>
                <th className="border border-slate-300 p-1.5 text-center">Room</th>
              </tr>
            </thead>
            <tbody>
              {routine.map((r, i) => (
                <tr key={i}>
                  <td className="border border-slate-300 p-1.5">{r.code}</td>
                  <td className="border border-slate-300 p-1.5 font-medium">
                    {r.subject_name} {fmt.showBangla && r.subject_name_bn ? `(${r.subject_name_bn})` : ''}
                  </td>
                  <td className="border border-slate-300 p-1.5 text-center">{r.exam_date || 'TBA'}</td>
                  <td className="border border-slate-300 p-1.5 text-center">{r.start_time} - {r.end_time}</td>
                  <td className="border border-slate-300 p-1.5 text-center">{r.room_no}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-[11px] text-slate-600 mb-10 font-bangla">
        <strong>{fmt.showBangla ? 'নির্দেশাবলি / Instructions:' : 'Instructions:'}</strong> {fmt.admitInstructions}
      </div>

      <div className="flex justify-between items-end pt-4 text-xs">
        <div className="text-center border-t border-slate-500 pt-1 w-40">Class Teacher</div>
        <div className="text-center border-t border-slate-500 pt-1 w-40">Exam Controller</div>
        <div className="text-center border-t border-slate-500 pt-1 w-40">Headmaster {fmt.showBangla ? '/ প্রধান শিক্ষক' : ''}</div>
      </div>
    </div>
  );
}

// 4. MARKSHEET / ACADEMIC TRANSCRIPT (একাডেমিক ট্রান্সক্রিপ্ট)
export function MarksheetDoc({ student, exam, marks, summary, settings }) {
  const fmt = useDocFormat(settings);
  if (!student || !exam) return null;
  const c = fmt.color;
  return (
    <div
      className={`pdf-doc bg-white p-6 text-slate-900 text-sm ${
        fmt.template === 'classic' ? 'border-4 border-double rounded-xl' : getDocWrapperClass(fmt.template)
      }`}
      style={{ borderColor: c }}
    >
      <SchoolHeader settings={settings} subtitle="Academic Transcript / Marksheet" subtitleBn="একাডেমিক ট্রান্সক্রিপ্ট" />

      <div className="text-center mb-4">
        <h2 className="text-base font-bold text-slate-800">{exam.name}</h2>
        <p className="text-xs text-slate-500">Session: {exam.session_name}</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 mb-5 text-xs">
        <div><span className="text-slate-500">Student Name:</span> <strong className="block text-sm">{student.full_name}</strong></div>
        <div><span className="text-slate-500">Student ID:</span> <strong className="block text-sm" style={{ color: c }}>{student.student_uid}</strong></div>
        <div><span className="text-slate-500">Roll Number:</span> <strong className="block text-sm">{student.roll_number}</strong></div>
        <div><span className="text-slate-500">Father's Name:</span> <strong className="block">{student.father_name}</strong></div>
        <div><span className="text-slate-500">Mother's Name:</span> <strong className="block">{student.mother_name}</strong></div>
        <div><span className="text-slate-500">Class / Section:</span> <strong className="block">{student.class_name} {student.section_name ? `(${student.section_name})` : ''}</strong></div>
      </div>

      <table className="w-full border-collapse border border-slate-400 text-xs mb-5">
        <thead className="text-white" style={{ backgroundColor: c }}>
          <tr>
            <th className="border border-slate-400 p-2 text-left">Code</th>
            <th className="border border-slate-400 p-2 text-left">Subject Name</th>
            <th className="border border-slate-400 p-2 text-center">Full Marks</th>
            <th className="border border-slate-400 p-2 text-center">CQ / Written</th>
            <th className="border border-slate-400 p-2 text-center">MCQ</th>
            <th className="border border-slate-400 p-2 text-center">Practical</th>
            <th className="border border-slate-400 p-2 text-center">Total</th>
            <th className="border border-slate-400 p-2 text-center">Letter Grade</th>
            <th className="border border-slate-400 p-2 text-center">GP</th>
          </tr>
        </thead>
        <tbody>
          {marks.map((m) => (
            <tr key={m.id} className={m.grade === 'F' ? 'bg-red-50' : ''}>
              <td className="border border-slate-300 p-2">{m.subject_code}</td>
              <td className="border border-slate-300 p-2 font-medium">{m.subject_name} {fmt.showBangla && m.subject_name_bn ? `(${m.subject_name_bn})` : ''}</td>
              <td className="border border-slate-300 p-2 text-center">{m.full_marks}</td>
              <td className="border border-slate-300 p-2 text-center">{m.is_absent ? 'ABS' : m.cq_marks}</td>
              <td className="border border-slate-300 p-2 text-center">{m.is_absent ? '-' : m.mcq_marks}</td>
              <td className="border border-slate-300 p-2 text-center">{m.is_absent ? '-' : m.practical_marks}</td>
              <td className="border border-slate-300 p-2 text-center font-bold">{m.is_absent ? 'Absent' : m.total_marks}</td>
              <td className={`border border-slate-300 p-2 text-center font-bold ${m.grade === 'F' ? 'text-red-600' : ''}`} style={m.grade !== 'F' ? { color: c } : undefined}>
                {m.grade}
              </td>
              <td className="border border-slate-300 p-2 text-center font-semibold">{Number(m.gpa).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="grid grid-cols-4 gap-3 mb-8 text-center">
        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50">
          <div className="text-xs text-slate-500">Total Marks</div>
          <div className="text-lg font-extrabold">{summary.totalObtained} / {summary.totalFull}</div>
        </div>
        <div className="border rounded-lg p-3" style={{ backgroundColor: `${c}15`, borderColor: `${c}44` }}>
          <div className="text-xs" style={{ color: c }}>GPA (Scale 5.00)</div>
          <div className="text-lg font-extrabold" style={{ color: c }}>{Number(summary.gpa).toFixed(2)}</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3 bg-slate-50">
          <div className="text-xs text-slate-500">Final Grade</div>
          <div className="text-lg font-extrabold">{summary.grade}</div>
        </div>
        <div
          className="border rounded-lg p-3 text-white"
          style={{ backgroundColor: summary.passed ? c : '#dc2626', borderColor: summary.passed ? c : '#b91c1c' }}
        >
          <div className="text-xs opacity-90">Result Status</div>
          <div className="text-lg font-extrabold">{summary.passed ? 'PASSED' : 'FAILED'}</div>
        </div>
      </div>

      <div className="flex justify-between items-end pt-8 text-xs">
        <div className="text-center border-t border-slate-500 pt-1 w-40">Guardian Signature</div>
        <div className="text-center border-t border-slate-500 pt-1 w-40">Class Teacher</div>
        <div className="text-center border-t border-slate-500 pt-1 w-40">Headmaster {fmt.showBangla ? '/ প্রধান শিক্ষক' : ''}</div>
      </div>
    </div>
  );
}

// 5. PROSONGSA POTTRO / TESTIMONIAL (প্রশংসাপত্র)
export function ProsongsaPottroDoc({ testimonial, settings, lang = 'bn' }) {
  const fmt = useDocFormat(settings);
  if (!testimonial) return null;
  const s = settings || {};
  const c = fmt.color;
  return (
    <div
      className={`pdf-doc bg-amber-50/30 p-8 text-slate-900 relative ${
        fmt.template === 'classic' ? 'border-8 border-double rounded-xl' : getDocWrapperClass(fmt.template)
      }`}
      style={{ borderColor: c }}
    >
      <SchoolHeader
        settings={settings}
        subtitle="TESTIMONIAL"
        subtitleBn="প্রশংসাপত্র"
      />

      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-6">
        <span>Serial No {fmt.showBangla ? '/ ক্রমিক নং' : ''}: <strong className="text-slate-900">{testimonial.serial_no}</strong></span>
        <span>Student ID: <strong style={{ color: c }}>{testimonial.student_uid}</strong></span>
        <span>Issue Date {fmt.showBangla ? '/ তারিখ' : ''}: <strong className="text-slate-900">{testimonial.issue_date}</strong></span>
      </div>

      {lang === 'bn' ? (
        <div className="font-bangla text-base leading-8 text-justify px-2 mb-12">
          <p>
            এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>{testimonial.full_name_bn || testimonial.full_name}</strong>,
            পিতা: <strong>{testimonial.father_name_bn || testimonial.father_name}</strong>,
            মাতা: <strong>{testimonial.mother_name_bn || testimonial.mother_name}</strong>,
            ঠিকানা: <strong>{testimonial.present_address}</strong>, অত্র বিদ্যালয়ের একজন নিয়মিত শিক্ষার্থী ছিল/আছে।
            বিদ্যালয়ের ভর্তি রেজিস্টার অনুযায়ী তাহার জন্ম তারিখ <strong>{testimonial.dob}</strong>।
          </p>
          <p className="mt-4">
            সে অত্র বিদ্যালয় হতে <strong>{testimonial.passing_year}</strong> সালের <strong>{testimonial.exam_name}</strong> পরীক্ষায়
            ({testimonial.class_name_bn || testimonial.class_name}, রোল নং: <strong>{testimonial.roll_number}</strong>) অংশগ্রহণ করে
            {testimonial.gpa_obtained ? <> জিপিএ <strong>{testimonial.gpa_obtained}</strong> অর্জন করে </> : ' '}
            কৃতিত্বের সাথে উত্তীর্ণ হয়েছে।
          </p>
          <p className="mt-4">
            আমার জানামতে {testimonial.character_note_bn}। আমি তাহার জীবনের সর্বাঙ্গীণ উন্নতি ও উজ্জ্বল ভবিষ্যৎ কামনা করি।
          </p>
        </div>
      ) : (
        <div className="text-base leading-8 text-justify px-2 mb-12">
          <p>
            This is to certify that <strong className="uppercase">{testimonial.full_name}</strong>,
            son/daughter of <strong>{testimonial.father_name}</strong> and <strong>{testimonial.mother_name}</strong>,
            residing at <strong>{testimonial.present_address}</strong>, has been a bonafide student of this institution
            bearing Student ID <strong>{testimonial.student_uid}</strong>. According to our school admission register,
            his/her date of birth is <strong>{testimonial.dob}</strong>.
          </p>
          <p className="mt-4">
            He/She appeared at the <strong>{testimonial.exam_name}</strong> in <strong>{testimonial.passing_year}</strong> from{' '}
            <strong>{testimonial.class_name}</strong> (Roll No: <strong>{testimonial.roll_number}</strong>) and passed successfully
            {testimonial.gpa_obtained ? <> securing GPA <strong>{testimonial.gpa_obtained}</strong></> : ''}.
          </p>
          <p className="mt-4">
            To the best of my knowledge, he/she {testimonial.character_note}. I wish him/her every success in life.
          </p>
        </div>
      )}

      <div className="flex justify-between items-end pt-10 text-xs">
        <div className="text-center border-t border-slate-600 pt-1.5 w-44">
          Prepared By / অফিস সহকারী
        </div>
        <div className="text-center text-slate-400 text-[11px]">
          [ Official School Seal ]
        </div>
        <div className="text-center border-t border-slate-600 pt-1.5 w-52">
          <strong>{s.headmaster_name || 'Headmaster'}</strong><br />
          Headmaster / প্রধান শিক্ষক<br />
          {s.school_name}
        </div>
      </div>
    </div>
  );
}

// 6. STUDENT ID CARD
export function StudentIdCardDoc({ student, settings }) {
  const fmt = useDocFormat(settings);
  if (!student) return null;
  const s = settings || {};
  const c = fmt.color;
  return (
    <div
      className="pdf-doc max-w-sm mx-auto bg-white border-2 rounded-2xl overflow-hidden shadow-lg text-slate-900"
      style={{ borderColor: c }}
    >
      <div className="text-white p-3 text-center" style={{ backgroundColor: c }}>
        {s.logo_data && (
          <img src={s.logo_data} alt="Logo" className="h-10 w-10 object-contain mx-auto mb-1 bg-white rounded-lg p-0.5" />
        )}
        <h3 className="font-bold text-sm uppercase">{s.school_name || 'School Management System'}</h3>
        <p className="text-[11px] opacity-90 font-bangla">{fmt.showBangla && s.school_name_bn ? `${s.school_name_bn} | ` : ''}{s.eiin ? `EIIN: ${s.eiin}` : ''}</p>
        <div className="mt-1 inline-flex items-center justify-center bg-amber-400 text-slate-950 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase leading-normal">
          Student Identity Card
        </div>
      </div>
      <div className="p-4 text-center">
        <div className="w-24 h-24 mx-auto rounded-xl border-2 overflow-hidden bg-slate-100 mb-3 flex items-center justify-center" style={{ borderColor: c }}>
          {student.photo_data ? (
            <img src={student.photo_data} alt={student.full_name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-bold" style={{ color: c }}>{student.full_name[0]}</span>
          )}
        </div>
        <h4 className="font-extrabold text-base uppercase text-slate-900">{student.full_name}</h4>
        {fmt.showBangla && student.full_name_bn && <p className="text-xs text-slate-600 font-bangla">{student.full_name_bn}</p>}
        <div
          className="mt-1 inline-flex items-center justify-center border px-3 py-1 rounded-full text-xs font-bold leading-normal"
          style={{ backgroundColor: `${c}15`, borderColor: `${c}55`, color: c }}
        >
          ID: {student.student_uid}
        </div>

        <div className="mt-4 text-left text-xs space-y-1.5 border-t border-slate-200 pt-3">
          <div className="flex justify-between"><span className="text-slate-500">Class:</span><strong>{student.class_name} ({student.section_name || 'A'})</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Roll No:</span><strong>{student.roll_number}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Session:</span><strong>{student.session_name}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Blood Group:</span><strong className="text-red-600">{student.blood_group || 'N/A'}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Emergency Phone:</span><strong>{student.guardian_phone}</strong></div>
        </div>
      </div>
      <div className="bg-slate-100 px-4 py-2 flex justify-between items-center text-[10px] text-slate-600 border-t border-slate-200">
        <span>{s.phone}</span>
        <span className="font-semibold">Principal Signature</span>
      </div>
    </div>
  );
}

// 7. FEE PAYMENT RECEIPT SLIP (বেতন / পরীক্ষার ফি রসিদ) — Dual Copy 1 A4 Page
export function FeeReceiptDoc({ payment, settings }) {
  if (!payment) return null;
  const infoRows = [
    { label: 'Student ID', value: payment.student_uid, highlight: true },
    { label: 'Name', value: payment.full_name },
    { label: 'Roll No', value: payment.roll_number },
    { label: 'Class', value: `${payment.class_name}${payment.section_name ? ` (${payment.section_name})` : ''}` },
    { label: 'Session', value: payment.session_name },
    { label: 'Father', value: payment.father_name || '—' },
  ];
  return (
    <DualA4PaySlip
      settings={settings}
      slipTitle="Fee Payment Receipt"
      slipTitleBn="বেতন ও ফি আদায় রসিদ"
      receiptNo={payment.receipt_no}
      dateStr={payment.payment_date || (payment.created_at || new Date().toISOString()).slice(0, 10)}
      isPaid={true}
      paymentMethod={payment.payment_method || 'Cash'}
      infoRows={infoRows}
      feeRows={[
        {
          title: payment.fee_type,
          detail: `${payment.month_label || 'Regular'}${payment.remarks ? ` — ${payment.remarks}` : ''}`,
          amount: payment.paid_amount,
        },
      ]}
      totalAmount={payment.paid_amount}
      footerNote="Computer Generated Official Fee Receipt"
      collectedBy={payment.collected_by_name}
    />
  );
}
