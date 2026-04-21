"""
AI-Based Real-Time Cheating Detection System
============================================
Run:  python main.py
Press Q to quit.
"""

import cv2
import time
import json
import os
import sys

from modules.face_detector    import FaceDetector
from modules.eye_tracker      import EyeTracker
from modules.head_pose        import HeadPoseDetector
from modules.mobile_detector  import MobileDetector
from modules.audio_monitor    import AudioMonitor
from modules.emotion_detector import EmotionDetector
from modules.risk_calculator  import RiskCalculator
from modules.alert_system     import AlertSystem
from modules.evidence_recorder import EvidenceRecorder
from modules.window_monitor    import WindowMonitor

os.makedirs("logs", exist_ok=True)
os.makedirs("evidence", exist_ok=True)


def calculate_confidence(eye_score, head_score, mobile_score, audio_score, emotion_score):
    """
    Calculate detection confidence based on score consistency and reliability
    Returns confidence percentage (0-100)
    """
    scores = [eye_score, head_score, mobile_score, audio_score, emotion_score]

    # High confidence if multiple indicators are active
    active_indicators = sum(1 for s in scores if s > 10)

    # Base confidence on score distribution
    total_score = sum(scores)
    max_possible = 50 + 60 + 50 + 20 + 10  # Max scores

    # Confidence formula: combination of activity and score magnitude
    activity_confidence = min(100, active_indicators * 25)  # 25% per active indicator
    score_confidence = min(100, (total_score / max_possible) * 100)

    # Weighted average
    confidence = int((activity_confidence * 0.4) + (score_confidence * 0.6))

    return confidence


