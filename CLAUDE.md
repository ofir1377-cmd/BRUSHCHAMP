# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

```bash
pip install -r requirements.txt
python app.py
# Accessible at http://localhost:5000
# From phone on the same network: http://<machine-IP>:5000
```

The server binds to `0.0.0.0` intentionally for home-network access from mobile browsers.

## Architecture

**Flask + SQLAlchemy + SQLite** app with Jinja2 server-side rendering.

```
app.py              Flask factory, registers blueprints, creates DB tables
config.py           SECRET_KEY, DB path, UPLOAD_FOLDER
models.py           Child, BrushRecord models + calculate_streak()
routes/
  children.py       CRUD for children, photo upload (Blueprint prefix /children)
  brushing.py       POST /log (AJAX toggle), GET /api/stats (Chart.js JSON), GET /
templates/
  base.html         Bootstrap 5 layout + canvas-confetti CDN + celebration modal
  index.html        Home: streak cards + Chart.js timeline (14 days)
  brushing/log.html Quick-log page: per-child morning/evening toggle buttons
  children/         list.html, form.html (shared add/edit)
static/
  js/app.js         toggleBrush() AJAX, confetti+modal celebration, initTimelineChart()
  css/style.css
  uploads/          Child photos (auto-resized to 400×400 by Pillow on upload)
```

## Key Rules & Logic

**Streak:** A day is "complete" only when BOTH `morning` AND `evening` BrushRecords exist. A missed day resets the streak to 0. `calculate_streak()` in `models.py` counts consecutive complete days backward from today; if today is incomplete it starts from yesterday (so kids aren't punished mid-day).

**Brush toggle:** `POST /log` is idempotent-toggle — if the record already exists it is deleted; if absent it is created. The response always returns `action` (`"added"` / `"removed"`), updated `streak`, and `today_records`.

**Celebration:** `celebrate()` in `app.js` fires canvas-confetti only when `action === "added"`. It uses a random quote from the `QUOTES` array and opens `#celebrationModal` (Bootstrap modal defined in `base.html`).

**Photo upload:** Handled in `routes/children.py → save_photo()`. Images are thumbnailed to 400×400 via Pillow and saved with a UUID filename in `static/uploads/`.
