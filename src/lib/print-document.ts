export interface DocumentOutputOptions {
  compact?: boolean;
  targetWindow?: Window | null;
  printWindow?: Window | null;
}

/** Print only the document, never the surrounding administration screen. */
export async function printDocument(pages: string[], title: string, win: Window, paged = true) {
  if (win.closed) throw new Error("חלון ההדפסה נסגר");
  const escapedTitle = title.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  win.document.open();
  win.document.write(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${escapedTitle}</title>
    <style>@page{size:A4;margin:8mm}body{margin:0;font-family:Arial,sans-serif}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
    .document-page{width:100%;max-width:700px;margin:0 auto}.document-page+.document-page{break-before:page}
    img{max-width:100%}[data-section],tr{break-inside:avoid}${paged ? ".document-page{break-inside:avoid}" : ""}</style>
    </head><body>${pages.map((page) => `<section class="document-page">${page}</section>`).join("")}</body></html>`);
  win.document.close();
  await win.document.fonts.ready;
  await Promise.all(Array.from(win.document.images).map((img) => img.decode().catch(() => undefined)));
  if (win.closed) return;
  win.focus();
  win.print();
}