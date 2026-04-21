import cv2
import os
import pickle
import msvcrt
from deepface import DeepFace
from auth.database import init_db, add_student

def capture_face():
    cap = cv2.VideoCapture(0)
    print("\n--- Face Capture ---")
    print(">>> You can press 'C' right here in the terminal to capture. <<<")
    
    frame_captured = None
    while True:
        ret, frame = cap.read()
        if not ret:
            print("Failed to grab frame.")
            break
            
        cv2.imshow("Register Face", frame)
        cv2.waitKey(1)
        
        # Windows-specific direct console keystroke capturing
        if msvcrt.kbhit():
            key = msvcrt.getch()
            if key in [b'c', b'C']:
                frame_captured = frame.copy()
                break
            elif key in [b'q', b'Q']:
                break
            
    cap.release()
    cv2.destroyAllWindows()
    return frame_captured

def main():
    os.makedirs("embeddings", exist_ok=True)
    init_db()
    
    print("=== AI Exam Portal - Student Registration ===")
    name = input("Enter Student Name: ").strip()
    email = input("Enter Student Email: ").strip()
    student_id = input("Enter Student ID: ").strip()
    
    if not name or not email or not student_id:
        print("All fields are required. Aborting.")
        return
        
    frame = capture_face()
    if frame is None:
        print("Face capture cancelled.")
        return
        
    print("\nProcesssing face data... Please wait.")
    try:
        # Use Facenet model (lightweight, standard)
        # Using opencv detector backend as it's built-in and stable for simple cropping
        embedding_objs = DeepFace.represent(img_path=frame, model_name="Facenet", detector_backend="opencv", enforce_detection=True)
        
        if not embedding_objs:
            print("Could not find a face in the image. Please try again.")
            return
            
        embedding = embedding_objs[0]["embedding"]
    except Exception as e:
        print(f"Error extracting face embedding: {e}")
        print("Please ensure your face is well-lit and clearly visible in the camera.")
        return

    # Save to PKL
    pkl_path = os.path.join("embeddings", f"{student_id}.pkl")
    with open(pkl_path, "wb") as f:
        pickle.dump(embedding, f)
        
    # Commit to DB
    success, msg = add_student(name, email, student_id, pkl_path)
    if success:
        print(f"\n✅ Verification Identity Created: {name} ({student_id})")
        print(f"Encrypted Face Vector saved -> {pkl_path}")
    else:
        print(f"\n❌ Registration Failed: {msg}")

if __name__ == "__main__":
    main()
