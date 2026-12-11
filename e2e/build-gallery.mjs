// Builds 3 Fiverr gallery images (1280x769, rendered at 2x) from the real before/after results.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../gig/gallery');

const status = (tag) => {
  const r = JSON.parse(fs.readFileSync(path.join(here, `results-${tag}.json`), 'utf8'));
  const m = {};
  const walk = (s) => { (s.specs || []).forEach((sp) => sp.tests.forEach((t) => {
    const id = sp.title.split(' ')[0];
    const known = t.annotations.some((a) => a.type === 'fail');
    m[id] = known ? 'known' : t.status === 'expected' ? 'pass' : 'fail';
  })); (s.suites || []).forEach(walk); };
  r.suites.forEach(walk);
  return m;
};
const before = status('before'), after = status('after');
const nFail = (m) => Object.values(m).filter((v) => v === 'fail').length;
const labels = {
  T01: 'Visitor redirected to login', T02: 'Register → dashboard', T03: 'Empty sign-up field → error',
  T04: 'Wrong password → error', T05: 'Sign out protects pages', T06: 'Add tool shows without reload',
  T07: 'Added tool is saved', T08: 'Search by name and tag', T09: 'Category filter',
  T10: 'Pin moves tool to Pinned', T11: 'Edit updates the card', T12: 'Delete removes the card',
  T13: 'User B can’t read/edit A’s data', T14: 'User B can’t forge A’s rows', T15: 'Delete Account is all-or-nothing',
  T16: 'Password change asks current pw', T17: 'Delete-account function is safe',
};

const css = `*{box-sizing:border-box;margin:0;padding:0}
body{width:1280px;height:769px;overflow:hidden;font-family:-apple-system,"SF Pro Display","Segoe UI",Inter,Helvetica,Arial,sans-serif;
background:radial-gradient(1200px 600px at 85% -10%,#1f3b73 0%,transparent 60%),#0b1220;color:#e8edf7}
.wrap{padding:56px 64px;height:100%;display:flex;flex-direction:column}
.kicker{font-size:18px;letter-spacing:.14em;text-transform:uppercase;color:#7fb2ff;font-weight:600}
h1{font-size:60px;line-height:1.05;font-weight:800;letter-spacing:-.02em;margin-top:14px}
h2{font-size:40px;line-height:1.1;font-weight:800;letter-spacing:-.01em;margin-top:10px}
.muted{color:#9fb0cc}
.pill{display:inline-flex;align-items:center;gap:10px;padding:10px 18px;border-radius:999px;font-weight:700;font-size:22px}
.red{background:#3a1520;color:#ff8a9b;border:1px solid #6b2333}.green{background:#0f2e22;color:#6ee7a8;border:1px solid #1d5a40}
.grey{background:#1b2436;color:#aab6cc;border:1px solid #2c3850}
.card{background:#111a2c;border:1px solid #22304a;border-radius:18px}
.foot{margin-top:auto;font-size:16px;color:#7486a6}`;

const cover = `<div class="wrap">
  <div class="kicker">Lovable · Bolt · Supabase</div>
  <h1>Your app looks done.<br>Does it actually work<br>for your users?</h1>
  <div style="display:flex;gap:28px;margin-top:40px;align-items:stretch">
    <div class="card" style="padding:26px 30px;flex:1">
      <div class="muted" style="font-size:18px;font-weight:600">BEFORE</div>
      <div style="font-size:64px;font-weight:800;color:#ff8a9b;line-height:1.1">${nFail(before)} failing</div>
      <div class="muted" style="font-size:19px;margin-top:6px">Delete Account wiped user data · list never refreshed</div>
    </div>
    <div style="align-self:center;font-size:48px;color:#7fb2ff">→</div>
    <div class="card" style="padding:26px 30px;flex:1">
      <div class="muted" style="font-size:18px;font-weight:600">AFTER</div>
      <div style="font-size:64px;font-weight:800;color:#6ee7a8;line-height:1.1">${nFail(after)} failing</div>
      <div class="muted" style="font-size:19px;margin-top:6px">Same ${Object.keys(after).length} automated tests, re-run on the fixed code</div>
    </div>
  </div>
  <div style="display:flex;gap:12px;margin-top:30px;flex-wrap:wrap">
    <span class="pill grey">Real browser tests</span><span class="pill grey">Bug report by severity</span><span class="pill grey">Fixes in your GitHub</span>
  </div>
  <div class="foot">Sample audit on an open-source Lovable + Supabase app (ToolKit Pro, Apache-2.0). Not a client project.</div>
</div>`;

