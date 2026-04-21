class RiskCalculator:
    """
    Aggregates scores from all modules into a single risk percentage.

    Max raw scores:
        Eye Tracking  → 50
        Head Pose     → 50
        Mobile Phone  → 40
        Audio         → 20
        Emotion       → 10
        Total max     = 140  → normalised to 100 %
    """

    MAX_RAW = 180

    def calculate(self, eye=0, head=0, mobile=0, audio=0, emotion=0, multi_face=False, tab_switched=False, face_missing=False):
        raw   = eye + head + mobile + audio + emotion
        score = min(100, int((raw / self.MAX_RAW) * 100))

        # Override for high-severity violations (Phone usage, clear head/eye deviations, absence)
        if face_missing:
            score = max(score, 90)  # Instantly High Risk if missing for too long
        if mobile >= 40:
            score = max(score, 85)  # Instantly Suspicious
        elif mobile >= 25:
            score = max(score, 60)  # Instantly Warning
            
        if eye >= 45 or head >= 45:
            score = max(score, 80)  # Instantly Suspicious for sharp gazes
        elif eye >= 30 or head >= 30:
            score = max(score, 60)  # Instantly Warning for moderate gazes

        if tab_switched:
            score = max(score, 80)  # Instantly Suspicious

        if multi_face:
            score = max(score, 95)  # Critical violation

        if score >= 70:
            status = "SUSPICIOUS"
            color  = (0, 0, 255)       # Red  (BGR)
        elif score >= 40:
            status = "WARNING"
            color  = (0, 165, 255)     # Orange
        else:
            status = "NORMAL"
            color  = (0, 200, 0)       # Green

        return score, status, color
