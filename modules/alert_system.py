import cv2
import time
import threading


class AlertSystem:
    def __init__(self, cooldown_sec=5):
        self.cooldown   = cooldown_sec
        self.last_alert = 0

    def trigger(self, frame, score, status):
        now = time.time()
        if now - self.last_alert < self.cooldown:
            return frame

        if status == "SUSPICIOUS":
            self.last_alert = now

            # Red flash overlay
            overlay = frame.copy()
            cv2.rectangle(overlay, (0, 0),
                          (frame.shape[1], frame.shape[0]), (0, 0, 255), -1)
            cv2.addWeighted(overlay, 0.18, frame, 0.82, 0, frame)

            cv2.putText(
                frame,
                f"!! ALERT: CHEATING DETECTED  ({score}%) !!",
                (20, frame.shape[0] - 20),
                cv2.FONT_HERSHEY_DUPLEX, 0.85, (0, 0, 255), 2
            )

            # Audible beep (Windows only; silent fallback on other OS)
            threading.Thread(target=self._beep, daemon=True).start()

        elif status == "WARNING":
            cv2.putText(
                frame,
                f"WARNING: Suspicious behaviour  ({score}%)",
                (20, frame.shape[0] - 20),
                cv2.FONT_HERSHEY_SIMPLEX, 0.75, (0, 165, 255), 2
            )

        return frame

    @staticmethod
    def _beep():
        try:
            import winsound
            winsound.Beep(1000, 500)
        except Exception:
            print("\a")   # terminal bell fallback
