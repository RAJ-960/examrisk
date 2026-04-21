import sqlite3
import os

DB_PATH = "students.db"

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # 1. Users
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            student_id TEXT UNIQUE NOT NULL,
            password TEXT,
            embedding_path TEXT,
            role TEXT DEFAULT 'student',
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    
    # Insert default admin user
    cursor.execute("SELECT * FROM users WHERE email = 'admin@aegis.com'")
    if not cursor.fetchone():
        cursor.execute("""
            INSERT INTO users (name, email, student_id, password, embedding_path, role, status)
            VALUES ('Admin', 'admin@aegis.com', 'ADMIN_MASTER', 'Raj@960611', '', 'admin', 'approved')
        """)

    # 2. Exams
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS exams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            duration_minutes INTEGER NOT NULL,
            start_time TEXT,
            end_time TEXT,
            status TEXT DEFAULT 'draft',
            created_by TEXT
        )
    """)

    # 3. Questions
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            exam_id INTEGER NOT NULL,
            question_text TEXT NOT NULL,
            opt_a TEXT NOT NULL,
            opt_b TEXT NOT NULL,
            opt_c TEXT NOT NULL,
            opt_d TEXT NOT NULL,
            correct_answer TEXT NOT NULL,
            FOREIGN KEY (exam_id) REFERENCES exams (id)
        )
    """)

    # 4. Exam Attempts (Results & Tracking)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS exam_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id TEXT NOT NULL,
            exam_id INTEGER NOT NULL,
            start_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            end_time TIMESTAMP,
            status TEXT DEFAULT 'ongoing',
            total_marks INTEGER DEFAULT 0,
            ai_risk_score INTEGER DEFAULT 0,
            recording_path TEXT,
            FOREIGN KEY (student_id) REFERENCES users (student_id),
            FOREIGN KEY (exam_id) REFERENCES exams (id)
        )
    """)

    # 5. Student Answers
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS student_answers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            attempt_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            selected_option TEXT NOT NULL,
            is_correct BOOLEAN,
            FOREIGN KEY (attempt_id) REFERENCES exam_attempts (id),
            FOREIGN KEY (question_id) REFERENCES questions (id)
        )
    """)

    # 6. Excel Bulk Uploads
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS excel_uploads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            teacher_id TEXT NOT NULL,
            exam_id INTEGER NOT NULL,
            file_path TEXT NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (teacher_id) REFERENCES users (student_id),
            FOREIGN KEY (exam_id) REFERENCES exams (id)
        )
    """)

    conn.commit()
    conn.close()

def add_user(name, email, student_id, embedding_path, role='student', status='pending'):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT INTO users (name, email, student_id, embedding_path, role, status)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (name, email, student_id, embedding_path, role, status))
        conn.commit()
        return True, "User registered successfully."
    except sqlite3.IntegrityError as e:
        return False, f"Database error: {e}. Email or ID may already exist."
    finally:
        conn.close()

def get_user(identifier):
    """Fetch a user using either their email or student_id."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT * FROM users 
        WHERE email = ? OR student_id = ?
    """, (identifier, identifier))
    result = cursor.fetchone()
    conn.close()
    
    if result:
        return dict(result)
    return None

# --- MCQ System Database Helpers ---

def create_exam(title, duration_minutes, start_time, end_time, created_by):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO exams (title, duration_minutes, start_time, end_time, created_by)
        VALUES (?, ?, ?, ?, ?)
    """, (title, duration_minutes, start_time, end_time, created_by))
    exam_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return exam_id

def publish_exam(exam_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("UPDATE exams SET status = 'published' WHERE id = ?", (exam_id,))
    conn.commit()
    conn.close()

def add_question(exam_id, text, opt_a, opt_b, opt_c, opt_d, answer):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO questions (exam_id, question_text, opt_a, opt_b, opt_c, opt_d, correct_answer)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (exam_id, text, opt_a, opt_b, opt_c, opt_d, answer))
    conn.commit()
    conn.close()

def get_exams(status=None):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    if status:
        cursor.execute("SELECT * FROM exams WHERE status = ?", (status,))
    else:
        cursor.execute("SELECT * FROM exams")
    exams = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return exams

