import cv2
import os
import time


class EvidenceRecorder:
    def __init__(self, output_dir="evidence"):
        os.makedirs(output_dir, exist_ok=True)
        self.output_dir = output_dir
        self.writer     = None
        self.recording  = False
        self.start_time = 0
        self.clip_dur   = 10   # seconds per clip

    def start_recording(self, frame_size, fps=20):
        if self.recording:
            return
        ts   = time.strftime("%Y%m%d_%H%M%S")
        path = os.path.join(self.output_dir, f"evidence_{ts}.avi")
        fourcc        = cv2.VideoWriter_fourcc(*"XVID")
        self.writer   = cv2.VideoWriter(path, fourcc, fps, frame_size)
        self.recording  = True
        self.start_time = time.time()
        print(f"[RECORDER] Started: {path}")

    def write(self, frame):
        if not self.recording or self.writer is None:
            return
        self.writer.write(frame)
        if time.time() - self.start_time >= self.clip_dur:
            self.stop_recording()

    def stop_recording(self):
        if self.writer:
            self.writer.release()
        self.writer    = None
        self.recording = False
        print("[RECORDER] Clip saved.")
