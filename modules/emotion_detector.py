import cv2
import threading

class EmotionDetector:
    """
    Emotion detection using DeepFace.
    Imported lazily — system works without it (score stays 0).
    Runs asynchronously to avoid blocking and causing camera lag.
    """

    SUSPICIOUS_EMOTIONS = {"fear", "surprise", "disgust"}

    def __init__(self, run_every=30):
        self.run_every   = run_every   # analyse every N frames
        self.frame_count = 0
        self.last_emotion = "neutral"
        self.score        = 0
        self._available   = False
        self.is_processing = False
        self.lock = threading.Lock()

        try:
            from deepface import DeepFace  # noqa: F401
            self._available = True
            print("[EmotionDetector] DeepFace loaded successfully.")
        except ImportError:
            print("[EmotionDetector] deepface not found — emotion detection disabled.")

    def _process_frame(self, rgb):
        try:
            from deepface import DeepFace
            results = DeepFace.analyze(
                rgb, actions=["emotion"],
                enforce_detection=False, silent=True
            )
            if results:
                with self.lock:
                    self.last_emotion = results[0]["dominant_emotion"]
                    self.score = 10 if self.last_emotion in self.SUSPICIOUS_EMOTIONS else 0
        except Exception:
            pass
        finally:
            with self.lock:
                self.is_processing = False

    def detect(self, frame):
        self.frame_count += 1
        with self.lock:
            if not self._available or self.is_processing or self.frame_count % self.run_every != 0:
                pass # Just return whatever last values were
            else:
                self.is_processing = True
                rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                t = threading.Thread(target=self._process_frame, args=(rgb,))
                t.daemon = True
                t.start()

        with self.lock:
            return self.last_emotion, self.score

    def get_score(self):
        return self.score
