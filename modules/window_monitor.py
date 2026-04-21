import ctypes
import time

class WindowMonitor:
    def __init__(self, grace_period_sec=5):
        self.grace_period = grace_period_sec
        self.start_time = time.time()
        self.exam_window_hwnd = None
        self.exam_window_title = None

    def get_active_window(self):
        try:
            # Use ctypes instead of win32gui to avoid pip dependency issues in virtual environments
            user32 = ctypes.windll.user32
            hwnd = user32.GetForegroundWindow()
            length = user32.GetWindowTextLengthW(hwnd)
            buf = ctypes.create_unicode_buffer(length + 1)
            user32.GetWindowTextW(hwnd, buf, length + 1)
            title = buf.value
            return hwnd, title
        except Exception:
            return None, None

    def check_tab_switched(self):
        current_time = time.time()
        hwnd, title = self.get_active_window()
        
        # During setup grace period, continuously lock onto whatever the active window is
        if current_time - self.start_time < self.grace_period:
            if hwnd and title:
                self.exam_window_hwnd = hwnd
                self.exam_window_title = title
            return False, "" # No penalty during setup

        if not self.exam_window_hwnd:
            return False, ""
            
        # After grace period, if active window is not the exam window, they switched!
        # Ignore empty handles
        if hwnd and hwnd != self.exam_window_hwnd:
            return True, title
            
        return False, ""
