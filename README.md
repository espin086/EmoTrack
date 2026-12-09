<p align="center">
  <img src="docs/assets/banner.svg" alt="EmoTrack: see how your facial expressions change over time" width="100%">
</p>

**See which facial expressions your camera picks up and how they shift across days and weeks. Camera frames go to AWS for analysis; the labels and timestamps stay on your computer.**

[![CI](https://github.com/espin086/EmoTrack/actions/workflows/python_application.yml/badge.svg)](https://github.com/espin086/EmoTrack/actions/workflows/python_application.yml)

## Why it matters

One expression reading says little. A week of them shows a pattern, but nobody keeps a week of video, and
a spreadsheet of labels is hard to read. EmoTrack saves only a label and a timestamp for each reading
(never the image) and turns them into shares, period-over-period change and a diversity score across
eight labels. Each camera frame is sent to AWS Rekognition to get the label and is not stored by EmoTrack. The records stay in a SQLite file on your machine, and you can export them as CSV or JSON.
The labels describe facial expressions only. They are not a wellbeing score or a clinical assessment.

## What you can do with it

| You want to | EmoTrack gives you |
|---|---|
| Try it with no camera and no cloud account | A sample mode that generates observations in your browser, with nothing saved and no camera or AWS call |
| Watch a session as it happens | A live panel with the camera preview, current label, elapsed time, a running distribution and the last 24 observations |
| See how your expressions change over time | Share and volume charts over 1, 7, 28 or 90 days, compared with the previous equal-length period |
| Read the numbers behind a chart | High, low, mean, standard deviation, entropy and coverage for the window, plus inspectable data tables |
| Look up any past reading | A filterable, paginated log of timestamped records |
| Keep your data | Local SQLite storage, CSV and JSON export, and a delete-all endpoint that needs an explicit confirm flag |

## See it in action

A real recording of the sample session. It shows the timer, changing labels, animated distribution bars and incoming points. No camera or AWS call was involved, so confidence stays blank because no model ran.

![Animated recording of EmoTrack's sample session: the expression label, elapsed time, session distribution, and observation stream update together.](docs/media/emotrack-live-demo.gif)

[![Dark EmoTrack dashboard with the live expression simulator and session analytics.](docs/screenshots/emotrack-live-session.jpg)](docs/screenshots/emotrack-live-session.jpg)

[Full desktop view](docs/screenshots/emotrack-terminal-desktop.jpg) and
[mobile view](docs/screenshots/emotrack-terminal-mobile.jpg). All screenshots use sample data. The app respects reduced-motion preferences; GitHub controls GIF playback.
[Watch the original demo video](https://www.youtube.com/watch?v=jj4j2264Nxw).

## Get started

```bash
git clone https://github.com/espin086/EmoTrack.git
cd EmoTrack
python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
./start_web.sh
```

Open <http://127.0.0.1:8000/app/?demo=1> and select **Run sample session**. To use your camera, see
[Connect your camera](#connect-your-camera) under For developers.

## How it works

The browser sends a JPEG frame, after you consent, to a local FastAPI backend. The backend asks AWS
Rekognition for an expression label and confidence, the live panel shows it, and the label and timestamp
go into SQLite. History, charts and exports read from that file. The browser app is plain JavaScript and
SVG served by the backend at `/app/`, with no frontend build step.

```mermaid
flowchart LR
  A[Browser camera] -->|JPEG frame, after consent| B[FastAPI backend]
  B -->|label + confidence| C[AWS Rekognition]
  C --> B
  B --> D[Live panel]
  B --> E[(SQLite)]
  E --> F[History, charts, CSV / JSON export]
```

**Built with**
![Python](https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Amazon Web Services](https://img.shields.io/badge/AWS_Rekognition-232F3E?logo=amazonwebservices&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?logo=opencv&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-FF4B4B?logo=streamlit&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

## Status and roadmap

In use, single-user, and run on your own computer. The backend has no authentication and is not set up for public
exposure. The browser terminal is the current interface; the original Streamlit apps still work. Open
work is tracked in [issues](https://github.com/espin086/EmoTrack/issues). The repository has no LICENSE
file yet (see the notice under For developers). Planned: an on-device version for the Mac App Store, tracked in
[issue #13](https://github.com/espin086/EmoTrack/issues/13).

## For developers

### Install and run

Use Python 3.11 and a Bash-compatible shell for the local launcher. The Docker image uses 3.11; the CI
workflow currently runs 3.10. The install commands are under [Get started](#get-started).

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
<summary><strong>Preview only, no backend dependencies</strong></summary>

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

### Stack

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

### Statistical workspace

| Panel | Measurement |
| :--- | :--- |
| **Expression tickers** | Select among eight labels; see share and period-over-period change. |
| **Share + volume chart** | Expression frequency over time, with observation counts underneath. |
| **Period snapshot** | Total observations, dominant label, Shannon entropy, and active-day coverage. |
| **Statistical summary** | High, low, mean, standard deviation, previous-period share, and coverage. |
| **Observation tape** | Recent timestamped records; open the full log to filter and paginate. |
| **Time windows** | `1D` / `7D` / `28D` / `90D`, with inspectable data tables. |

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

### API reference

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

### Streamlit and Docker entry points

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
docs/media/        Recorded demo loop; edited cover kept for sharing (see ASSETS.md)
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

### License notice

The source carries an MIT notice, but the repository has no LICENSE file yet.

```text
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

---

[Report an issue](https://github.com/espin086/EmoTrack/issues) · [Support the project](https://buymeacoffee.com/jjespinozag)
