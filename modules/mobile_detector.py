import cv2
import threading
from ultralytics import YOLO


class MobileDetector:
    PHONE_CLASS_ID = 67   # COCO dataset class 67 = cell phone

    def __init__(self, run_every=5):
        # YOLOv8 nano — lightweight, auto-downloads on first run (~6 MB)
        self.model = YOLO("yolov8n.pt")
        self.detected_history = []
        self.confidence_threshold = 0.45  # Lowered from 0.65 to catch partially obscured phones
        self.consecutive_detections = 0   # Track consecutive detections
        self.run_every = run_every
        self.frame_count = 0
        self.last_detected = False
        self.last_boxes = []
        self.is_processing = False
        self.lock = threading.Lock()

    def _process_frame(self, frame_copy):
        try:
            results  = self.model(frame_copy, verbose=False, conf=self.confidence_threshold)
            
            new_detected = False
            new_boxes = []

            for r in results:
                for box in r.boxes:
                    cls = int(box.cls[0])
                    conf = float(box.conf[0])
                    if cls == self.PHONE_CLASS_ID and conf > self.confidence_threshold:
                        new_detected = True
                        x1, y1, x2, y2 = map(int, box.xyxy[0])
                        new_boxes.append((x1, y1, x2, y2, conf))

            with self.lock:
                self.last_detected = new_detected
                self.last_boxes = new_boxes
                
                # Track consecutive detections for stability
                if self.last_detected:
                    self.consecutive_detections += 1
                else:
                    self.consecutive_detections = max(0, self.consecutive_detections - 1)

                self.detected_history.append(self.last_detected)
                if len(self.detected_history) > 15:  # Longer history
                    self.detected_history.pop(0)
        except Exception as e:
            print(f"[MobileDetector] error: {e}")
        finally:
            with self.lock:
                self.is_processing = False

    def detect(self, frame):
        self.frame_count += 1
        
        with self.lock:
            do_process = (self.frame_count % self.run_every == 0) and not self.is_processing

            if do_process:
                self.is_processing = True
                frame_copy = frame.copy()
                t = threading.Thread(target=self._process_frame, args=(frame_copy,))
                t.daemon = True
                t.start()
            
            # Copy boxes so we don't hold the lock while drawing
            boxes_to_draw = list(self.last_boxes)
            detected_status = self.last_detected

        # Draw the last known boxes on the frame
        for x1, y1, x2, y2, conf in boxes_to_draw:
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
            cv2.putText(frame, f"PHONE! ({conf:.2f})",
                        (x1, y1 - 15),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)

        return frame, detected_status

    def get_score(self):
        with self.lock:
            # Instant HIGH RISK as soon as a phone is seen
            if self.last_detected:
                return 50
                
            # Keep risk elevated briefly if detected very recently to prevent rapid flickering
            recent = self.detected_history[-3:] if self.detected_history else []
            if any(recent):
                return 40

        return 0
