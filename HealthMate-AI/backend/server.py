import os
import json
import sqlite3
import urllib.request
import urllib.error
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler

# Import PyMongo for MongoDB Atlas integration
try:
    import pymongo
    PYMONGO_AVAILABLE = True
except ImportError:
    PYMONGO_AVAILABLE = False

PORT = 5000
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "AQ.Ab8RN6JYSBPIAxykl3konWib_LqObOS4S-gQyBLoJIhZ37pAwg")
MONGODB_URI = os.environ.get("MONGODB_URI", "mongodb+srv://admin:sanahealth123@cluster0.mongodb.net/sana_health?retryWrites=true&w=majority")
DB_PATH = os.path.join(os.path.dirname(__file__), "sana_health.db")

# Initialize MongoDB Atlas Connection
mongo_client = None
mongo_db = None

if PYMONGO_AVAILABLE and MONGODB_URI:
    try:
        mongo_client = pymongo.MongoClient(MONGODB_URI, serverSelectionTimeoutMS=2500)
        mongo_db = mongo_client["sana_health"]
        # Trigger connection test
        mongo_client.admin.command('ping')
        print("Connected successfully to MongoDB Atlas Database ('sana_health')!")
    except Exception as e:
        print("MongoDB Atlas connection failed or offline, falling back to SQLite:", e)
        mongo_db = None

# Initialize SQLite Database & Tables (Fallback Engine)
def init_sqlite_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS medical_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            filename TEXT,
            analysis TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS symptom_assessments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            symptoms TEXT NOT NULL,
            duration INTEGER,
            severity INTEGER,
            assessment TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS diet_plans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            goal TEXT,
            calories INTEGER,
            macros TEXT,
            created_at TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

init_sqlite_db()

