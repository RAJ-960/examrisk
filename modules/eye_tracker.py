# import cv2
# import numpy as np


# class EyeTracker:
#     def __init__(self):
#         self.face_cascade = cv2.CascadeClassifier(
#             cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
#         )
#         self.eye_cascade = cv2.CascadeClassifier(
#             cv2.data.haarcascades + 'haarcascade_eye.xml'
#         )
#         self.history = []
#         self.prev_direction = "Center"
#         self.stability_counter = 0  # For stable detection

#     def track(self, frame):
#         h, w = frame.shape[:2]
#         gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        
#         # Detect face
#         faces = self.face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(80, 80))
#         direction = "Center"
#         eye_score = 0
        
#         if len(faces) > 0:
#             (fx, fy, fw, fh) = faces[0]
            
#             # Define regions for left and right eye in face
#             # Top half of face
#             eye_region_top = gray[fy + int(fh*0.25):fy + int(fh*0.55), fx:fx + fw]
            
#             # Detect eyes
#             eyes = self.eye_cascade.detectMultiScale(
#                 eye_region_top,
#                 scaleFactor=1.1,
#                 minNeighbors=4,
#                 minSize=(20, 20)
#             )
            
#             if len(eyes) >= 1:
#                 # Get eye positions
#                 eye_x_positions = []
#                 for (ex, ey, ew, eh) in eyes[:2]:
#                     # Convert to face-relative coordinates
#                     center_x = (ex + ew / 2) / fw
#                     eye_x_positions.append(center_x)
                
#                 if len(eye_x_positions) > 0:
#                     avg_eye_x = np.mean(eye_x_positions)
                    
#                     # More sensitive thresholds - STRONG impact
#                     if avg_eye_x < 0.40:
#                         direction = "Left"
#                         eye_score = 40  # High score for eye movement
#                     elif avg_eye_x > 0.60:
#                         direction = "Right"
#                         eye_score = 40
#                     else:
#                         direction = "Center"
#                         eye_score = 0
#             else:
#                 # No eyes detected - assign higher score (suspicious)
#                 eye_score = 30
        
#         self.history.append(direction)
#         if len(self.history) > 60:
#             self.history.pop(0)
        
#         return direction, eye_score

#     def get_score(self):
#         if not self.history:
#             return 0
#         suspicious = self.history.count("Left") + self.history.count("Right")
#         return min(50, int((suspicious / len(self.history)) * 50))












import numpy as np
import math


class EyeTracker:
    def __init__(self):
        # Each entry: (direction_str, raw_score)
        self.history = []
        self.HISTORY_LEN = 20  # Reduced from 60 to 20 for instant reaction

    def track(self, frame, landmarks=None):
        direction = "Center"
        eye_score = 0

        if landmarks is not None and len(landmarks) >= 474:
            def dist(p1, p2):
                return math.sqrt((p1.x - p2.x)**2 + (p1.y - p2.y)**2)
                
            left_eye_outer = landmarks[33]
            left_eye_inner = landmarks[133]
            left_iris = landmarks[468]
            
            right_eye_inner = landmarks[362]
            right_eye_outer = landmarks[263]
            right_iris = landmarks[473]

            left_width = dist(left_eye_outer, left_eye_inner)
            left_iris_pos = dist(left_eye_outer, left_iris)
            left_ratio = left_iris_pos / left_width if left_width > 0 else 0.5
            
            right_width = dist(right_eye_inner, right_eye_outer)
            right_iris_pos = dist(right_eye_inner, right_iris)
            right_ratio = right_iris_pos / right_width if right_width > 0 else 0.5

            avg_ratio = (left_ratio + right_ratio) / 2.0

            # Extremely tight thresholds for maximum sensitivity
            # if avg_ratio < 0.46:
            #     direction = "Right"
            #     eye_score = 50   # Max penalty immediately
            # elif avg_ratio > 0.54:
            #     direction = "Left"
            #     eye_score = 50   # Max penalty immediately
            # else:
            #     direction = "Center"
            #     eye_score = 0
            if avg_ratio < 0.40:
                direction = "Extreme Right"
                eye_score = 80

            elif avg_ratio > 0.60:
                direction = "Extreme Left"
                eye_score = 80

            elif avg_ratio < 0.46:
                direction = "Slight Right"
                eye_score = 5

            elif avg_ratio > 0.54:
                direction = "Slight Left"
                eye_score = 5

            elif avg_ratio == 0:
                direction = "Center"
                eye_score = 0
        else:
            # Eyes not detected while face is present = suspicious
            direction = "Hidden"
            eye_score = 30

        self.history.append((direction, eye_score))
        if len(self.history) > self.HISTORY_LEN:
            self.history.pop(0)

        return direction, eye_score

    def get_score(self):
        """
        Takes max of recent frames to instantly spike risk,
        while maintaining some brief memory.
        Returns 0-50.
        """
        if not self.history:
            return 0
        
        # If looked away in any of the last 5 frames, return 50 immediately
        recent_scores = [score for _, score in self.history[-5:]]
        if recent_scores and max(recent_scores) == 50:
            return 50
            
        n = len(self.history)
        total_weight = 0.0
        weighted_score = 0.0

        for i, (direction, raw) in enumerate(self.history):
            weight = 0.5 + (i / max(n - 1, 1))
            total_weight += weight
            weighted_score += weight * raw

        if total_weight == 0:
            return 0

        val = int(weighted_score / total_weight)
        return min(50, val)
