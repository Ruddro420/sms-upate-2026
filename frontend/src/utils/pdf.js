import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

function sanitizeFilename(name) {
  return (name || 'document')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function captureNodeToCanvas(node, orientation = 'portrait') {
  const CAPTURE_WIDTH = orientation === 'landscape' ? 1123 : 794;
  const HOST_ID = 'sms-pdf-capture-host';

  const host = document.createElement('div');
  host.id = HOST_ID;
  host.style.position = 'fixed';
  host.style.left = '0';
  host.style.top = '0';
  host.style.width = `${CAPTURE_WIDTH}px`;
  host.style.background = '#ffffff';
  host.style.padding = '20px';
  host.style.boxSizing = 'border-box';
  host.style.zIndex = '-9999';
  host.style.pointerEvents = 'none';

  const clone = node.cloneNode(true);
  clone.style.margin = '0';
  clone.style.width = '100%';
  clone.querySelectorAll('.no-print').forEach((el) => el.remove());

  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = await html2canvas(host, {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
      width: CAPTURE_WIDTH,
      windowWidth: CAPTURE_WIDTH,
      onclone: (clonedDoc) => {
        Array.from(clonedDoc.body.children).forEach((child) => {
          if (child.id !== HOST_ID) {
            child.style.display = 'none';
          }
        });
        const clonedHost = clonedDoc.getElementById(HOST_ID);
        if (clonedHost) {
          clonedHost.style.position = 'relative';
          clonedHost.style.left = '0';
          clonedHost.style.top = '0';
          clonedHost.style.zIndex = '1';
          clonedHost.querySelectorAll('.rounded-full').forEach((badge) => {
            if (badge.tagName === 'SPAN' || badge.classList.contains('inline-flex')) {
              badge.style.display = 'inline-block';
              badge.style.lineHeight = '1.2';
              badge.style.paddingTop = '4px';
              badge.style.paddingBottom = '8px';
              badge.style.verticalAlign = 'middle';
            }
          });
        }
      },
    });
    return canvas;
  } finally {
    document.body.removeChild(host);
  }
}

export async function downloadElementAsPdf(containerEl, filename = 'school-document', orientation = 'portrait') {
  if (!containerEl) return;

  const explicitPages = Array.from(containerEl.querySelectorAll('.pdf-page'));
  const targets =
    explicitPages.length > 0
      ? explicitPages
      : [containerEl.querySelector('.pdf-doc') || containerEl];

  const isLandscape = orientation === 'landscape';
  const pdf = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 5;
  const usableW = pageW - margin * 2;
  const usableH = pageH - margin * 2;

  for (let i = 0; i < targets.length; i++) {
    if (i > 0) pdf.addPage();
    const canvas = await captureNodeToCanvas(targets[i], orientation);
    const imgData = canvas.toDataURL('image/png');

    let renderW = usableW;
    let renderH = (canvas.height * renderW) / canvas.width;

    if (renderH > usableH) {
      const ratio = usableH / renderH;
      renderH = usableH;
      renderW = renderW * ratio;
    }

    const offsetX = (pageW - renderW) / 2;
    pdf.addImage(imgData, 'PNG', offsetX, margin, renderW, renderH, undefined, 'FAST');
  }

  pdf.save(`${sanitizeFilename(filename)}.pdf`);
}

export function printElementCleanly(containerEl, orientation = 'portrait') {
  if (!containerEl) return;

  const explicitPages = Array.from(containerEl.querySelectorAll('.pdf-page'));
  const targets =
    explicitPages.length > 0
      ? explicitPages
      : [containerEl.querySelector('.pdf-doc') || containerEl];

  const clonedHtml = targets
    .map((el, idx) => {
      const clone = el.cloneNode(true);
      clone.querySelectorAll('.no-print').forEach((n) => n.remove());
      const breakClass = idx < targets.length - 1 ? 'page-break' : '';
      return `<div class="${breakClass}">${clone.outerHTML}</div>`;
    })
    .join('');

  const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
    .map((el) => el.outerHTML)
    .join('\n');

  const pageOrient = orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait';

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Print Document</title>
  ${headStyles}
  <style>
    @page {
      size: ${pageOrient};
      margin: 0;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      width: 100% !important;
      height: auto !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-wrapper {
      padding: 6mm 8mm;
      box-sizing: border-box;
      width: 100%;
    }
    .pdf-doc {
      margin-bottom: 0 !important;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .a4-pay-slip {
      max-height: 280mm;
      overflow: hidden;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
  </style>
</head>
<body>
  <div class="print-wrapper">${clonedHtml}</div>
</body>
</html>`);
  doc.close();

  const triggerPrint = async () => {
    try {
      if (iframe.contentWindow.document.fonts) {
        await iframe.contentWindow.document.fonts.ready;
      }
    } catch {
      // ignore
    }
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  };

  if (iframe.contentWindow.document.readyState === 'complete') {
    triggerPrint();
  } else {
    iframe.onload = triggerPrint;
  }
}