def draw_hud(frame, d):
    """Draw the heads-up display panel onto the frame."""
    h, w = frame.shape[:2]
    panel_w = 320
    score, status, color = d["score"], d["status"], d["color"]

    # ── JABUK JABUK (FLASHING BORDER) & DYNAMIC WAARNING ────────────
    flash_on = int(time.time() * 4) % 2 == 0
    active_warnings = []
    
    if d.get("mobile"): active_warnings.append("PHONE DETECTED")
    if d.get("multi_face"): active_warnings.append("MULTIPLE FACES DETECTED")
    if d.get("tab_switched"): active_warnings.append("EXAM TAB UNFOCUSED")
    if d.get("face_missing") or not d.get("face"): active_warnings.append("CANDIDATE ABSENT")
    if d.get("audio"): active_warnings.append("TALKING DETECTED")
    if "Extreme" in d["eye_dir"] or "Slight" in d["eye_dir"]: active_warnings.append("SUSPICIOUS EYE MOVEMENT")
    if d["head_mov"] in ["High", "Medium"]: active_warnings.append("SUSPICIOUS HEAD MOVEMENT")

    if status in ["SUSPICIOUS", "WARNING"]:
        if flash_on:
            overlay_color = (0, 0, 255) if status == "SUSPICIOUS" else (0, 255, 255) # Red vs Yellow
            bg = frame.copy()
            cv2.rectangle(bg, (0, 0), (w, h), overlay_color, 35) # Massive colored border
            cv2.addWeighted(bg, 0.7, frame, 0.3, 0, frame)
            
        if active_warnings:
            warn_text = f"ALERT: {active_warnings[0]}!"
            text_size = cv2.getTextSize(warn_text, cv2.FONT_HERSHEY_DUPLEX, 1.1, 2)[0]
            text_x = max(10, (w - panel_w - text_size[0]) // 2)
            
            # Draw text strictly with background padding
            cv2.rectangle(frame, (text_x - 10, 80 - text_size[1] - 10), (text_x + text_size[0] + 10, 80 + 10), (0, 0, 0), -1)
            text_color = (0, 0, 255) if status == "SUSPICIOUS" else (0, 255, 255)
            cv2.putText(frame, warn_text, (text_x, 80), cv2.FONT_HERSHEY_DUPLEX, 1.1, text_color, 2, cv2.LINE_AA)

    # ── SIDE PANEL UI ───────────────────────────────────────────────
    overlay = frame.copy()
    cv2.rectangle(overlay, (w - panel_w, 0), (w, h), (15, 15, 15), -1)
    
    # Top bar for Candidate Info
    cv2.rectangle(overlay, (0, 0), (w - panel_w, 40), (10, 10, 10), -1)
    
    cv2.addWeighted(overlay, 0.75, frame, 0.25, 0, frame)

    # 1. Candidate Info (Top Bar)
    if d.get("student_info"):
        cv2.putText(frame, d["student_info"], (15, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2, cv2.LINE_AA)

    # 2. Side Panel Metrics
    x_offset = w - panel_w + 20
    y_start = 40
    line_spacing = 35

    score, status, color = d["score"], d["status"], d["color"]

    # Title
    cv2.putText(frame, "EXAM METRICS", (x_offset, y_start), cv2.FONT_HERSHEY_DUPLEX, 0.7, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.line(frame, (x_offset, y_start + 10), (w - 20, y_start + 10), (100, 100, 100), 1)

    y_start += 45
    metrics = [
        ("Face", 'DETECTED' if d['face'] else 'NOT FOUND', (0,255,0) if d['face'] else (0,0,255)),
        ("Eye Focus", d['eye_dir'], (220, 220, 220)),
        ("Head Pose", d['head_mov'], (220, 220, 220)),
        ("Emotion", d['emotion'], (220, 220, 220)),
        ("Mobile", 'DETECTED!' if d['mobile'] else 'Clear', (0,0,255) if d['mobile'] else (0,255,0)),
        ("Audio", 'Talking!' if d['audio'] else 'Silent', (0,0,255) if d['audio'] else (0,255,0)),
        ("Tab Focus", 'SWITCHED!' if d.get('tab_switched') else 'Active', (0,0,255) if d.get('tab_switched') else (0,255,0)),
        ("Multi-Face", 'YES!' if d.get('multi_face') else 'No', (0,0,255) if d.get('multi_face') else (0,255,0)),
        ("Missing", 'YES!' if d.get('face_missing') else 'No', (0,0,255) if d.get('face_missing') else (0,255,0))
    ]

    for label, val, col in metrics:
        cv2.putText(frame, f"{label}:", (x_offset, y_start), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (180, 180, 180), 1, cv2.LINE_AA)
        cv2.putText(frame, val, (x_offset + 140, y_start), cv2.FONT_HERSHEY_SIMPLEX, 0.6, col, 1, cv2.LINE_AA)
        y_start += line_spacing

    # 3. Risk UI at the bottom of the side panel
    y_risk = h - 90
    cv2.line(frame, (x_offset, y_risk - 20), (w - 20, y_risk - 20), (100, 100, 100), 1)
    cv2.putText(frame, f"STATUS: {status}", (x_offset, y_risk), cv2.FONT_HERSHEY_DUPLEX, 0.6, color, 1, cv2.LINE_AA)
    
    # Progress Bar
    bar_x1, bar_x2 = x_offset, w - 20
    bar_y1, bar_y2 = y_risk + 20, y_risk + 40
    filled = int(bar_x1 + (score / 100) * (bar_x2 - bar_x1))
    
    cv2.rectangle(frame, (bar_x1, bar_y1), (bar_x2, bar_y2), (50, 50, 50), -1)
    cv2.rectangle(frame, (bar_x1, bar_y1), (filled,  bar_y2), color, -1)
    cv2.putText(frame, f"Risk: {score}%", (bar_x1 + 5, bar_y2 - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1, cv2.LINE_AA)

    return frame


def main():
    student_id = "UnknownID"
    student_name = "UnknownUser"
    student_info = ""
    if len(sys.argv) >= 3:
        student_id = sys.argv[1]
        student_name = sys.argv[2]
        student_info = f"Candidate: {student_name} (ID: {student_id})"

    # Create folder for student specific screenshots
    screenshot_dir = os.path.join("evidence", f"{student_id}_{student_name}")
    os.makedirs(screenshot_dir, exist_ok=True)

    cap = cv2.VideoCapture(0)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
    if not cap.isOpened():
        print("ERROR: Camera not found. Check your webcam connection.")
        return

    # Initialise all modules
    face_det   = FaceDetector()
    eye_track  = EyeTracker()
    head_pose  = HeadPoseDetector()
    mob_det    = MobileDetector()
    audio_mon  = AudioMonitor()
    emo_det    = EmotionDetector(run_every=30)
    risk_calc  = RiskCalculator()
    alert_sys  = AlertSystem(cooldown_sec=5)
    recorder   = EvidenceRecorder()
    win_mon    = WindowMonitor(grace_period_sec=5)

    audio_mon.start()

    log_data = []
    frame_n  = 0
    face_absence_frames = 0
    log_counter = 0
    last_save = time.time()
    log_path = os.path.join("logs", "session_log.json")
    
    # Create/initialize log file immediately
    with open(log_path, "w") as f:
        json.dump([], f)

    print("=" * 50)
    print("  AI Cheating Detection System  —  STARTED")
    print("  Press  Q  to quit")
    print("=" * 50)

    while True:
        ret, frame = cap.read()
        if not ret:
            print("Camera read failed.")
            break

        frame_n += 1
        h, w = frame.shape[:2]

        # ── Run all detection modules ──────────────────────────────────
        frame, face_detected, faces_list, face_landmarks, matrix = face_det.detect(frame)
        
        if not face_detected:
            face_absence_frames += 1
        else:
            face_absence_frames = 0
            
        face_missing = face_absence_frames > 20  # ~0.6 seconds of absence

        eye_dir, _              = eye_track.track(frame, face_landmarks)
        _, yaw, _, head_mov     = head_pose.detect(frame, matrix)
        frame, mobile_det       = mob_det.detect(frame)
        emotion, _              = emo_det.detect(frame)
        tab_switched, tab_title = win_mon.check_tab_switched()

        # ── IMMEDIATE TERMINATION ON TAB SWITCH ────────────────────────
        if tab_switched:
            print("\n" + "!" * 60)
            print("‼️ CRITICAL VIOLATION: ALT+TAB / WINDOW SWITCH DETECTED ‼️")
            print("Action: Terminating Exam Immediately.")
            print("!" * 60 + "\n")
            
            # Show a giant red termination screen for 3 seconds
            cv2.rectangle(frame, (0, 0), (w, h), (0, 0, 200), -1)
            text = "EXAM TERMINATED: TAB SWITCH DETECTED"
            text_size = cv2.getTextSize(text, cv2.FONT_HERSHEY_DUPLEX, 1.5, 3)[0]
            cv2.putText(frame, text, ((w - text_size[0]) // 2, h // 2), cv2.FONT_HERSHEY_DUPLEX, 1.5, (255, 255, 255), 3, cv2.LINE_AA)
            cv2.imshow("AI Cheating Detection System", frame)
            
            # Log termination event
            log_data.append({
                "time": time.strftime("%H:%M:%S"),
                "status": "TERMINATED",
                "reason": "TAB_SWITCH"
            })
            with open(log_path, "w") as f:
                json.dump(log_data, f, indent=2)
                
            cv2.waitKey(3000) # Freeze frame for 3 seconds before exiting
            break # Break main loop, effectively ejecting the student

        multi_face = len(faces_list) > 1 if faces_list else False

        # ── Collect scores ─────────────────────────────────────────────
        e_score = eye_track.get_score()
        h_score = head_pose.get_score()
        m_score = mob_det.get_score()
        a_score = audio_mon.get_score()
        em_score = emo_det.get_score()

        score, status, color = risk_calc.calculate(
            eye=e_score, head=h_score,
            mobile=m_score, audio=a_score, emotion=em_score,
            multi_face=multi_face, tab_switched=tab_switched,
            face_missing=face_missing
        )

        # ── Debug output every 30 frames ───────────────────────────────
        if frame_n % 30 == 0:
            confidence_pct = calculate_confidence(e_score, h_score, m_score, a_score, em_score)
            print(f"[F{frame_n}] Eye:{e_score} Head:{h_score} Mobile:{m_score} Audio:{a_score} Emotion:{em_score} → RISK:{score}% ({status}) CONF:{confidence_pct}%")

        # ── Alerts ────────────────────────────────────────────────────
        frame = alert_sys.trigger(frame, score, status)

        # ── Evidence recording ────────────────────────────────────────
        if status == "SUSPICIOUS" and not recorder.recording:
            recorder.start_recording((w, h))
        recorder.write(frame)

        # ── Advanced Risk Analysis ─────────────────────────────────────────────
        # Calculate confidence based on detection consistency
        confidence = calculate_confidence(e_score, h_score, m_score, a_score, em_score)

        # Enhanced logging with confidence
        log_entry = {
            "timestamp": time.time(),
            "frame": frame_n,
            "eye": eye_dir,
            "head": head_mov,
            "mobile": mobile_det,
            "audio": audio_mon.is_talking if hasattr(audio_mon, 'is_talking') else False,
            "emotion": emotion,
            "eye_score": e_score,
            "head_score": h_score,
            "mobile_score": m_score,
            "audio_score": a_score,
            "emotion_score": em_score,
            "total_score": score,
            "status": status,
            "confidence": confidence
        }
        hud_data = {
    "face":     face_detected,
    "face_missing": face_missing,
    "multi_face": multi_face,
    "tab_switched": tab_switched,
    "eye_dir":  eye_dir,
    "head_mov": head_mov,
    "mobile":   mobile_det,
    "audio":    audio_mon.is_talking if hasattr(audio_mon, 'is_talking') else False,
    "emotion":  emotion,
    "score":    score,
    "status":   status,
    "color":    color,
    "student_info": student_info
}
        frame = draw_hud(frame, hud_data)

        # ── Save latest frame for dashboard (CCTV streaming) ─────────────
        # Save every frame for continuous video feed
        try:
            # Keep full resolution for better quality
            small_frame = cv2.resize(frame, (960, 720))  # Larger for better quality
            # Save with better quality
            cv2.imwrite(os.path.join("logs", "latest_frame.jpg"), small_frame,
                       [cv2.IMWRITE_JPEG_QUALITY, 85])
        except Exception:
            pass

        # ── Logging & Screenshots (every 10 frames ≈ 0.33 sec) ─────────
        log_counter += 1
        if log_counter >= 10:
            # Save periodic candidate screenshot
            ts = time.strftime("%Y%m%d_%H%M%S")
            shot_path = os.path.join(screenshot_dir, f"{ts}_{frame_n}.jpg")
            try:
                # compress slightly to save disk space
                cv2.imwrite(shot_path, frame, [cv2.IMWRITE_JPEG_QUALITY, 75])
            except Exception:
                pass

            log_data.append({
                "time":    time.strftime("%H:%M:%S"),
                "score":   score,
                "status":  status,
                "eye":     eye_dir,
                "head":    head_mov,
                "mobile":  mobile_det,
                "emotion": emotion,
            })
            log_counter = 0

        # ── Save log file every 2 seconds ──────────────────────────────
        if time.time() - last_save > 2:
            try:
                with open(log_path, "w") as f:
                    json.dump(log_data, f, indent=2)
                last_save = time.time()
            except Exception as e:
                print(f"[LOG ERROR] {e}")

        cv2.imshow("AI Cheating Detection System", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    # ── Cleanup ───────────────────────────────────────────────────────
    audio_mon.stop()
    recorder.stop_recording()
    cap.release()
    cv2.destroyAllWindows()

    # ── Final save ─────────────────────────────────────────────────────
    with open(log_path, "w") as f:
        json.dump(log_data, f, indent=2)
    print(f"\n[LOG] Session saved → {log_path}  ({len(log_data)} entries)")


if __name__ == "__main__":
    main()
