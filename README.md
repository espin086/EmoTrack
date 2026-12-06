<div align="center">

# `emotrack.`

**An expression analytics terminal. A live signal. A clearer record.**

<kbd>DARK TERMINAL</kbd> &nbsp; <kbd>LIVE CAPTURE</kbd> &nbsp; <kbd>LOCAL SQLITE</kbd> &nbsp; <kbd>CSV / JSON</kbd>

[Live preview](#live-preview) · [Screenshots](#screenshots) · [Quick start](#quick-start) · [How it works](#how-it-works) · [Development](#development)

</div>

[![EmoTrack terminal cover featuring the creator in the camera pane, with the demo expression labeled HAPPY.](docs/media/emotrack-terminal-cover.png)](https://www.youtube.com/watch?v=jj4j2264Nxw)

<p align="center"><sub>Edited cover using the original demo photo. The HAPPY label is illustrative; this is not a new model reading. Click to watch the original video.</sub></p>

```text
EMOTRACK / EXPRESSION ANALYTICS
────────────────────────────────────────────────────────────
CAPTURE     Camera preview · expression label · confidence
WATCH       Session timer · animated bars · observation stream
EXPLORE     Share + volume · period comparisons · distribution
KEEP        Local records · filtered history · CSV / JSON
────────────────────────────────────────────────────────────
```

EmoTrack turns recorded facial-expression estimates into a dark, trading-terminal-style
workspace. Watch a capture session unfold, select a label to inspect its history, and
compare frequencies across time. Sample mode lets you explore the interface without a
camera or AWS account.

## `LIVE PREVIEW`

![Animated recording of EmoTrack's sample session: the expression label, elapsed time, session distribution, and observation stream update together.](docs/media/emotrack-live-demo.gif)

**A real recording of the app running generated sample observations.** The 32-second
loop shows the timer, changing labels, animated distribution bars, and incoming points.
Sample mode never opens your camera, calls AWS, or writes to the real database. Its
confidence display stays blank because no model ran.

[View the static live-session screenshot](docs/screenshots/emotrack-live-session.jpg)
if you prefer a still image. The app itself respects reduced-motion preferences;
GitHub's image viewer controls GIF playback.

| During a session | What you see |
| :--- | :--- |
| **Camera feed** | A visible preview beside the latest expression estimate. |
| **Live readout** | The current label and, during real analysis, model confidence. |
| **Session counters** | Elapsed time, observations received, and saves confirmed. |
| **Distribution** | Bars showing each label's share of the current session. |
| **Expression stream** | The last 24 observations, with each label on its own row. |
| **Activity** | A pulsing status indicator, scan line, and arriving points while capture runs. |

## `SCREENSHOTS`

### Live capture

[![Dark EmoTrack dashboard with the live expression simulator and session analytics.](docs/screenshots/emotrack-live-session.jpg)](docs/screenshots/emotrack-live-session.jpg)

<details>
<summary><strong>Full desktop terminal and mobile layout</strong></summary>

<table>
<tr><th>DESKTOP / ANALYTICS</th><th>MOBILE / ANALYTICS</th></tr>
<tr>
<td width="74%" valign="top"><a href="docs/screenshots/emotrack-terminal-desktop.jpg"><img src="docs/screenshots/emotrack-terminal-desktop.jpg" alt="Full desktop EmoTrack terminal, including live capture, expression tickers, share and volume charts, observation tape, and statistics." width="900"></a></td>
<td width="26%" valign="top"><a href="docs/screenshots/emotrack-terminal-mobile.jpg"><img src="docs/screenshots/emotrack-terminal-mobile.jpg" alt="EmoTrack at 375 pixels wide, with the live camera panel and analytics stacked for mobile." width="320"></a></td>
</tr>
</table>

Click either image for its full-resolution version. All screenshots use sample data.

</details>

### Statistical workspace

| Panel | Measurement |
| :--- | :--- |
| **Expression tickers** | Select among eight labels; see share and period-over-period change. |
| **Share + volume chart** | Expression frequency over time, with observation counts underneath. |
| **Period snapshot** | Total observations, dominant label, Shannon entropy, and active-day coverage. |
| **Statistical summary** | High, low, mean, standard deviation, previous-period share, and coverage. |
| **Observation tape** | Recent timestamped records; open the full log to filter and paginate. |
| **Time windows** | `1D` / `7D` / `28D` / `90D`, with inspectable data tables. |

## `QUICK START`

### Explore the terminal

Use Python 3.11 and a Bash-compatible shell for the local launcher.

```bash
git clone https://github.com/espin086/EmoTrack.git
cd EmoTrack

python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
./start_web.sh
```

Open **[the sample workspace](http://127.0.0.1:8000/app/?demo=1)** and select
**Run sample session** to watch the live panel animate.

| Workspace | Address |
| :--- | :--- |
| Sample observations | `http://127.0.0.1:8000/app/?demo=1` |
| Your local records | `http://127.0.0.1:8000/app/` |
| Interactive API docs | `http://127.0.0.1:8000/docs` |

These addresses open on the computer running EmoTrack. Set `EMOTRACK_PORT` for a
different port; set `DB_PATH` to use an existing full-stack database.

```bash
EMOTRACK_PORT=8007 ./start_web.sh
```

<details>
<summary><strong>Preview only — no backend dependencies</strong></summary>

From the repository root:

```bash
python3 -m http.server 4173 --bind 127.0.0.1 --directory web/dist
```

Open `http://127.0.0.1:4173/?demo=1`. This serves the sample interface only;
real records and AWS analysis require the FastAPI server.

</details>

### Connect your camera

1. Configure AWS credentials using your usual AWS profile or environment, with
   `rekognition:DetectFaces` permission. Set `AWS_DEFAULT_REGION` if needed.
2. Start the local backend, then select **Use my data** in the sample workspace.
3. In **Camera & live expressions**, review and select the consent checkbox.
4. Select **Enable camera & start**, then grant the browser camera permission.
5. Your video appears beside the expression readout. Select **Stop camera** to end capture.

The browser sends a JPEG frame through the backend to AWS, then waits about five
seconds after analysis and saving finish before capturing again. AWS charges may
apply. Stopping, leaving the analytics view, or hiding the browser tab releases
the camera. Unconfirmed saves can be retried while the tab stays open.

## `HOW IT WORKS`

```text
BROWSER CAMERA
      │  JPEG frame, after consent
      ▼
FASTAPI ───► AWS REKOGNITION
      │  estimated label + confidence
      ▼
LIVE PANEL ───► SQLITE ───► HISTORY / CHARTS / EXPORTS
```

The browser interface is served at `/app/` by the existing FastAPI backend.
It uses native JavaScript modules, CSS, and SVG charts; no frontend build step is
required. The backend stores observations in SQLite and retains the existing API.

| Layer | Technology |
| :--- | :--- |
| Browser terminal | HTML, CSS, native JavaScript, SVG, browser camera API |
| API | FastAPI, Pydantic, Uvicorn |
| Expression analysis | AWS Rekognition through Boto3 |
| Storage | SQLite; CSV and JSON exports |
| Existing interfaces | Standalone Streamlit and separate Streamlit frontend |

### What the numbers mean

- **Share** is a label's count divided by all valid observations in the selected window.
- **Change** is the difference in percentage points from the preceding equal-length
  calendar window. The current period includes partial today; missing comparison data
  produces a dash.
- **Intervals** are hourly for `1D`, daily for longer windows, using the browser's local timezone.
- **Mean and standard deviation** weight nonempty intervals equally. Period share weights
  every observation. Empty intervals remain gaps.
- **Entropy** measures label diversity from 0 to 3 bits across eight possible labels.
- **Confidence** is the model's confidence in the latest label. It is not stored as a
  historical measurement, and sample mode does not invent it.

```text
CALM  HAPPY  SURPRISED  SAD  CONFUSED  ANGRY  FEAR  DISGUSTED
```

Historical `DISGUST` labels normalize to `DISGUSTED` in the browser interface.
Facial expressions do not establish how someone feels. These are descriptive label
statistics, not a wellbeing score or clinical assessment. Repeated camera frames are
correlated observations.

### Data and privacy

Sample records exist only in browser memory and reset on reload. Live mode sends
camera frames to AWS for analysis; EmoTrack saves labels and timestamps, not images.
The local launcher binds to `127.0.0.1`. The backend remains a single-user service
without authentication and is not configured for public exposure.

| Entry point | Default database |
| :--- | :--- |
| Browser launcher | `data/emotions.db` |
| Standalone Streamlit | `emotions.db` |
| Existing Docker configuration | `/app/data/emotions.db` |

The browser launcher does not automatically import the standalone database. Use
`DB_PATH` to select the database you intend to open.

<details>
<summary><strong>API reference</strong></summary>

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/detect-emotion` | Analyze an uploaded frame. |
| `POST` | `/emotions/batch` | Save label/timestamp records. |
| `GET` | `/emotions/daily-stats?days=N` | Retrieve daily distributions. |
| `GET` | `/emotions/summary` | Retrieve overall statistics. |
| `GET` | `/emotions/export?format=json` | Export records; `csv` is also supported. |
| `DELETE` | `/emotions/clear?confirm=true` | Permanently clear observations. |
| `GET` | `/health` | Check backend health. |

Interactive documentation is available at `/docs` on the local backend.

</details>

<details>
<summary><strong>Existing Streamlit and Docker entry points</strong></summary>

The original interfaces remain available. Install their dependencies before using
these commands:

```bash
./setup_local.sh
source venv/bin/activate
make start-standalone
```

Standalone Streamlit opens at `http://localhost:8501`. For the separate API and
Streamlit frontend, use `make dev`. For the existing containerized stack, use
`docker compose up --build`.

The current backend-only Docker build does not bundle `web/dist`; run the new terminal
from the repository checkout. Server-side camera access in the older Streamlit
interfaces has different host/container requirements from browser capture.

</details>

## `DEVELOPMENT`

### Checks

Frontend tests use Node's built-in test runner and do not need npm dependencies:

```bash
npm test --prefix web
```

For backend checks, activate the environment created above and install test tools:

```bash
source .venv/bin/activate
python -m pip install pytest pytest-cov 'httpx<0.28' black isort

AWS_ACCESS_KEY_ID=testing \
AWS_SECRET_ACCESS_KEY=testing \
AWS_DEFAULT_REGION=us-east-1 \
AWS_EC2_METADATA_DISABLED=true \
python -m pytest backend/test_app.py backend/test_web.py logic/test_facial_analysis.py
```

Camera tests cover consent, stopping, delayed permission, cancelled uploads, failed-save
recovery, live readouts, and sample/live separation. Statistics tests cover calendar
boundaries, missing intervals, comparisons, and entropy. The live AWS integration test
is skipped by default.

Black and isort share the repository's 100-column settings:

```bash
black --line-length=100 .
isort --profile=black --line-length=100 .
black --check .
isort --check-only .
```

### Repository map

```text
web/dist/          Browser terminal, charts, and capture controls
web/tests/         Frontend regression checks
backend/           API, database access, and backend tests
logic/             Shared facial-analysis logic
frontend/          Existing Streamlit frontend
EmoTrack.py        Existing standalone application
start_web.sh       Local terminal launcher
pyproject.toml     Black and isort configuration
docs/media/        Edited README cover and recorded demo loop
docs/screenshots/  Full-size desktop, mobile, and live-session captures
```

### Troubleshooting

| Symptom | Check |
| :--- | :--- |
| Local link will not open | Keep `./start_web.sh` running and use its port on the same computer. |
| Camera button is disabled | Select **Use my data**, wait for records to load, and review the consent checkbox. |
| No video appears | Allow browser camera access; use localhost or HTTPS. |
| Camera works but analysis fails | Check AWS credentials, region, and `rekognition:DetectFaces` permission. |
| Expected records are missing | Check `DB_PATH` and the standalone/full-stack database distinction. |
| Port 8000 is occupied | Use `EMOTRACK_PORT=8007 ./start_web.sh`. |

Open an [issue](https://github.com/espin086/EmoTrack/issues) or a pull request with a
reproduction, a focused change, and relevant checks. Include screenshots for visual
changes and keep credentials and real observation databases out of commits.

<details>
<summary><strong>License notice</strong></summary>

```
MIT License

Copyright (c) 2025 EmoTrack Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.
```

</details>

---

<div align="center">

`emotrack. / capture · observe · explore`

[Original demo](https://www.youtube.com/watch?v=jj4j2264Nxw) · [Report an issue](https://github.com/espin086/EmoTrack/issues) · [Support the project](https://buymeacoffee.com/jjespinozag)

<sub>Built with FastAPI, AWS Rekognition, SQLite, and the browser platform. Original interfaces built with Streamlit and OpenCV.</sub>

</div>
