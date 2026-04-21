# AI-Based Real-Time Cheating Detection System

## Requirements
- Python 3.10 / 3.11 / 3.12 / 3.13
- Webcam

---

## Setup (Windows)

### Step 1 — Install dependencies

```bash
pip install -r requirements.txt
```

### Step 2 — PyAudio (Python 3.13 fix)

Option A — pipwin:
```bash
pip install pipwin
pipwin install pyaudio
```

Option B — direct wheel:
```bash
pip install https://github.com/intxparts/pyaudio_wheels/releases/download/0.2.14/PyAudio-0.2.14-cp313-cp313-win_amd64.whl
```

If PyAudio fails, the system still works — audio monitoring will be disabled automatically.

### Step 3 — Run the detection system

```bash
python main.py
```

Press **Q** to quit.

### Step 4 — Open the dashboard (separate terminal)

```bash
streamlit run dashboard/app.py
```

---

## Project Structure

```
cheating_detection/
├── main.py                        ← Run this to start detection
├── requirements.txt
├── modules/
│   ├── face_detector.py           ← MediaPipe face detection
│   ├── eye_tracker.py             ← Iris tracking (Left/Right/Center)
│   ├── head_pose.py               ← Head angle via solvePnP
│   ├── mobile_detector.py         ← YOLOv8 phone detection
│   ├── audio_monitor.py           ← Microphone activity
│   ├── emotion_detector.py        ← DeepFace emotion analysis
│   ├── risk_calculator.py         ← Score aggregation
│   ├── alert_system.py            ← Visual + sound alerts
│   └── evidence_recorder.py       ← Auto video clip saving
├── dashboard/
│   └── app.py                     ← Streamlit analytics dashboard
├── logs/                          ← Session JSON logs saved here
└── evidence/                      ← Suspicious video clips saved here
```

---

## Risk Score Formula

| Module       | Max Score |
|--------------|-----------|
| Eye Tracking | 40        |
| Head Pose    | 30        |
| Mobile Phone | 40        |
| Audio        | 20        |
| Emotion      | 10        |
| **Total**    | **100%**  |

- **NORMAL** → 0–39%
- **WARNING** → 40–69%
- **SUSPICIOUS** → 70–100% (triggers alert + evidence recording)

---

## Notes

- YOLOv8 model (`yolov8n.pt`) auto-downloads ~6 MB on first run.
- Evidence clips are saved to `evidence/` as `.avi` files.
- Session logs are saved to `logs/session_log.json` on quit.
