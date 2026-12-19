importScripts('scout_funcs.js');

const HUB = ['https://kevinzhang19.github.io/entropi-outreach-hub/*', 'http://localhost:8765/*', 'http://localhost:8766/*'];
let running = false, tabs = {};

async function emit(msg) {
  const hubs = await chrome.tabs.query({ url: HUB });
  for (const t of hubs) chrome.tabs.sendMessage(t.id, { src: 'entropi-ext', ...msg }).catch(() => {});
}
const exec = async (tabId, func, args) => (await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func, args }))[0].result;
const peek = (tabId) => exec(tabId, () => (window.__scout ? { stage: window.__scout.stage, done: window.__scout.done, total: window.__scout.total, found: window.__scout.found } : null), []).catch(() => null);

async function runStage(tabId, func, args) {
  await exec(tabId, () => { window.__scout = null; }, []);
  let finished = false;
  const job = exec(tabId, func, args).finally(() => { finished = true; });
  while (!finished) {
    await new Promise((r) => setTimeout(r, 2000));
    const p = await peek(tabId);
    if (p) emit({ type: 'progress', ...p });
  }
  return job;
}

function clean(cfg) {
  const n = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const s = (v) => String(v || '').slice(0, 2000);
  return {
    agencyId: /^[A-Za-z0-9_-]{3,40}$/.test(cfg.agencyId || '') ? cfg.agencyId : '',
    country: /^[A-Za-z]{2}$/.test(cfg.country || '') ? cfg.country.toUpperCase() : 'US',
    minPosts: n(cfg.minPosts, 1, 1000, 60), minAvg: n(cfg.minAvg, 0, 1e9, 0), days: n(cfg.days, 1, 90, 30), minViews: n(cfg.minViews, 0, 1e9, 5000), maxPages: n(cfg.maxPages, 1, 60, 60),
    include: s(cfg.include), exclude: s(cfg.exclude), needEmail: !!cfg.needEmail,
    known: Array.isArray(cfg.known) ? cfg.known.slice(0, 20000).map((h) => String(h).slice(0, 60)) : [],
  };
}

async function start(raw) {
  if (running) return emit({ type: 'error', message: 'A scout is already running.' });
  const cfg = clean(raw || {});
  if (!cfg.agencyId) return emit({ type: 'error', message: 'Enter your Partner Center agency ID in the Creator search tab.' });
  const partner = (await chrome.tabs.query({ url: 'https://partner.tiktok-go.us/*' })).find((t) => /creator-marketplace/.test(t.url));
  if (!partner) return emit({ type: 'error', message: 'Open the Creator marketplace page in Partner Center (logged in), then run again.' });
  const tt = (await chrome.tabs.query({ url: 'https://www.tiktok.com/*' }))[0];
  if (!tt) return emit({ type: 'error', message: 'Open any tiktok.com tab (logged in), then run again.' });
  tabs = { partner: partner.id, tiktok: tt.id };
  running = true;
  try {
    emit({ type: 'progress', stage: 'starting', done: 0, total: 0, found: 0 });
    const a = await runStage(partner.id, scoutPartner, [cfg]);
    if (a.error) throw new Error(a.error);
    if (!a.list.length) { emit({ type: 'results', creators: [], note: 'No marketplace creators met the posting bar.' }); return; }
    const b = await runStage(tt.id, scoutBios, [cfg, a.list.map((c) => ({ handle: c.handle, name: c.name, posts30: c.posts30, posts7: c.posts7, creatorId: c.creatorId, followers: c.followers, city: c.city, views30: c.views30, pending: c.pending }))]);
    let keep = b.list.filter((c) => !c.excluded && (!cfg.needEmail || c.email));
    const e = await runStage(partner.id, scoutElig, [cfg, keep.map((c) => c.handle)]);
    keep = keep.map((c) => ({ ...c, elig: (e.elig || {})[c.handle] || 0 }));
    emit({ type: 'results', creators: keep, note: `${a.list.length} met the posting bar, ${keep.length} have a public email and passed the filters.` });
  } catch (err) {
    emit({ type: 'error', message: String(err && err.message || err) });
  } finally { running = false; }
}

async function stop() {
  for (const id of Object.values(tabs)) await exec(id, () => { if (window.__scout) window.__scout.stop = true; }, []).catch(() => {});
}

chrome.runtime.onMessage.addListener((m) => {
  if (!m || m.src !== 'entropi-hub') return;
  if (m.type === 'scout:start') start(m.cfg);
  if (m.type === 'scout:stop') stop();
});
