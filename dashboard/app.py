"""
Cheating Detection Dashboard with Live CCTV Video Feed
Run from project root:  streamlit run dashboard/app.py
"""

import streamlit as st
import json
import os
import pandas as pd
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
import time
from PIL import Image
import threading

st.set_page_config(
    page_title="Cheating Detection Dashboard",
    page_icon="🎓",
    layout="wide",
    initial_sidebar_state="collapsed"
)

st.title("🎓 AI Cheating Detection System — Dashboard")
st.markdown("---")

LOG_PATH = os.path.join(os.path.dirname(__file__), "..", "logs", "session_log.json")
VIDEO_FRAME_PATH = os.path.join(os.path.dirname(__file__), "..", "logs", "latest_frame.jpg")

# Check if log file exists
log_exists = os.path.exists(LOG_PATH)
if not log_exists:
    st.warning("❌ No session log found yet.")
    st.info("🎥 Run **main.py** first to start the detection system.")
    st.markdown("""
    ### How to use:
    1. Open terminal in project root
    2. Run: `python main.py`
    3. This dashboard shows live CCTV feed
    4. Press Q to stop monitoring
    """)
    st.stop()

# Load logs
try:
    with open(LOG_PATH) as f:
        raw = json.load(f)
except (json.JSONDecodeError, FileNotFoundError):
    st.info("⏳ Waiting for data from main.py...")
    time.sleep(1)
    st.rerun()

if not raw or len(raw) == 0:
    st.info("📊 Monitoring in progress...")
    time.sleep(0.5)
    st.rerun()

df = pd.DataFrame(raw)

# ── Live CCTV Video Feed & Live Status ────────────────────────────────────────
col_video, col_stats = st.columns([3, 1])

with col_video:
    st.subheader("📹 LIVE CCTV Feed")
    video_container = st.container()
    
    with video_container:
        # Create placeholder for continuous video display
        video_placeholder = st.empty()
        
        # Function to continuously load and display video frames
        def display_continuous_video():
            last_mtime = 0
            frame_count = 0
            
            while True:
                if os.path.exists(VIDEO_FRAME_PATH):
                    try:
                        current_mtime = os.path.getmtime(VIDEO_FRAME_PATH)
                        # Always load frame for continuous playback (no caching)
                        img = Image.open(VIDEO_FRAME_PATH)
                        frame_count += 1
                        
                        # Display with frame counter
                        with video_placeholder.container():
                            st.image(img, use_column_width=True)
                            st.caption(f"🔴 LIVE ({frame_count} frames)")
                        
                        time.sleep(0.033)  # ~30 FPS
                    except Exception as e:
                        with video_placeholder.container():
                            st.info("Loading CCTV stream...")
                        time.sleep(0.1)
                else:
                    with video_placeholder.container():
                        st.info("⏳ Waiting for video stream from main.py...")
                    time.sleep(0.5)
                
                # Check if we should continue
                if not os.path.exists(LOG_PATH):
                    break
        
        # Display initial message
        if not os.path.exists(VIDEO_FRAME_PATH):
            video_placeholder.info("⏳ Waiting for first frame from main.py...")
        else:
            try:
                img = Image.open(VIDEO_FRAME_PATH)
                video_placeholder.image(img, use_column_width=True)
            except:
                video_placeholder.info("Loading CCTV stream...")

with col_stats:
    st.subheader("🎯 LIVE Status")
    latest = df.iloc[-1] if len(df) > 0 else None
    
    if latest is not None:
        # Status with color
        status = latest["status"]
        status_color = "#22c55e" if status == "NORMAL" else \
                      "#f59e0b" if status == "WARNING" else "#ef4444"
        
        # Animated status indicator
        status_html = f"""
        <div style="text-align: center; padding: 20px;">
            <h2 style="color: {status_color}; margin: 0;">{status}</h2>
            <div style="color: {status_color}; font-size: 12px; animation: blink 1s infinite;">● LIVE</div>
        </div>
        <style>
            @keyframes blink {{
                0%, 49% {{ opacity: 1; }}
                50%, 100% {{ opacity: 0.3; }}
            }}
        </style>
        """
        st.markdown(status_html, unsafe_allow_html=True)
        
        # Score with progress
        score = int(latest["score"])
        st.metric("⚠️ Risk Score", f"{score}%")
        st.progress(min(score / 100, 1.0))
        
        # Current metrics
        st.metric("👁️ Eyes", latest.get("eye", "N/A"))
        st.metric("🤕 Head", latest.get("head", "N/A"))
        st.metric("📱 Phone", "🚨 ALERT" if latest.get("mobile") else "✅ Clear")
        st.metric("😊 Emotion", latest.get("emotion", "N/A"))
        st.metric("🎯 Confidence", f"{latest.get('confidence', 0)}%")