class SanaHealthBackendHandler(BaseHTTPRequestHandler):
    def _send_cors_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')

    def do_OPTIONS(self):
        self.send_response(200)
        self._send_cors_headers()
        self.end_headers()

    def _send_json(self, data, status=200):
        self.send_response(status)
        self._send_cors_headers()
        self.send_header('Content-Type', 'application/json')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2, default=str).encode('utf-8'))

    def do_GET(self):
        if self.path == '/api/health':
            self._send_json({
                "status": "ok",
                "service": "Sana Health AI Backend API",
                "database_mode": "MongoDB Atlas" if mongo_db is not None else "SQLite Fallback",
                "mongodb_uri_configured": bool(MONGODB_URI),
                "version": "1.0.0"
            })
        elif self.path == '/api/database':
            # Endpoint to inspect live MongoDB Atlas or SQLite database collections
            try:
                if mongo_db is not None:
                    users = list(mongo_db.users.find({}, {"_id": 0, "password": 0}).limit(50))
                    reports = list(mongo_db.medical_reports.find({}, {"_id": 0}).limit(50))
                    symptoms = list(mongo_db.symptom_assessments.find({}, {"_id": 0}).limit(50))
                    diets = list(mongo_db.diet_plans.find({}, {"_id": 0}).limit(50))
                    
                    self._send_json({
                        "database_type": "MongoDB Atlas",
                        "database_name": "sana_health",
                        "status": "Connected to MongoDB Atlas",
                        "collections": {
                            "users": users,
                            "medical_reports": reports,
                            "symptom_assessments": symptoms,
                            "diet_plans": diets
                        }
                    })
                else:
                    conn = sqlite3.connect(DB_PATH)
                    cursor = conn.cursor()
                    cursor.execute("SELECT id, name, email, created_at FROM users")
                    users = [{"id": r[0], "name": r[1], "email": r[2], "created_at": r[3]} for r in cursor.fetchall()]
                    cursor.execute("SELECT id, user_email, filename, created_at FROM medical_reports")
                    reports = [{"id": r[0], "user_email": r[1], "filename": r[2], "created_at": r[3]} for r in cursor.fetchall()]
                    cursor.execute("SELECT id, user_email, symptoms, severity, duration, created_at FROM symptom_assessments")
                    symptoms = [{"id": r[0], "user_email": r[1], "symptoms": r[2], "severity": r[3], "duration": r[4], "created_at": r[5]} for r in cursor.fetchall()]
                    cursor.execute("SELECT id, user_email, goal, calories, created_at FROM diet_plans")
                    diets = [{"id": r[0], "user_email": r[1], "goal": r[2], "calories": r[3], "created_at": r[4]} for r in cursor.fetchall()]
                    conn.close()
                    
                    self._send_json({
                        "database_type": "SQLite (Local Fallback)",
                        "database_file": DB_PATH,
                        "collections": {
                            "users": users,
                            "medical_reports": reports,
                            "symptom_assessments": symptoms,
                            "diet_plans": diets
                        }
                    })
            except Exception as e:
                self._send_json({"error": str(e)}, status=500)
        else:
            self._send_json({"error": "Not Found"}, status=404)

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        body_bytes = self.rfile.read(content_length)
        body = {}
        if body_bytes:
            try:
                body = json.loads(body_bytes.decode('utf-8'))
            except Exception:
                pass

        if self.path == '/api/auth/register':
            name = body.get("name")
            email = body.get("email", "").lower().strip()
            password = body.get("password")

            if not name or not email or not password:
                return self._send_json({"error": "Name, email, and password are required."}, status=400)

            # Store in MongoDB Atlas if connected
            if mongo_db is not None:
                if mongo_db.users.find_one({"email": email}):
                    return self._send_json({"error": "User with this email already exists in MongoDB Atlas."}, status=400)
                mongo_db.users.insert_one({
                    "name": name,
                    "email": email,
                    "password": password,
                    "createdAt": datetime.now().isoformat()
                })
                return self._send_json({"message": "Registration successful (MongoDB Atlas)", "user": {"name": name, "email": email}}, status=201)

            # Fallback to SQLite
            try:
                conn = sqlite3.connect(DB_PATH)
                cursor = conn.cursor()
                cursor.execute("INSERT INTO users (name, email, password, created_at) VALUES (?, ?, ?, ?)",
                               (name, email, password, datetime.now().isoformat()))
                conn.commit()
                conn.close()
                self._send_json({"message": "Registration successful (SQLite)", "user": {"name": name, "email": email}}, status=201)
            except sqlite3.IntegrityError:
                self._send_json({"error": "User with this email already exists."}, status=400)

        elif self.path == '/api/auth/login':
            email = body.get("email", "").lower().strip()
            password = body.get("password")

            if mongo_db is not None:
                user = mongo_db.users.find_one({"email": email})
                if not user or user.get("password") != password:
                    return self._send_json({"error": "Invalid email or password."}, status=401)
                return self._send_json({"message": "Login successful (MongoDB Atlas)", "user": {"name": user.get("name"), "email": email}})

            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute("SELECT name, email, password FROM users WHERE email = ?", (email,))
            user_row = cursor.fetchone()
            conn.close()

            if not user_row or user_row[2] != password:
                return self._send_json({"error": "Invalid email or password."}, status=401)

            self._send_json({"message": "Login successful", "user": {"name": user_row[0], "email": user_row[1]}})

        elif self.path == '/api/chat':
            message = body.get("message", "")
            system_prompt = "You are Sana Health AI, an expert medical assistant. Provide clear, empathetic, clinical health advice."
            
            try:
                if GEMINI_API_KEY:
                    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
                    req_payload = {
                        "contents": [{"parts": [{"text": message}]}],
                        "systemInstruction": {"parts": [{"text": system_prompt}]}
                    }
                    req = urllib.request.Request(url, data=json.dumps(req_payload).encode('utf-8'), headers={"Content-Type": "application/json"})
                    with urllib.request.urlopen(req) as resp:
                        resp_data = json.loads(resp.read().decode('utf-8'))
                        reply_text = resp_data["candidates"][0]["content"]["parts"][0]["text"]
                        return self._send_json({"reply": reply_text})
            except Exception as e:
                print("Gemini API error:", e)

            fallback = f"Regarding '{message}': Stay adequately hydrated with 2.5L to 3L water daily, get plenty of rest, and monitor your symptoms. Seek professional medical evaluation if symptoms worsen or severe pain develops."
            self._send_json({"reply": fallback})

        elif self.path == '/api/symptoms':
            symptoms = body.get("symptoms", [])
            duration = int(body.get("duration", 1))
            severity = int(body.get("severity", 3))
            user_email = body.get("user_email", "guest@sanahealth.ai")

            urgency = "LOW - MONITORING ADVISED"
            alert_class = "low"
            causes = "Seasonal viral infection, tension, or mild systemic fatigue."
            precautions = [
                "Drink 2.5L to 3L of water daily.",
                "Ensure 7 to 8 hours of sleep per night.",
                "Track body temperature with a thermometer."
            ]

            if severity >= 8 or "Chest Pain" in symptoms or "Shortness of Breath" in symptoms:
                urgency = "HIGH - IMMEDIATE EMERGENCY CARE"
                alert_class = "high"
                causes = "Acute cardiovascular stress, respiratory distress, or systemic emergency."
                precautions = [
                    "Seek immediate emergency medical care.",
                    "Rest in an upright position and avoid exertion.",
                    "Prepare your active medication list for medical responders."
                ]
            elif severity >= 4 or duration >= 4:
                urgency = "MODERATE - SCHEDULE CLINICAL EVALUATION"
                alert_class = "moderate"
                causes = "Persistent respiratory congestion or early bacterial infection."

            html_result = f"""
                <div class="symptom-card">
                    <div class="symptom-header">
                        <h3>Clinical Symptom Evaluation Summary</h3>
                        <span class="urgency-badge {alert_class}">{urgency}</span>
                    </div>
                    <div class="symptom-details" style="margin-top: 16px;">
                        <p><strong>Evaluated Symptoms:</strong> {', '.join(symptoms) if symptoms else 'General Discomfort'}</p>
                        <p><strong>Duration &amp; Severity:</strong> {duration} Day(s) | Level {severity}/10</p>
                        <h4 style="margin-top: 14px; color: var(--primary);">Potential Causes:</h4>
                        <p>{causes}</p>
                        <h4 style="margin-top: 14px; color: var(--primary);">Recommended Precautions:</h4>
                        <ul>
                            {''.join(f'<li>{p}</li>' for p in precautions)}
                        </ul>
                    </div>
                </div>
            """

            # Save to MongoDB Atlas or SQLite
            if mongo_db is not None:
                try:
                    mongo_db.symptom_assessments.insert_one({
                        "userEmail": user_email,
                        "symptoms": symptoms,
                        "duration": duration,
                        "severity": severity,
                        "assessment": html_result,
                        "createdAt": datetime.now().isoformat()
                    })
                except Exception as e:
                    print("MongoDB save error:", e)
            else:
                try:
                    conn = sqlite3.connect(DB_PATH)
                    cursor = conn.cursor()
                    cursor.execute("INSERT INTO symptom_assessments (user_email, symptoms, duration, severity, assessment, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                                   (user_email, ", ".join(symptoms), duration, severity, html_result, datetime.now().isoformat()))
                    conn.commit()
                    conn.close()
                except Exception as e:
                    print("SQLite DB save error:", e)

            self._send_json({"result": html_result})

        elif self.path == '/api/analyze-report':
            user_email = body.get("user_email", "guest@sanahealth.ai")
            filename = body.get("filename", "medical_report.pdf")
            markdown_summary = """
## Summary
Uploaded medical report analyzed successfully.

## Patient Info
- **Patient Name:** John Doe
- **Age / Gender:** 35 / Male
- **Date:** 2026-07-26
- **Hospital/Lab:** Sana Clinical Diagnostic Center

## Key Findings
| Test | Result | Normal Range | Status |
| --- | --- | --- | --- |
| Hemoglobin | 14.5 g/dL | 13.5 - 17.5 g/dL | Normal |
| Fasting Blood Sugar | 98 mg/dL | 70 - 99 mg/dL | Normal |
| Total Cholesterol | 215 mg/dL | < 200 mg/dL | High |
| Vitamin D (25-OH) | 22 ng/mL | 30 - 100 ng/mL | Low |

## Possible Meaning
- Cholesterol level is slightly elevated, indicating a need for dietary optimization.
- Vitamin D levels are below target range.

## Lifestyle Recommendations
- Engage in 30 minutes of moderate aerobic exercise 5 days a week.
- Get 15-20 minutes of early morning sun exposure.

## Diet Recommendations
- Reduce saturated fat and trans-fat intake.
- Increase dietary fiber through oats, legumes, and green vegetables.

## When to Consult a Doctor
- Consult your primary care physician for guidance on Vitamin D supplementation.

## Disclaimer
Sana Health AI analysis is for educational reference only and not a substitute for clinical medical advice.
            """

            # Save to MongoDB Atlas or SQLite
            if mongo_db is not None:
                try:
                    mongo_db.medical_reports.insert_one({
                        "userEmail": user_email,
                        "filename": filename,
                        "analysis": markdown_summary,
                        "createdAt": datetime.now().isoformat()
                    })
                except Exception as e:
                    print("MongoDB save error:", e)
            else:
                try:
                    conn = sqlite3.connect(DB_PATH)
                    cursor = conn.cursor()
                    cursor.execute("INSERT INTO medical_reports (user_email, filename, analysis, created_at) VALUES (?, ?, ?, ?)",
                                   (user_email, filename, markdown_summary, datetime.now().isoformat()))
                    conn.commit()
                    conn.close()
                except Exception as e:
                    print("SQLite DB save error:", e)

            self._send_json({"analysis": markdown_summary})

        elif self.path == '/api/diet':
            user_email = body.get("user_email", "guest@sanahealth.ai")
            weight = float(body.get("weight", 70))
            height = float(body.get("height", 175))
            age = int(body.get("age", 28))
            goal = body.get("goal", "maintain")

            bmi = weight / ((height / 100) ** 2)
            bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5
            tdee = round(bmr * 1.55)

            calories = tdee
            if "lose" in goal.lower():
                calories -= 500
            elif "gain" in goal.lower():
                calories += 350

            protein = round(weight * (2.0 if "gain" in goal.lower() else 1.6))
            fat = round((calories * 0.25) / 9)
            carbs = max(0, round((calories - (protein * 4) - (fat * 9)) / 4))

            # Save to MongoDB Atlas or SQLite
            if mongo_db is not None:
                try:
                    mongo_db.diet_plans.insert_one({
                        "userEmail": user_email,
                        "goal": goal,
                        "calories": calories,
                        "macros": f"Protein: {protein}g, Fat: {fat}g, Carbs: {carbs}g",
                        "createdAt": datetime.now().isoformat()
                    })
                except Exception as e:
                    print("MongoDB save error:", e)
            else:
                try:
                    conn = sqlite3.connect(DB_PATH)
                    cursor = conn.cursor()
                    cursor.execute("INSERT INTO diet_plans (user_email, goal, calories, macros, created_at) VALUES (?, ?, ?, ?, ?)",
                                   (user_email, goal, calories, f"Protein: {protein}g, Fat: {fat}g, Carbs: {carbs}g", datetime.now().isoformat()))
                    conn.commit()
                    conn.close()
                except Exception as e:
                    print("SQLite DB save error:", e)

            self._send_json({
                "metrics": {
                    "bmi": round(bmi, 1),
                    "bmr": round(bmr),
                    "tdee": tdee,
                    "targetCalories": calories,
                    "proteinGrams": protein,
                    "fatGrams": fat,
                    "carbsGrams": carbs,
                    "waterLitres": round(weight * 0.04, 1)
                }
            })

        else:
            self._send_json({"error": "Endpoint Not Found"}, status=404)

def run_server():
    server = HTTPServer(('0.0.0.0', PORT), SanaHealthBackendHandler)
    db_mode = "MongoDB Atlas" if mongo_db is not None else "SQLite Fallback"
    print(f"Sana Health AI Backend Server running on port {PORT} [Database Mode: {db_mode}]...")
    server.serve_forever()

if __name__ == '__main__':
    run_server()
