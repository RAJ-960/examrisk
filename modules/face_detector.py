import cv2
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
import numpy as np

class FaceDetector:
    def __init__(self):
        # Initialize FaceLandmarker
        base_options = python.BaseOptions(model_asset_path='face_landmarker.task')
        options = vision.FaceLandmarkerOptions(
            base_options=base_options,
            output_face_blendshapes=False,
            output_facial_transformation_matrixes=True,
            num_faces=5)
        self.detector = vision.FaceLandmarker.create_from_options(options)

    def detect(self, frame):
        h, w = frame.shape[:2]
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
        
        try:
            result = self.detector.detect(mp_image)
            faces = []
            landmarks = None
            matrix = None
            
            if result.face_landmarks:
                for face_idx, lm_list in enumerate(result.face_landmarks):
                    # Get bounding box from landmarks
                    xs = [lm.x for lm in lm_list]
                    ys = [lm.y for lm in lm_list]
                    
                    x_min, x_max = min(xs), max(xs)
                    y_min, y_max = min(ys), max(ys)
                    
                    x = max(0, int(x_min * w))
                    y = max(0, int(y_min * h))
                    bw = int((x_max - x_min) * w)
                    bh = int((y_max - y_min) * h)
                    
                    faces.append((x, y, bw, bh))
                    cv2.rectangle(frame, (x, y), (x + bw, y + bh), (0, 255, 0), 2)
                    cv2.putText(frame, "Face", (x, y - 8),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 0), 1)

                landmarks = result.face_landmarks[0]
                if result.facial_transformation_matrixes:
                    matrix = result.facial_transformation_matrixes[0]
                
                return frame, True, faces, landmarks, matrix
        except Exception as e:
            print(f"[FaceDetector] error: {e}")
            pass
        
        return frame, False, [], None, None

    def close(self):
        self.detector.close()