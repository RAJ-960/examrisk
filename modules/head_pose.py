# import cv2
# import numpy as np


# class HeadPoseDetector:
#     def __init__(self):
#         # Load face detector
#         self.face_cascade = cv2.CascadeClassifier(
#             cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
#         )
#         self.yaw_history = []
#         self.prev_w = None
#         self.prev_h = None
#         self.stability_frames = 0
#         self.last_movement = "Normal"

#     def detect(self, frame):
#         h, w = frame.shape[:2]
#         gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
#         pitch = yaw = roll = 0.0
#         movement = "Normal"

#         # Detect face
#         faces = self.face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(50, 50))
        
#         if len(faces) > 0:
#             (fx, fy, fw, fh) = faces[0]
            
#             # Calculate face position relative to frame center
#             face_center_x = fx + fw / 2
#             frame_center_x = w / 2
            
#             # Horizontal deviation (yaw) - how much head is turned left/right
#             horizontal_offset = (face_center_x - frame_center_x) / (w / 2)
#             yaw = horizontal_offset * 35  # Scale to degrees
            
#             # Vertical tilt (pitch)
#             face_center_y = fy + fh / 2
#             frame_center_y = h / 2
#             vertical_offset = (face_center_y - frame_center_y) / (h / 2)
#             pitch = vertical_offset * 25
            
#             # Estimate roll from face aspect ratio
#             aspect_ratio = fw / fh
#             if aspect_ratio < 0.75:
#                 roll = 20
#             elif aspect_ratio > 1.3:
#                 roll = -20
#             else:
#                 roll = 0
            
#             # Track yaw changes
#             self.yaw_history.append(abs(yaw))
#             if len(self.yaw_history) > 60:
#                 self.yaw_history.pop(0)

#             # Classify movement (very low thresholds for max sensitivity)
#             if abs(yaw) > 10:  # Lowered from 15 for faster detection
#                 movement = "High"
#             elif abs(yaw) > 5:  # Lowered from 8
#                 movement = "Medium"
#             else:
#                 movement = "Normal"

#         return pitch, yaw, roll, movement

#     def get_score(self):
#         if not self.yaw_history:
#             return 0
#         avg = np.mean(self.yaw_history)
#         # Much more aggressive scoring for head movement
#         return min(60, max(0, int((avg - 2) * 3.5)))  # Max 60 for strong impact




import cv2
import numpy as np
import math


class HeadPoseDetector:
    def __init__(self):
        # Store (abs_yaw, delta_yaw) per frame
        self.yaw_history = []       # absolute yaw values
        self.delta_history = []     # frame-to-frame yaw changes
        self.HISTORY_LEN = 20       # Reduced from 60 to act faster
        self.prev_yaw = None

    def detect(self, frame, matrix=None):
        pitch = yaw = roll = 0.0
        movement = "Normal"

        if matrix is not None:
            # The transformation matrix is 4x4. The top-left 3x3 is the rotation matrix.
            R = matrix[:3, :3]
            
            # Decompose rotation matrix into Euler angles
            sy = math.sqrt(R[0,0] * R[0,0] + R[1,0] * R[1,0])
            singular = sy < 1e-6
            if not singular:
                x = math.atan2(R[2,1], R[2,2])
                y = math.atan2(-R[2,0], sy)
                z = math.atan2(R[1,0], R[0,0])
            else:
                x = math.atan2(-R[1,2], R[1,1])
                y = math.atan2(-R[2,0], sy)
                z = 0
            
            pitch = x * 180 / math.pi
            yaw   = y * 180 / math.pi
            roll  = z * 180 / math.pi

            # --- Delta yaw (sudden movement detector) ---
            delta = 0.0
            if self.prev_yaw is not None:
                delta = abs(yaw - self.prev_yaw)
            self.prev_yaw = yaw

            # Store both signals
            self.yaw_history.append(abs(yaw))
            self.delta_history.append(delta)
            if len(self.yaw_history) > self.HISTORY_LEN:
                self.yaw_history.pop(0)
            if len(self.delta_history) > self.HISTORY_LEN:
                self.delta_history.pop(0)

            # --- Classify movement ---
            if abs(yaw) > 10 or delta > 7:
                movement = "High"
            elif abs(yaw) > 5 or delta > 4:
                movement = "Medium"
            else:
                movement = "Normal"

        else:
            # Face lost — reset prev so delta doesn't spike on re-entry
            self.prev_yaw = None
            if len(self.yaw_history) > 0:
                # decay the score gently instead of dropping to zero immediately
                self.yaw_history.pop(0)
            if len(self.delta_history) > 0:
                self.delta_history.pop(0)

        return pitch, yaw, roll, movement

    def get_score(self):
        """
        Combines two signals:
          1. Average absolute yaw over recent history (sustained off-center)
          2. Average delta yaw (how much the head is moving around)
        Returns 0-50.
        """
        if not self.yaw_history:
            return 0
            
        # INSTANT SPIKE logic
        recent_yaw = [y for y in self.yaw_history[-5:]]
        if recent_yaw and max(recent_yaw) > 12: # if turned head by 12 degrees
            return 50 # Instant spike
            
        recent_delta = [d for d in self.delta_history[-5:]]
        if recent_delta and max(recent_delta) > 10: # rapid movement
            return 50 # Instant spike

        avg_yaw = float(np.mean(self.yaw_history))
        avg_delta = float(np.mean(self.delta_history)) if self.delta_history else 0.0

        # Signal 1: sustained off-center head position
        sustained_score = min(50, max(0, int(avg_yaw * 3.5)))

        # Signal 2: frequent head movements
        motion_score = min(50, max(0, int(avg_delta * 4.5)))

        # Combine (take the higher of the two, capped at 50)
        combined = max(sustained_score, motion_score)
        return min(50, combined)

