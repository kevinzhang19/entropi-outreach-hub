# ENTROPI Outreach Hub

A social-inbox style web app for creator outreach: channels (TikTok GO invite, TikTok DM, Email, RedNote, WhatsApp), a filterable creator feed, per-creator threads, templates, a throttled campaign queue and a touch log.

- Static site, no backend. All data lives in the browser (localStorage). Nothing is committed to this repo.
- Sending happens in your own logged-in tabs: the hub opens the right place, copies the text and logs what you confirm.
- Guardrails: daily caps per channel, gap between sends, one invite per creator per N days, do-not-contact flags, a stop-all switch.
- Import your creator CSV and outreach log CSV from Settings & data. `sample/creators.csv` shows the columns.

Run locally: `python3 -m http.server 8765`, then open http://localhost:8765

Keep this repo private. Never commit creator data, backups or contact details.
