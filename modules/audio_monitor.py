import threading
import numpy as np


class AudioMonitor:
    """
    Microphone-based audio monitor.
    PyAudio is imported lazily so the rest of the system works even
    if PyAudio is not installed (audio score stays 0 in that case).
    """

    def __init__(self, threshold=500):
        self.threshold  = threshold
        self.is_talking = False
        self.score      = 0
        self._running   = False
        self._thread    = None
        self._available = False

        try:
            import pyaudio  # noqa: F401
            self._available = True
        except ImportError:
            print("[AudioMonitor] pyaudio not found — audio monitoring disabled.")
            print("[AudioMonitor] Install: pip install pyaudio  (or pipwin install pyaudio on Windows)")

    def _listen(self):
        import pyaudio
        p      = pyaudio.PyAudio()
        stream = p.open(format=pyaudio.paInt16, channels=1,
                        rate=16000, input=True, frames_per_buffer=1024)
        talk_count = 0
        total      = 0

        while self._running:
            raw   = stream.read(1024, exception_on_overflow=False)
            data  = np.frombuffer(raw, dtype=np.int16)
            level = np.abs(data).mean()
            total += 1
            if level > self.threshold:
                self.is_talking = True
                talk_count += 1
            else:
                self.is_talking = False
            if total > 0:
                self.score = min(20, int((talk_count / total) * 20))

        stream.stop_stream()
        stream.close()
        p.terminate()

    def start(self):
        if not self._available:
            return
        self._running = True
        self._thread  = threading.Thread(target=self._listen, daemon=True)
        self._thread.start()

    def stop(self):
        self._running = False

    def get_score(self):
        return self.score
