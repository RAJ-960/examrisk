from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, UploadFile, File, Form
from typing import Optional
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import cv2
import numpy as np
import base64
import os
import pickle
import time
from scipy.spatial.distance import cosine
from deepface import DeepFace
import asyncio
import json

from auth.database import (
    init_db, add_user, get_user,
    create_exam, publish_exam, add_question, get_exams, get_questions,
    create_attempt, submit_answer, evaluate_exam, get_exam_results, get_student_result,
    get_all_users, update_user_status, get_all_exams_admin, get_all_attempts_admin,
    check_existing_attempt, delete_attempt, create_excel_upload, get_pending_uploads,
    get_teacher_uploads, update_upload_status, get_upload_details, bulk_insert_questions, rollback_exam_to_draft
)

# Import detection modules for the Websocket Exam Engine
from modules.face_detector    import FaceDetector
from modules.eye_tracker      import EyeTracker
from modules.head_pose        import HeadPoseDetector
from modules.emotion_detector import EmotionDetector
from modules.risk_calculator  import RiskCalculator

# Mobile, audio and window monitor usually rely on local OS processes. 
# We disable window_mon / audio_mon over websocket since the browser has to handle that via JS events,
# or we stub them to not crash.
from modules.mobile_detector  import MobileDetector

app = FastAPI(title="ExamRisk AI Core API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database
init_db()

# --- Pydantic Models ---
class RegisterRequest(BaseModel):
    name: str
    email: str
    student_id: str
    image_base64: str  # Base64 string from browser
    role: str = "student"

class LoginRequest(BaseModel):
    student_id: str
    image_base64: str

class AdminLoginRequest(BaseModel):
    email: str
    password: str

# MCQ Exam Models
class ExamCreateRequest(BaseModel):
    title: str
    duration_minutes: int
    start_time: str
    created_by: str

class QuestionAddRequest(BaseModel):
    text: str
    opt_a: str
    opt_b: str
    opt_c: str
    opt_d: str
    answer: str

class AnswerSubmitRequest(BaseModel):
    attempt_id: int
    question_id: int
    selected_option: str

class ExamSubmitRequest(BaseModel):
    attempt_id: int
    ai_risk_score: int
    recording_path: str = ""

# --- Helper Methods ---
def b64_to_frame(b64_str):
    try:
        if "," in b64_str:
            b64_str = b64_str.split(",")[1]
        nparr = np.frombuffer(base64.b64decode(b64_str), np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return frame
    except Exception as e:
        print(f"Error decoding image: {e}")
        return None

# --- REST Endpoints ---

@app.post("/api/register")
async def register_student(data: RegisterRequest):
    frame = b64_to_frame(data.image_base64)
    if frame is None:
        raise HTTPException(status_code=400, detail="Invalid camera frame.")
        
    try:
        enforce = True
        embedding_objs = DeepFace.represent(img_path=frame, model_name="Facenet", detector_backend="opencv", enforce_detection=enforce)
        
        if not embedding_objs:
            raise HTTPException(status_code=400, detail="Cannot find a bright, clear face.")
            
        embedding = embedding_objs[0]["embedding"]
        
        os.makedirs("embeddings", exist_ok=True)
        filename = f"{data.student_id}.pkl"
        filepath = os.path.join("embeddings", filename)
        
        with open(filepath, "wb") as f:
            pickle.load(f) if os.path.getsize(filepath) > 0 else None # Check if exists, not strictly needed
        
        with open(filepath, "wb") as f:
            pickle.dump(embedding, f)
            
        # Write to SQLite
        success, msg = add_user(data.name, data.email, data.student_id, filepath, data.role, "pending")
        if not success:
            raise HTTPException(status_code=400, detail="Registration Failed: " + msg)
            
        return {"status": "success", "message": f"Biometric data secured for {data.name}. Account is marked as Pending."}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")

@app.post("/api/login")
async def login_student(data: LoginRequest):
    student = get_user(data.student_id)
    if not student:
        raise HTTPException(status_code=404, detail="Student Identity not found.")
        
    if student["status"] != "approved":
        raise HTTPException(status_code=403, detail="Account Pending Approval. Please wait for Admin to approve your registration.")
        
    pkl_path = student["embedding_path"]
    if not os.path.exists(pkl_path):
        raise HTTPException(status_code=500, detail="Server Error: Biometric file missing.")
        
    with open(pkl_path, "rb") as f:
        stored_emb = pickle.load(f)
        
    frame = b64_to_frame(data.image_base64)
    if frame is None:
        raise HTTPException(status_code=400, detail="Invalid camera frame.")
        
    try:
        embedding_objs = DeepFace.represent(img_path=frame, model_name="Facenet", detector_backend="opencv", enforce_detection=True)
        if not embedding_objs:
            raise HTTPException(status_code=400, detail="No face detected in live feed.")
            
        live_emb = embedding_objs[0]["embedding"]
        dist = cosine(stored_emb, live_emb)
        
        if dist <= 0.40:
            return {"status": "success", "token": f"EXAM_SESSION_{data.student_id}", "name": student["name"], "role": student["role"], "match_precision": 1 - dist}
        else:
            raise HTTPException(status_code=401, detail="Biometric Match Failed! Contact Proctor.")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed biometric scan: {str(e)}")

@app.get("/api/teacher/verify/{instructor_id}")
async def verify_teacher(instructor_id: str):
    student = get_user(instructor_id)
    if student and student["role"] == "teacher" and student["status"] == "approved":
        return {"status": "success", "message": "Instructor Verified"}
    else:
        raise HTTPException(status_code=403, detail="Invalid Instructor ID, Missing Privileges, or Account Pending")

# --- ADMIN API ---

@app.post("/api/admin/login")
async def admin_login(data: AdminLoginRequest):
    user = get_user(data.email)
    if user and user["role"] == "admin" and user["password"] == data.password:
        return {"status": "success", "token": f"EXAM_SESSION_ADMIN_{user['student_id']}", "name": user["name"], "role": "admin"}
    raise HTTPException(status_code=401, detail="Invalid admin credentials")

@app.get("/api/admin/pending-users")
def get_pending_users():
    return get_all_users(status="pending")

@app.get("/api/admin/approved-users")
def get_approved_users():
    return get_all_users(status="approved")

@app.post("/api/admin/approve-user/{user_id}")
def approve_user(user_id: int):
    update_user_status(user_id, "approved")
    return {"status": "success"}

@app.post("/api/admin/reject-user/{user_id}")
def reject_user(user_id: int):
    update_user_status(user_id, "rejected")
    return {"status": "success"}

@app.get("/api/admin/all-students")
def get_all_students_admin():
    return get_all_users(role="student")

@app.get("/api/admin/all-teachers")
def get_all_teachers_admin():
    return get_all_users(role="teacher")

@app.get("/api/admin/all-exams")
def api_get_all_exams_admin():
    return get_all_exams_admin()

@app.get("/api/admin/student-results/{student_id}")
def api_get_student_results_admin(student_id: str):
    attempts = get_all_attempts_admin()
    return [a for a in attempts if a["student_id"] == student_id]

@app.get("/api/admin/risk-logs")
def api_get_risk_logs():
    return get_all_attempts_admin()

@app.delete("/api/admin/reset-attempt/{attempt_id}")
def api_reset_attempt(attempt_id: int):
    delete_attempt(attempt_id)
    return {"status": "success"}

@app.get("/api/admin/pending-uploads")
def api_get_pending_uploads():
    return get_pending_uploads()

@app.post("/api/admin/approve-upload/{upload_id}")
def api_approve_upload(upload_id: int):
    import pandas as pd
    req = get_upload_details(upload_id)
    if not req:
        raise HTTPException(status_code=404, detail="Upload request not found")
        
    try:
        df = pd.read_excel(req["file_path"])
        req_cols = ["question_text", "option_a", "option_b", "option_c", "option_d", "correct_answer"]
        for col in req_cols:
            if col not in df.columns:
                raise ValueError(f"Missing required column: {col}")
                
        questions_to_insert = []
        for index, row in df.iterrows():
            if pd.isna(row["question_text"]):
                raise ValueError(f"Row {index+2}: missing question_text")
            
            for o in ["option_a", "option_b", "option_c", "option_d"]:
                if pd.isna(row[o]):
                    raise ValueError(f"Row {index+2}: missing {o}")
            
            ans = str(row["correct_answer"]).strip().upper()
            if ans not in ['A', 'B', 'C', 'D']:
                raise ValueError(f"Row {index+2}: correct_answer must be A, B, C, or D")
                
            questions_to_insert.append({
                "question_text": str(row["question_text"]),
                'opt_a': str(row["option_a"]),
                'opt_b': str(row["option_b"]),
                'opt_c': str(row["option_c"]),
                'opt_d': str(row["option_d"]),
                'correct_answer': f"opt_{ans.lower()}"
            })
            
        bulk_insert_questions(req["exam_id"], questions_to_insert)
        update_upload_status(upload_id, "approved")
        publish_exam(req["exam_id"]) # Publish the exam after admin approves
        return {"status": "success", "message": f"{len(questions_to_insert)} questions uploaded successfully!"}
        
    except Exception as e:
        update_upload_status(upload_id, f"error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/admin/reject-upload/{upload_id}")
def api_reject_upload(upload_id: int):
    update_upload_status(upload_id, "rejected")
    return {"status": "success"}

# --- TEACHER API ---

@app.post("/api/teacher/exam/create")
def api_create_exam(data: ExamCreateRequest):
    from datetime import datetime, timedelta
    st_obj = datetime.fromisoformat(data.start_time.replace("Z", "+00:00"))
    et_obj = st_obj + timedelta(minutes=data.duration_minutes)
    exam_id = create_exam(data.title, data.duration_minutes, data.start_time, et_obj.isoformat(), data.created_by)
    return {"status": "success", "exam_id": exam_id}

@app.post("/api/teacher/exam/{exam_id}/questions")
def api_add_question(exam_id: int, data: QuestionAddRequest):
    add_question(exam_id, data.text, data.opt_a, data.opt_b, data.opt_c, data.opt_d, data.answer)
    return {"status": "success"}

@app.post("/api/teacher/exam/{exam_id}/publish")
def api_publish_exam(exam_id: int):
    publish_exam(exam_id)
    return {"status": "success", "message": "Exam is now live!"}

@app.get("/api/teacher/exam/{exam_id}/results")
def api_get_results(exam_id: int):
    return get_exam_results(exam_id)

@app.get("/api/teacher/template")
def api_get_template():
    import pandas as pd
    os.makedirs("uploads", exist_ok=True)
    file_path = os.path.join("uploads", "mcq_template.xlsx")
    df = pd.DataFrame(columns=["question_text", "option_a", "option_b", "option_c", "option_d", "correct_answer"])
    df.loc[0] = ["Which keyword is used to create an object?", "new", "make", "create", "build", "A"]
    df.to_excel(file_path, index=False)
    from fastapi.responses import FileResponse
    return FileResponse(file_path, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", filename="mcq_template.xlsx")

@app.post("/api/teacher/upload-questions")
async def api_upload_excel(
    file: UploadFile = File(...), 
    exam_id: Optional[int] = Form(None), 
    teacher_id: str = Form(...),
    new_exam_title: Optional[str] = Form(None),
    new_exam_duration: Optional[int] = Form(None),
    new_exam_start: Optional[str] = Form(None)
):
    if not file.filename.endswith('.xlsx'):
        raise HTTPException(status_code=400, detail="Only .xlsx files are allowed.")
    
    if not exam_id and not new_exam_title:
        raise HTTPException(status_code=400, detail="Select an existing exam or provide a title for a new one.")
        
    final_exam_id = exam_id
    if not final_exam_id:
        from datetime import datetime, timedelta
        if not new_exam_start:
            raise HTTPException(status_code=400, detail="Start time is required for a new exam")
        st_obj = datetime.fromisoformat(new_exam_start.replace("Z", "+00:00"))
        et_obj = st_obj + timedelta(minutes=int(new_exam_duration or 60))
        final_exam_id = create_exam(new_exam_title, int(new_exam_duration or 60), st_obj.isoformat(), et_obj.isoformat(), teacher_id)
        
    os.makedirs("uploads", exist_ok=True)
    file_path = os.path.join("uploads", f"upload_{int(time.time())}_{file.filename}")
    
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
        
    upload_id = create_excel_upload(teacher_id, final_exam_id, file_path)
    return {"status": "success", "message": "File submitted for admin approval.", "upload_id": upload_id}

@app.get("/api/teacher/uploads/{teacher_id}")
def api_get_teacher_uploads(teacher_id: str):
    return get_teacher_uploads(teacher_id)

# --- STUDENT API ---

@app.get("/api/student/exams")
def api_get_exams():
    return get_exams(status="published")

@app.get("/api/student/{student_id}/attempted_exams")
def api_get_attempted_exams(student_id: str):
    import sqlite3
    conn = sqlite3.connect("students.db")
    cursor = conn.cursor()
    cursor.execute("SELECT exam_id FROM exam_attempts WHERE student_id = ?", (student_id,))
    attempted = [row[0] for row in cursor.fetchall()]
    conn.close()
    return attempted


@app.get("/api/student/exam/{exam_id}/questions")
def api_get_exam_questions(exam_id: int):
    return get_questions(exam_id)

@app.post("/api/student/exam/{exam_id}/start")
def api_start_exam(exam_id: int, student_id: str):
    if check_existing_attempt(student_id, exam_id):
        raise HTTPException(status_code=403, detail="SUBJECT LOCKED: You already have an attempt logged. Admin approval required for retake.")
    attempt_id = create_attempt(student_id, exam_id)
    return {"status": "success", "attempt_id": attempt_id}

@app.post("/api/student/exam/submit_answer")
def api_submit_answer(data: AnswerSubmitRequest):
    submit_answer(data.attempt_id, data.question_id, data.selected_option)
    return {"status": "success"}

@app.post("/api/student/exam/submit")
def api_submit_exam(data: ExamSubmitRequest):
    marks = evaluate_exam(data.attempt_id, data.ai_risk_score, data.recording_path)
    return {"status": "success", "marks_obtained": marks}

@app.get("/api/student/result/{attempt_id}")
def api_get_student_result(attempt_id: int):
    return get_student_result(attempt_id)


# --- WebSocket Exam Stream Engine ---

@app.websocket("/ws/exam/{student_id}")
async def exam_web_socket(websocket: WebSocket, student_id: str):
    await websocket.accept()
    print(f"[WS] Candidate {student_id} Connected for Live Proctoring.")
    
    # Instantiate modules precisely as in `main.py`
    face_det   = FaceDetector()
    eye_track  = EyeTracker()
    head_pose  = HeadPoseDetector()
    mob_det    = MobileDetector()
    emo_det    = EmotionDetector(run_every=10) # process emotion faster via WS
    risk_calc  = RiskCalculator()
    
    face_absence_frames = 0
    frame_n = 0
    audio_violations = 0
    
    # Initialize VideoWriter variables
    video_writer = None
    os.makedirs("recordings", exist_ok=True)
    recording_path = os.path.join("recordings", f"exam_{student_id}_{int(time.time())}.mp4")
    
    try:
        while True:
            # Await JS sending Base64 string payload every ~100-200ms
            payload = await websocket.receive_text()
            
            spoken_text = ""
            current_options = []
            
            if payload.startswith('{'):
                import json
                try:
                    data_obj = json.loads(payload)
                    frame_data = data_obj.get("image", "")
                    spoken_text = data_obj.get("spoken_text", "")
                    current_options = data_obj.get("current_options", [])
                except json.JSONDecodeError:
                    frame_data = payload
            else:
                frame_data = payload

            frame = b64_to_frame(frame_data)
            if frame is None:
                continue
                
            frame_n += 1
            
            # --- Exactly mirror main.py Risk Loop ---
            _, face_detected, faces_list, face_landmarks, matrix = face_det.detect(frame)
            
            if not face_detected:
                face_absence_frames += 1
            else:
                face_absence_frames = 0
                
            face_missing = face_absence_frames > 5  # Adjusted for assumed websocket latency
            
            eye_dir, _              = eye_track.track(frame, face_landmarks)
            _, yaw, _, head_mov     = head_pose.detect(frame, matrix)
            _, mobile_detected      = mob_det.detect(frame)
            emotion, _              = emo_det.detect(frame)
            
            multi_face = len(faces_list) > 1 if faces_list else False
            
            # Note: Browser Tab switching and active local audio should be detected inside the Frontend's Javascript
            # and passed into the WS. For pure isolation, we hardcode to False unless we parse payload. 
            tab_switched = False
            audio_detected = False
            a_score = 0
            
            if spoken_text:
                print(f"[WS] Student Spoke: {spoken_text}")
                spoken_text_lower = spoken_text.lower()
                import re
                words = re.findall(r'\b\w+\b', spoken_text_lower)
                is_cheating = False
                
                # Check for explicit answer mentioning
                bad_keywords = ['a', 'b', 'c', 'd', 'option a', 'option b', 'option c', 'option d']
                if any(w in bad_keywords for w in words):
                    is_cheating = True
                else:
                    for opt in current_options:
                        if opt and opt.lower() in spoken_text_lower:
                            is_cheating = True
                            break
                            
                if is_cheating:
                    print(f"[WS] CHEATING SPEECH DETECTED!")
                    audio_violations += 1
            
            e_score  = eye_track.get_score()
            h_score  = head_pose.get_score()
            m_score  = mob_det.get_score()
            em_score = emo_det.get_score()
            
            score, status, color = risk_calc.calculate(
                eye=e_score, head=h_score,
                mobile=m_score, audio=a_score, emotion=em_score,
                multi_face=multi_face, tab_switched=tab_switched,
                face_missing=face_missing
            )
            
            active_warnings = []
            if mobile_detected: active_warnings.append("PHONE DETECTED")
            if multi_face: active_warnings.append("MULTIPLE FACES DETECTED")
            if face_missing or not face_detected: active_warnings.append("CANDIDATE ABSENT")
            if "Extreme" in eye_dir or "Slight" in eye_dir: active_warnings.append("SUSPICIOUS EYE MOVEMENT")
            if head_mov in ["High", "Medium"]: active_warnings.append("SUSPICIOUS HEAD MOVEMENT")
            if audio_violations == 1: active_warnings.append("AUDIO WARNING: ANSWER SPOKEN")
            elif audio_violations >= 2: active_warnings.append("AUDIO TERMINATE")

            response_data = {
                "frame": frame_n,
                "face_detected": face_detected,
                "multi_face": multi_face,
                "face_missing": face_missing,
                "eye_dir": eye_dir,
                "head_mov": head_mov,
                "mobile": mobile_detected,
                "emotion": emotion,
                "score": score,
                "status": status,
                "warnings": active_warnings
            }
            
            # Encode annotated frame
            try:
                _, buffer = cv2.imencode('.jpg', frame)
                response_data["annotated_image"] = base64.b64encode(buffer).decode('utf-8')
            except Exception as encode_fail:
                pass
                
            # Safely write the annotated frame to disk
            if video_writer is None:
                h, w = frame.shape[:2]
                fourcc = cv2.VideoWriter_fourcc(*'mp4v')
                video_writer = cv2.VideoWriter(recording_path, fourcc, 10.0, (w, h))
            
            if video_writer:
                video_writer.write(frame)
            
            await websocket.send_text(json.dumps(response_data))

    except WebSocketDisconnect:
        print(f"[WS] Candidate {student_id} Disconnected.")
    except Exception as e:
        print(f"[WS] ERROR: {e}")
        try:
            await websocket.close()
        except:
            pass
    finally:
        if video_writer:
            video_writer.release()
            print(f"[WS] Recording saved for {student_id}: {recording_path}")