def get_questions(exam_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT id, exam_id, question_text, opt_a, opt_b, opt_c, opt_d FROM questions WHERE exam_id = ?", (exam_id,))
    questions = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return questions

def create_attempt(student_id, exam_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO exam_attempts (student_id, exam_id)
        VALUES (?, ?)
    """, (student_id, exam_id))
    attempt_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return attempt_id

def submit_answer(attempt_id, question_id, selected_option):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Check correctness
    cursor.execute("SELECT correct_answer FROM questions WHERE id = ?", (question_id,))
    row = cursor.fetchone()
    is_correct = False
    if row and row[0] == selected_option:
        is_correct = True
        
    cursor.execute("""
        INSERT INTO student_answers (attempt_id, question_id, selected_option, is_correct)
        VALUES (?, ?, ?, ?)
    """, (attempt_id, question_id, selected_option, is_correct))
    conn.commit()
    conn.close()

def evaluate_exam(attempt_id, ai_risk_score=0, recording_path=""):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM student_answers WHERE attempt_id = ? AND is_correct = 1", (attempt_id,))
    marks = cursor.fetchone()[0]
    
    cursor.execute("""
        UPDATE exam_attempts 
        SET status = 'completed', end_time = CURRENT_TIMESTAMP, total_marks = ?, ai_risk_score = ?, recording_path = ?
        WHERE id = ?
    """, (marks, ai_risk_score, recording_path, attempt_id))
    
    conn.commit()
    conn.close()
    return marks

def get_exam_results(exam_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT e.*, s.name, s.email 
        FROM exam_attempts e
        JOIN users s ON e.student_id = s.student_id
        WHERE e.exam_id = ?
    """, (exam_id,))
    results = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return results

def get_student_result(attempt_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM exam_attempts WHERE id = ?", (attempt_id,))
    result = cursor.fetchone()
    conn.close()
    return dict(result) if result else None

# --- ADMIN API Helpers ---

def get_all_users(role=None, status=None):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    query = "SELECT id, name, email, student_id, role, status, created_at FROM users WHERE 1=1"
    params = []
    
    if role:
        query += " AND role = ?"
        params.append(role)
    if status:
        query += " AND status = ?"
        params.append(status)
        
    cursor.execute(query, params)
    users = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return users

def update_user_status(user_id, status):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET status = ? WHERE id = ?", (status, user_id))
    conn.commit()
    conn.close()

def get_all_exams_admin():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT e.*, u.name as teacher_name FROM exams e LEFT JOIN users u ON e.created_by = u.student_id")
    exams = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return exams

def get_all_attempts_admin():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT a.*, u.name as student_name, e.title as exam_title 
        FROM exam_attempts a 
        JOIN users u ON a.student_id = u.student_id
        JOIN exams e ON a.exam_id = e.id
        ORDER BY a.start_time DESC
    """)
    attempts = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return attempts

def check_existing_attempt(student_id, exam_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM exam_attempts WHERE student_id = ? AND exam_id = ?", (student_id, exam_id))
    result = cursor.fetchone()
    conn.close()
    return result is not None

def delete_attempt(attempt_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM student_answers WHERE attempt_id = ?", (attempt_id,))
    cursor.execute("DELETE FROM exam_attempts WHERE id = ?", (attempt_id,))
    conn.commit()
    conn.close()

# --- EXCEL BULK UPLOADS HELPERS ---

def create_excel_upload(teacher_id, exam_id, file_path):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO excel_uploads (teacher_id, exam_id, file_path, status)
        VALUES (?, ?, ?, 'pending')
    """, (teacher_id, exam_id, file_path))
    upload_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return upload_id

def get_pending_uploads():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT eu.*, u.name as teacher_name, e.title as exam_title 
        FROM excel_uploads eu
        JOIN users u ON eu.teacher_id = u.student_id
        JOIN exams e ON eu.exam_id = e.id
        WHERE eu.status = 'pending'
        ORDER BY eu.created_at DESC
    """)
    uploads = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return uploads

def get_teacher_uploads(teacher_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("""
        SELECT eu.*, e.title as exam_title 
        FROM excel_uploads eu
        JOIN exams e ON eu.exam_id = e.id
        WHERE eu.teacher_id = ?
        ORDER BY eu.created_at DESC
    """, (teacher_id,))
    uploads = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return uploads

def update_upload_status(upload_id, status):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("UPDATE excel_uploads SET status = ? WHERE id = ?", (status, upload_id))
    conn.commit()
    conn.close()

def get_upload_details(upload_id):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM excel_uploads WHERE id = ?", (upload_id,))
    res = cursor.fetchone()
    conn.close()
    return dict(res) if res else None

def bulk_insert_questions(exam_id, questions_data):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.executemany("""
        INSERT INTO questions (exam_id, question_text, opt_a, opt_b, opt_c, opt_d, correct_answer)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, [(exam_id, q['question_text'], q['opt_a'], q['opt_b'], q['opt_c'], q['opt_d'], q['correct_answer']) for q in questions_data])
    conn.commit()
    conn.close()

def rollback_exam_to_draft(exam_id):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("UPDATE exams SET status = 'draft' WHERE id = ?", (exam_id,))
    conn.commit()
    conn.close()
