// Runs on the Outreach Hub page. Relays messages between the page and the extension.
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.src !== 'entropi-hub') return;
  if (e.data.type === 'ping') { window.postMessage({ src: 'entropi-ext', type: 'ready', version: chrome.runtime.getManifest().version }, window.location.origin); return; }
  try { chrome.runtime.sendMessage(e.data); } catch (err) { /* extension reloaded */ }
});
chrome.runtime.onMessage.addListener((m) => {
  if (m && m.src === 'entropi-ext') window.postMessage(m, window.location.origin);
});
window.postMessage({ src: 'entropi-ext', type: 'ready', version: chrome.runtime.getManifest().version }, window.location.origin);
