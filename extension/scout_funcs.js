// Functions injected into the user's own logged-in tabs (world MAIN). Each must be self-contained.
// Read-only: only GET requests, plus the marketplace search POST the Partner Center page itself makes.

async function scoutPartner(cfg) {
  const P = (window.__scout = { stage: 'starting', done: 0, total: 0, found: 0, stop: false });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fixJson = (t) => JSON.parse(t.replace(/"creator_id":(\d+)/g, '"creator_id":"$1"'));
  const rowsOf = (o) => {
    if (Array.isArray(o) && o.length && o[0] && typeof o[0] === 'object' && 'unique_id' in o[0]) return o;
    if (o && typeof o === 'object') for (const k in o) { const r = rowsOf(o[k]); if (r) return r; }
    return null;
  };
  const H = { 'Accept': 'application/json, text/plain, */*', 'X-Requested-With': 'XMLHttpRequest', 'x-return-full-data': 'true',
    'agency-id': cfg.agencyId, 'client-id': 'mock-client-id', 'access-token': 'mock_correct_token' };
  try {
    if (!/creator-marketplace/.test(location.pathname)) return { error: 'The Partner Center tab must be on the Creator marketplace page.' };
    // 1. capture the signed search URL the page itself uses
    if (!window.__mkhook) {
      window.__mk = [];
      const oo = XMLHttpRequest.prototype.open, os = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__u = u; return oo.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function (b) { if (/search_creator/.test(this.__u || '')) window.__mk.push({ u: this.__u }); return os.apply(this, arguments); };
      window.__mkhook = 1;
    }
    P.stage = 'reading marketplace';
    const fromPerf = () => { const e = performance.getEntriesByType('resource').filter((x) => /search_creator/.test(x.name)); return e.length ? e[e.length - 1].name : ''; };
    for (let i = 0; i < 4 && !window.__mk.length && !fromPerf(); i++) {
      // click a page number that is not the current one, to make the page issue a search request
      const lis = [...document.querySelectorAll('li')].filter((x) => /^\d+$/.test(x.innerText.trim()) && !/active|selected|current/.test(x.className) && x.getAttribute('aria-current') !== 'true');
      (lis[i] || lis[0])?.click();
      await sleep(2500);
    }
    const url = (window.__mk[0] && window.__mk[0].u) || fromPerf();
    if (!url) return { error: 'Could not capture the marketplace request. Reload the marketplace page and try again.' };
    // 2. scan marketplace pages
    const known = new Set((cfg.known || []).map((h) => String(h).toLowerCase()));
    const cands = new Map();
    const pageFetch = async (page) => {
      const r = await fetch(url, { method: 'POST', credentials: 'include', headers: { ...H, 'content-type': 'application/json' },
        body: JSON.stringify({ sorting_rule: 3, page, page_size: 50 }) });
      return rowsOf(fixJson(await r.text())) || [];
    };
    P.total = cfg.maxPages;
    for (let p = 1; p <= cfg.maxPages && !P.stop; p += 4) {
      const batch = await Promise.all([0, 1, 2, 3].filter((i) => p + i <= cfg.maxPages).map((i) => pageFetch(p + i).catch(() => [])));
      let n = 0;
      for (const rows of batch) for (const c of rows) {
        n++;
        const h = String(c.unique_id || '').toLowerCase();
        if (!h || known.has(h) || cands.has(h)) continue;
        if (String(c.region || '').toUpperCase() !== cfg.country) continue;
        if ((+c.has_service_poi_item_views_last_30days || 0) < cfg.minViews) continue;
        cands.set(h, c);
      }
      P.done = Math.min(p + 3, cfg.maxPages); P.found = cands.size;
      if (!n) break;
      await sleep(300);
    }
    if (P.stop) return { error: 'Stopped.' };
    // 3. daily GO posts for the last 30 days
    P.stage = 'measuring GO posts';
    const d = await fetch('/api/agency-data/latest_ready_date?dataset=ttls_agency_author_core_metrics', { credentials: 'include', headers: H }).then((r) => r.text());
    const m = d.match(/\b(20\d{6})\b/);
    if (!m) return { error: 'Could not read the latest data date from Partner Center.' };
    const end = new Date(Date.UTC(+m[1].slice(0, 4), +m[1].slice(4, 6) - 1, +m[1].slice(6, 8)));
    const start = new Date(end.getTime() - (cfg.days - 1) * 864e5);
    const f = (x) => x.toISOString().slice(0, 10).replace(/-/g, '');
    const list = [...cands.values()], out = [];
    P.done = 0; P.total = list.length; P.found = 0;
    let idx = 0;
    const worker = async () => {
      while (idx < list.length && !P.stop) {
        const c = list[idx++];
        try {
          const j = await fetch('/api/agency-data/author_market/core_metrics?author_id=' + c.creator_id + '&start_date=' + f(start) + '&end_date=' + f(end), { credentials: 'include', headers: H }).then((r) => r.json());
          const v = ((j && j.data && j.data.trends && j.data.trends.posts) || []).map((x) => x.val || 0);
          const p30 = v.reduce((a, b) => a + b, 0), p7 = v.slice(-7).reduce((a, b) => a + b, 0);
          const gv = c.has_service_poi_item_views_last_30days || 0;
          if (p30 >= cfg.minPosts && (!cfg.minAvg || (p30 && gv / p30 >= cfg.minAvg))) { out.push({ handle: c.unique_id, creatorId: String(c.creator_id), name: c.nickname || '', followers: c.follower_count || 0, city: c.resident_l1_city_name || '', views30: c.has_service_poi_item_views_last_30days || 0, posts30: p30, posts7: p7, pending: c.leads_status === 1 }); P.found = out.length; }
        } catch (e) { /* skip this creator */ }
        P.done++;
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
    if (P.stop) return { error: 'Stopped.' };
    out.sort((a, b) => b.posts30 - a.posts30);
    return { list: out };
  } catch (e) { return { error: 'Partner scan failed: ' + (e && e.message) }; }
}

async function scoutBios(cfg, list) {
  const P = (window.__scout = { stage: 'reading TikTok bios', done: 0, total: list.length, found: 0, stop: false });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const kws = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  const inc = kws(cfg.include), exc = kws(cfg.exclude);
  const out = [];
  let qi = 0;
  const bioWorker = async () => { while (qi < list.length && !P.stop) { const c = list[qi++];
    try {
      const t = await fetch('/@' + encodeURIComponent(c.handle), { credentials: 'include' }).then((r) => r.text());
      const mm = t.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
      const u = JSON.parse(mm[1]).__DEFAULT_SCOPE__['webapp.user-detail'].userInfo;
      const bio = (u.user.signature || '').replace(/\s+/g, ' ');
      const em = bio.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      const hay = (bio + ' ' + (u.user.nickname || '') + ' ' + c.handle).toLowerCase();
      const r = { ...c, bio, email: em ? em[0] : '', videos: (u.stats && u.stats.videoCount) || 0,
        travel: !inc.length || inc.some((k) => hay.includes(k)), excluded: exc.some((k) => hay.includes(k)) };
      out.push(r);
      if (r.email && !r.excluded) P.found++;
    } catch (e) { out.push({ ...c, bio: '', email: '', videos: 0, travel: false, excluded: false, bioError: true }); }
    P.done++;
    await sleep(350);
  } };
  await Promise.all([1, 2, 3].map(bioWorker));
  return { list: out };
}

async function scoutElig(cfg, handles) {
  const P = (window.__scout = { stage: 'checking invite eligibility', done: 0, total: handles.length, found: 0, stop: false });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const res = {};
  let ei = 0;
  const eligWorker = async () => { while (ei < handles.length && !P.stop) { const h = handles[ei++];
    try {
      const j = await fetch('/api/agency/v1/verify_creator_invitation_eligibility?operate_type=2&language=en&agency_id=' + encodeURIComponent(cfg.agencyId) + '&unique_id=' + encodeURIComponent(h), { credentials: 'include' }).then((r) => r.json());
      res[h] = j.result_type;
    } catch (e) { res[h] = 0; }
    P.done++;
    await sleep(120);
  } };
  await Promise.all([1, 2, 3, 4].map(eligWorker));
  return { elig: res };
}
