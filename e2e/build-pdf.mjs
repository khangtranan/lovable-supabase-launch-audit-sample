// Renders ../REPORT.md to ../REPORT.pdf with the same Chromium Playwright uses.
import { chromium } from '@playwright/test';
import { marked } from 'marked';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const md = fs.readFileSync(path.join(root, 'REPORT.md'), 'utf8');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{font:11pt/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:760px;margin:0 auto}
h1{font-size:20pt;margin:0 0 6px}h2{font-size:14pt;border-bottom:1px solid #ddd;padding-bottom:3px;margin-top:22px}
h3{font-size:11.5pt;margin:16px 0 4px}table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:8px 0}
th,td{border:1px solid #ccc;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f3f3f3}
code{background:#f3f3f3;padding:0 3px;border-radius:3px;font-size:9.5pt}pre{background:#f6f6f6;padding:8px;border-radius:4px;font-size:9pt;white-space:pre-wrap}
blockquote{border-left:3px solid #c33;margin:10px 0;padding:4px 10px;background:#fbf3f3}hr{border:0;border-top:1px solid #ddd}
a{color:#0b5cad;text-decoration:none}</style></head><body>${marked.parse(md)}</body></html>`;
const b = await chromium.launch();
const p = await b.newPage();
await p.setContent(html, { waitUntil: 'load' });
await p.pdf({ path: path.join(root, 'REPORT.pdf'), format: 'A4', margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' },
  displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888">Sample launch audit · ToolKit Pro · page <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
await b.close();
console.log('wrote REPORT.pdf');
