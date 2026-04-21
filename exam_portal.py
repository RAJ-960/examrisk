import cv2
import os
import pickle
import subprocess
import msvcrt
import numpy as np
from scipy.spatial.distance import cosine
from deepface import DeepFace
from auth.database import get_student, init_db

def auto_verify_face(name, stored_embedding):
    cap = cv2.VideoCapture(0)
    print(f"\n--- Automatic Identity Verification: {name} ---")
    print(">>> Scanning your face automatically... Please look directly at the camera! <<<")
    
    VERIFICATION_THRESHOLD = 0.40
    attempts = 0
    max_attempts = 40  # ~4 seconds of scanning
    
    match_distance = None
    
    while attempts < max_attempts:
        ret, frame = cap.read()
        if not ret:
            print("Camera error. Could not grab frame.")
            break
            
        cv2.imshow("Exam Portal Checkout", frame)
        cv2.waitKey(100)  # Delay between scans (10Hz)
        
        # Escape hatch
        if msvcrt.kbhit():
            key = msvcrt.getch()
            if key in [b'q', b'Q']:
                print("\nVerification cancelled.")
                break
                
        try:
            # Silently scan for face. enforce_detection=True throws an error if missing.
            embedding_objs = DeepFace.represent(img_path=frame, model_name="Facenet", detector_backend="opencv", enforce_detection=True)
            if embedding_objs:
                live_embedding = embedding_objs[0]["embedding"]
                distance = calculate_cosine_distance(stored_embedding, live_embedding)
                if distance <= VERIFICATION_THRESHOLD:
                    match_distance = distance
                    break
        except Exception:
            # Face not detected in this frame, ignore and continue
            pass
            
        attempts += 1
            
    cap.release()
    cv2.destroyAllWindows()
    return match_distance

def calculate_cosine_distance(source_emb, target_emb):
    return cosine(source_emb, target_emb)

def main():
    init_db()  # Auto-initialize database to prevent crash on first run
    
    print("===========================================")
    print("    SECURE EXAM PORTAL - GATEWAY DOOR      ")
    print("===========================================")
    
    identifier = input("Enter your registered Email or Student ID: ").strip()
    
    student = get_student(identifier)
    if not student:
        print("\n❌ ACCESS DENIED: Identity not found in database.")
        print("Please contact administration or register first.")
        return
        
    print(f"\nWelcome back, {student['name']}.")
    
    pkl_path = student['embedding_path']
    if not os.path.exists(pkl_path):
        print("\n❌ SERVER ERROR: Biometric data file missing.")
        return
        
    # Load stored 1D embedding
    with open(pkl_path, "rb") as f:
        stored_embedding = pickle.load(f)
        
    # Perform automated scanning
    distance = auto_verify_face(student['name'], stored_embedding)
    
    if distance is None:
        print("\n❌ MATCH FAILED! Face geometry does not match registered profile or camera timed out.")
        print("Exam access permanently blocked.")
        return
    
    VERIFICATION_THRESHOLD = 0.40
    
    if distance <= VERIFICATION_THRESHOLD:
        print(f"\n✅ IDENTITY CONFIRMED (Match precision: {1 - distance:.2%})")
        print("\nLaunching Exam Detection Suite... Good luck!")
        print("--------------------------------------------------\n")
        
        # Execute the original, unharmed project codebase autonomously.
        # We pass the ID and Name as arguments to main.py
        subprocess.run(["python", "main.py", str(student["student_id"]), str(student["name"])])

if __name__ == "__main__":
    main()