st.markdown("---")

# ── KPI row ──────────────────────────────────────────────────────────────────
c1, c2, c3, c4 = st.columns(4)
c1.metric("📊 Total Records", len(df))
c2.metric("⚠️ Avg Risk", f"{df['score'].mean():.1f}%")
c3.metric("🚨 Suspicious", int((df["status"] == "SUSPICIOUS").sum()))
c4.metric("⚡ Warning", int((df["status"] == "WARNING").sum()))

st.markdown("---")

# ── Risk score line chart ────────────────────────────────────────────────────
st.subheader("📈 Risk Score Over Time")

fig, ax = plt.subplots(figsize=(14, 3))
fig.patch.set_facecolor("#0e1117")
ax.set_facecolor("#0e1117")

ax.plot(df["score"].values, color="#E24B4A", linewidth=2, marker='o', markersize=2)
ax.axhline(70, color="#E24B4A", linestyle="--", alpha=0.5, linewidth=1)
ax.axhline(40, color="#F59E0B", linestyle="--", alpha=0.5, linewidth=1)
ax.fill_between(range(len(df)), df["score"].values, alpha=0.1, color="#E24B4A")

ax.set_ylabel("Risk %", color="white")
ax.set_xlabel("Time →", color="white")
ax.tick_params(colors="white")
ax.set_ylim(0, 105)
for spine in ax.spines.values():
    spine.set_edgecolor("#333")

st.pyplot(fig, use_container_width=True)

st.markdown("---")

# ── Status distribution & Analysis ───────────────────────────────────────────
col_pie, col_eye, col_head = st.columns(3)

with col_pie:
    st.subheader("Status Distribution")
    counts = df["status"].value_counts()
    clr_map = {"NORMAL": "#22c55e", "WARNING": "#f59e0b", "SUSPICIOUS": "#ef4444"}
    colors = [clr_map.get(s, "#888") for s in counts.index]
    fig2, ax2 = plt.subplots(figsize=(4, 3))
    fig2.patch.set_facecolor("#0e1117")
    ax2.set_facecolor("#0e1117")
    ax2.pie(counts.values, labels=counts.index, colors=colors,
            autopct="%1.0f%%", textprops={"color": "white"}, startangle=90)
    st.pyplot(fig2, use_container_width=True)

with col_eye:
    st.subheader("Eye Direction")
    eye_counts = df["eye"].value_counts() if "eye" in df else pd.Series()
    if not eye_counts.empty:
        fig3, ax3 = plt.subplots(figsize=(4, 3))
        fig3.patch.set_facecolor("#0e1117")
        ax3.set_facecolor("#0e1117")
        ax3.bar(eye_counts.index, eye_counts.values,
                color=["#3b82f6", "#f59e0b", "#22c55e"][:len(eye_counts)], width=0.6)
        ax3.tick_params(colors="white")
        for spine in ax3.spines.values():
            spine.set_edgecolor("#333")
        st.pyplot(fig3, use_container_width=True)

with col_head:
    st.subheader("Head Movement")
    head_counts = df["head"].value_counts() if "head" in df else pd.Series()
    if not head_counts.empty:
        fig4, ax4 = plt.subplots(figsize=(4, 3))
        fig4.patch.set_facecolor("#0e1117")
        ax4.set_facecolor("#0e1117")
        ax4.bar(head_counts.index, head_counts.values,
                color=["#22c55e", "#f59e0b", "#ef4444"][:len(head_counts)], width=0.6)
        ax4.tick_params(colors="white")
        for spine in ax4.spines.values():
            spine.set_edgecolor("#333")
        st.pyplot(fig4, use_container_width=True)

st.markdown("---")

# ── Event Log ─────────────────────────────────────────────────────────────────
st.subheader("📋 Live Event Log")
st.dataframe(
    df.iloc[::-1].reset_index(drop=True),
    use_container_width=True,
    height=250
)

# ── Auto-refresh every 0.5 seconds for CCTV effect ──────────────────────────
st.markdown("<p style='text-align: center; color: #888; font-size: 12px;'>🔄 Auto-refreshing...</p>", unsafe_allow_html=True)
time.sleep(0.5)
st.rerun()
