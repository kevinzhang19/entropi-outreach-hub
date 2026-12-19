# ENTROPI Outreach Hub

A social-inbox style web app for creator outreach: channels (TikTok GO invite, TikTok DM, Email, RedNote, WhatsApp), a filterable creator feed, per-creator threads, templates, a throttled campaign queue and a touch log.

- Static site, no backend. All data lives in the browser (localStorage). Nothing is committed to this repo.
- Sending happens in your own logged-in tabs: the hub opens the right place, copies the text and logs what you confirm.
- Guardrails: daily caps per channel, gap between sends, one invite per creator per N days, do-not-contact flags, a stop-all switch.
- Import your creator CSV and outreach log CSV from Settings & data. `sample/creators.csv` shows the columns.

Run locally: `python3 -m http.server 8765`, then open http://localhost:8765

This repo is public. Never commit creator data, backups or contact details; they stay in your browser.

## Scouting extension (Chrome)

The **Creator search** tab can run a scout, but only through the extension in `extension/`, because Partner Center and TikTok data sit behind your own logins.

Install (once):
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and pick the `extension` folder of this repo.
3. Reload the hub page. Creator search should say "Extension connected".

Run: open the Partner Center **Creator marketplace** page and any tiktok.com tab (both logged in), enter your agency ID in the hub, and click **Run scout**.

What it does, all read-only: scans the marketplace, counts each creator's last-30-day GO posts, reads public TikTok bios for emails, checks invite eligibility, and sends the matches to the hub. It never sends invites, DMs or emails, and only talks to the hub page, partner.tiktok-go.us and tiktok.com.
