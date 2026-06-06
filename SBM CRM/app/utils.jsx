/* ============================================================
   SBM CRM — Shared utilities, calculations, seed data, icons
   Exposed on window for sibling babel scripts.
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

/* ---------- persistent state hook ---------- */
function useLocalStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? JSON.parse(raw) : initial;
    } catch (e) { return initial; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }, [key, val]);
  return [val, setVal];
}

/* ---------- number formatting (USD) ---------- */
function fmtUSD(n) {
  if (n == null || isNaN(n) || !isFinite(n)) return '$0';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1e6) return sign + '$' + trim(abs / 1e6, abs >= 1e7 ? 0 : 1) + 'm';
  if (abs >= 1e3) return sign + '$' + trim(abs / 1e3, abs >= 1e4 ? 0 : 1) + 'k';
  return sign + '$' + Math.round(abs).toLocaleString('en-US');
}
const fmtGBP = fmtUSD; // back-compat alias
function trim(n, d) { return Number(n.toFixed(d)).toLocaleString('en-US'); }
function fmtInt(n) {
  if (n == null || isNaN(n)) return '0';
  return Math.round(n).toLocaleString('en-US');
}
function fmtPct(n, d = 1) {
  if (n == null || isNaN(n) || !isFinite(n)) return '—';
  return n.toFixed(d) + '%';
}
function fmtMultiple(n, d = 1) {
  if (n == null || isNaN(n) || !isFinite(n)) return '—';
  return n.toFixed(d) + '×';
}

/* ---------- month helpers ---------- */
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function monthLabel(key) {            // "2026-05" -> "May 2026"
  if (!key) return '';
  const [y, m] = key.split('-');
  return MONTH_NAMES[parseInt(m, 10) - 1] + ' ' + y;
}
function monthShort(key) {            // "2026-05" -> "May"
  const [, m] = key.split('-');
  return MONTH_NAMES[parseInt(m, 10) - 1];
}
function prevMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m -= 1; if (m < 1) { m = 12; y -= 1; }
  return y + '-' + String(m).padStart(2, '0');
}
function nextMonthKey(key) {
  let [y, m] = key.split('-').map(Number);
  m += 1; if (m > 12) { m = 1; y += 1; }
  return y + '-' + String(m).padStart(2, '0');
}
function currentMonthKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

/* ---------- the 8 raw input fields ---------- */
const INPUT_FIELDS = [
  { k: 'dmsSent',          label: 'DMs sent',           dot: 'green' },
  { k: 'responses',        label: 'Responses received', dot: 'green' },
  { k: 'callsBooked',      label: 'Calls booked',       dot: 'green' },
  { k: 'callsHeld',        label: 'Calls held',         dot: 'green' },
  { k: 'clientsSigned',    label: 'Clients signed',     dot: 'green' },
  { k: 'clientsActivated', label: 'Clients activated',  dot: 'green' },
  { k: 'revenue',          label: 'Revenue generated ($)', dot: 'rev',  money: true },
  { k: 'senderCost',       label: 'Total sender cost ($)', dot: 'cost', money: true },
];
function blankMonth() {
  const o = {};
  INPUT_FIELDS.forEach(f => o[f.k] = 0);
  return o;
}

/* ---------- checkup date helpers ---------- */
function todayISO() { const d = new Date(); d.setHours(0,0,0,0); return d.toISOString().slice(0,10); }
function addDays(iso, days) { const d = new Date(iso); d.setDate(d.getDate() + days); return d.toISOString().slice(0,10); }
function daysBetween(a, b) {
  const d1 = new Date(a); d1.setHours(0,0,0,0);
  const d2 = new Date(b); d2.setHours(0,0,0,0);
  return Math.round((d2 - d1) / 86400000);
}
function sameDay(a, b) {
  const d1 = new Date(a), d2 = new Date(b);
  return d1.getFullYear()===d2.getFullYear() && d1.getMonth()===d2.getMonth() && d1.getDate()===d2.getDate();
}
function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtMonthYear(d) { return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }); }
function uid() { return 'c_' + Math.random().toString(36).slice(2, 10); }