const findings = [
  ['Critical', 'Delete Account erased all user data, then failed — account stayed', 'FIXED'],
  ['High', 'Add / pin / edit / delete didn’t show until page reload', 'FIXED'],
  ['Medium', 'Password change never asks for the current password', 'REPORTED'],
  ['Medium', '“Forgot password?” button does nothing', 'REPORTED'],
  ['Medium', 'Sign-up says “Welcome” while email still unconfirmed', 'REPORTED'],
  ['Low', 'Icon buttons have no accessible name', 'REPORTED'],
];
const sevColor = { Critical: '#ff6b81', High: '#ffb454', Medium: '#ffd866', Low: '#9fb0cc' };
const deliver = `<div class="wrap">
  <div class="kicker">What you get</div>
  <h2>A ranked bug report — and the fixes</h2>
  <div style="display:flex;gap:28px;margin-top:30px;flex:1">
    <div class="card" style="flex:1.45;padding:22px 26px">
      ${findings.map(([s, t, st]) => `<div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid #1e2a40">
        <span style="width:96px;font-weight:800;font-size:17px;color:${sevColor[s]}">${s}</span>
        <span style="flex:1;font-size:19px">${t}</span>
        <span class="pill ${st === 'FIXED' ? 'green' : 'grey'}" style="font-size:14px;padding:6px 12px">${st}</span></div>`).join('')}
      <div class="muted" style="font-size:15px;margin-top:12px">+1 more low-severity finding in the full report</div>
    </div>
    <div style="flex:1;display:flex;flex-direction:column;gap:16px">
      ${[['Steps to reproduce', 'for every bug, with screenshots and video'],
         ['One commit per fix', 'pushed to your GitHub, easy to review'],
         ['The tests are yours', 're-run them after every change'],
         ['Data-access check', 'two real test users try to read each other’s data']]
        .map(([a, b]) => `<div class="card" style="padding:18px 22px"><div style="font-size:21px;font-weight:700">${a}</div><div class="muted" style="font-size:17px;margin-top:4px">${b}</div></div>`).join('')}
    </div>
  </div>
  <div class="foot" style="margin-top:18px">Findings from a sample audit of an open-source Lovable + Supabase app. Not a client project.</div>
</div>`;

const chip = (v) => v === 'pass' ? '<span class="pill green" style="font-size:14px;padding:4px 10px">PASS</span>'
  : v === 'fail' ? '<span class="pill red" style="font-size:14px;padding:4px 10px">FAIL</span>'
  : '<span class="pill grey" style="font-size:14px;padding:4px 10px">KNOWN</span>';
const ids = Object.keys(labels);
const col = (list) => `<div class="card" style="flex:1;padding:10px 18px">
  <div style="display:flex;font-size:13px;color:#7486a6;font-weight:700;letter-spacing:.08em;padding:6px 0 8px">
    <span style="flex:1">TEST</span><span style="width:96px;text-align:center">BEFORE</span><span style="width:96px;text-align:center">AFTER</span></div>
  ${list.map((id) => `<div style="display:flex;align-items:center;padding:11px 0;border-top:1px solid #1b2639;font-size:18.5px">
    <span style="flex:1"><b style="color:#7fb2ff;margin-right:8px">${id}</b>${labels[id]}</span>
    <span style="width:96px;text-align:center">${chip(before[id])}</span><span style="width:96px;text-align:center">${chip(after[id])}</span></div>`).join('')}</div>`;
const table = `<div class="wrap" style="padding:44px 56px">
  <div class="kicker">Proof, not promises</div>
  <h2>Same ${ids.length} tests, before and after the fixes</h2>
  <div style="display:flex;gap:22px;margin-top:26px;align-items:flex-start">${col(ids.slice(0, 9))}${col(ids.slice(9))}</div>
  <div class="foot" style="margin-top:14px">KNOWN = bug reported, left open on purpose; the test turns green once it is fixed. Results from the real test run (Playwright, Chromium).</div>
</div>`;

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1280, height: 769 }, deviceScaleFactor: 2 });
for (const [name, body] of [['1-cover', cover], ['2-what-you-get', deliver], ['3-before-after', table]]) {
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`);
  const overflow = await page.evaluate(() => document.querySelector('.wrap').scrollHeight > 769);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log(name, overflow ? 'OVERFLOWS' : 'ok');
}
await b.close();