/* ---------- KPI calculations ---------- */
function pct(a, b) { return b > 0 ? (a / b) * 100 : 0; }
function calcKPIs(m) {
  m = m || blankMonth();
  return {
    responseRate:  pct(m.responses, m.dmsSent),
    bookingRate:   pct(m.callsBooked, m.responses),
    showRate:      pct(m.callsHeld, m.callsBooked),
    signRate:      pct(m.clientsSigned, m.callsHeld),
    activationRate:pct(m.clientsActivated, m.clientsSigned),
    funnelConv:    pct(m.clientsActivated, m.dmsSent),
    cpca:          m.clientsActivated > 0 ? m.senderCost / m.clientsActivated : 0,
    arpac:         m.clientsActivated > 0 ? m.revenue / m.clientsActivated : 0,
  };
}

/* KPI display config for cards + MoM panel */
const KPI_CARDS = [
  { k: 'responseRate',  label: 'Response rate',          kind: 'pct' },
  { k: 'bookingRate',   label: 'Call booking rate',      kind: 'pct' },
  { k: 'showRate',      label: 'Call show rate',         kind: 'pct' },
  { k: 'signRate',      label: 'Sign rate',              kind: 'pct' },
  { k: 'activationRate',label: 'Activation rate',        kind: 'pct' },
  { k: 'funnelConv',    label: 'Overall funnel conv.',   kind: 'pct' },
  { k: 'cpca',          label: 'Cost per client (CPCA)', kind: 'money', cost: true, lowerBetter: true },
  { k: 'arpac',         label: 'Avg revenue / client',   kind: 'money' },
];

/* ---------- funnel stages ----------
   benchmark = a healthy conversion % for THAT transition.
   Response rates are naturally low (~15%) while show/activation
   are high (~75%+), so we judge each stage against its own
   benchmark rather than flagging whichever raw % is lowest. */
const FUNNEL_STAGES = [
  { k: 'dmsSent',          label: 'DMs Sent',          benchmark: null },
  { k: 'responses',        label: 'Responses',         benchmark: 12 },
  { k: 'callsBooked',      label: 'Calls Booked',      benchmark: 35 },
  { k: 'callsHeld',        label: 'Calls Held',        benchmark: 70 },
  { k: 'clientsSigned',    label: 'Clients Signed',    benchmark: 30 },
  { k: 'clientsActivated', label: 'Clients Activated', benchmark: 75 },
];

/* ---------- client tracker config ---------- */
const PLATFORMS = ['TikTok', 'Instagram', 'YouTube'];
const PLATFORM_COLOR = { TikTok: '#22d3ee', Instagram: '#e879a6', YouTube: '#f87171' };
const STATUSES = ['Signed', 'Activated', 'Growth Stage', 'Monetised', 'No longer posting'];
const STATUS_COLOR = {
  'Signed':            '#94a3b8',
  'Activated':         '#38bdf8',
  'Growth Stage':      '#f2b33d',
  'Monetised':         '#34d399',
  'No longer posting': '#f43f5e',
};

/* ---------- seed data ---------- */
function seedMonths() {
  return {
    '2025-12': { dmsSent: 1200, responses: 180, callsBooked: 60,  callsHeld: 42,  clientsSigned: 18, clientsActivated: 12, revenue: 18000,  senderCost: 2400 },
    '2026-01': { dmsSent: 1500, responses: 240, callsBooked: 84,  callsHeld: 60,  clientsSigned: 27, clientsActivated: 19, revenue: 28500,  senderCost: 2800 },
    '2026-02': { dmsSent: 1800, responses: 306, callsBooked: 110, callsHeld: 80,  clientsSigned: 38, clientsActivated: 27, revenue: 41000,  senderCost: 3200 },
    '2026-03': { dmsSent: 2200, responses: 396, callsBooked: 150, callsHeld: 112, clientsSigned: 55, clientsActivated: 40, revenue: 62000,  senderCost: 3800 },
    '2026-04': { dmsSent: 2600, responses: 494, callsBooked: 188, callsHeld: 142, clientsSigned: 70, clientsActivated: 52, revenue: 84000,  senderCost: 4400 },
    '2026-05': { dmsSent: 3000, responses: 600, callsBooked: 240, callsHeld: 185, clientsSigned: 95, clientsActivated: 71, revenue: 112000, senderCost: 5000 },
  };
}
function seedClients() {
  const iso = (d) => d;
  const c = (name, platform, status, addedOn, nextCheckup, history, notes) =>
    ({ id: 'c_' + Math.random().toString(36).slice(2, 9), name, platform, status, addedOn, nextCheckup, history, notes });
  return [
    c('Maya Okafor',    'TikTok',    'Monetised',         '2025-12-04', '2026-06-01', ['2026-05-18','2026-05-04','2026-04-20'], 'Top performer — beauty niche, 2 viral hooks/wk. Pushing UGC brand deals next.'),
    c('Leo Vance',      'YouTube',   'Monetised',         '2025-12-18', '2026-05-28', ['2026-05-14','2026-04-30'], 'Long-form finance, strong retention. Wants to add a Shorts funnel.'),
    c('Aria Bennett',   'Instagram', 'Growth Stage',      '2026-01-09', '2026-05-29', ['2026-05-15'], 'Reels cadence improving — 4/wk now. Review hooks on next call.'),
    c('Theo Marsh',     'TikTok',    'Growth Stage',      '2026-01-22', '2026-06-05', [], 'Slow to post first week, now consistent. Needs editing support.'),
    c('Nina Caldwell',  'YouTube',   'Monetised',         '2026-02-03', '2026-05-31', ['2026-05-17'], 'Shorts + long-form combo working well.'),
    c('Owen Pryce',     'Instagram', 'Activated',         '2026-02-15', '2026-05-30', [], 'Onboarded, content plan agreed. First post due this week.'),
    c('Diego Romero',   'YouTube',   'Growth Stage',      '2026-03-08', '2026-06-03', [], 'First 3 videos live. Thumbnail coaching needed.'),
    c('Priya Nair',     'TikTok',    'Monetised',         '2026-03-19', '2026-06-02', ['2026-05-19'], 'Fast ramp — creator fund + first brand deal closed.'),
    c('Marcus Webb',    'YouTube',   'Signed',            '2026-04-25', '2026-05-29', [], 'Contract signed, onboarding scheduled.'),
    c('Kai Nakamura',   'TikTok',    'No longer posting', '2026-03-30', '2026-05-26', ['2026-04-12'], 'Inconsistent posting, paused. Follow up to re-engage.'),
  ];
}

/* ---------- CSV export ---------- */
function downloadCSV(filename, rows) {
  const esc = v => {
    const s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const csv = rows.map(r => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- tiny icon set (inline SVG paths) ---------- */
function Icon({ name, ...p }) {
  const paths = {
    chart:   'M3 3v18h18 M7 14l3-4 3 2 4-6',
    users:   'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
    plus:    'M12 5v14 M5 12h14',
    trash:   'M3 6h18 M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2 M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
    edit:    'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z',
    check:   'M20 6L9 17l-5-5',
    x:       'M18 6L6 18 M6 6l12 12',
    download:'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3',
    reset:   'M3 12a9 9 0 1 0 9-9 9 9 0 0 0-6.4 2.6L3 8 M3 3v5h5',
    up:      'M12 19V5 M5 12l7-7 7 7',
    down:    'M12 5v14 M19 12l-7 7-7-7',
    flag:    'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22V15',
    arrowUpDown: 'M7 15l5 5 5-5 M7 9l5-5 5 5',
  };
  const d = paths[name] || '';
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
         strokeLinecap="round" strokeLinejoin="round" {...p}>
      {d.split(' M').map((seg, i) => <path key={i} d={(i ? 'M' : '') + seg} />)}
    </svg>
  );
}

Object.assign(window, {
  useLocalStorage, fmtGBP, fmtUSD, fmtInt, fmtPct, fmtMultiple, trim,
  MONTH_NAMES, monthLabel, monthShort, prevMonthKey, nextMonthKey, currentMonthKey,
  todayISO, addDays, daysBetween, sameDay, fmtDate, fmtMonthYear, uid,
  INPUT_FIELDS, blankMonth, calcKPIs, KPI_CARDS, FUNNEL_STAGES,
  PLATFORMS, PLATFORM_COLOR, STATUSES, STATUS_COLOR,
  seedMonths, seedClients, downloadCSV, Icon, pct,
});
