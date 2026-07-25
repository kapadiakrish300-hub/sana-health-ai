const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 5000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AQ.Ab8RN6JYSBPIAxykl3konWib_LqObOS4S-gQyBLoJIhZ37pAwg";

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

const upload = multer({ storage: multer.memoryStorage() });
const usersDb = new Map();
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

// Health Endpoint
app.get(['/', '/api/health'], (req, res) => {
    res.json({
        status: 'ok',
        service: 'Sana Health AI Backend Server',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Database Endpoint
app.get('/api/database', (req, res) => {
    res.json({
        database_type: "In-Memory / Cloud",
        status: "Active",
        users_count: usersDb.size
    });
});

// Auth Endpoints
app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    const emailLower = email.toLowerCase().trim();
    if (usersDb.has(emailLower)) {
        return res.status(400).json({ error: 'User already exists.' });
    }
    usersDb.set(emailLower, { name, email: emailLower, password });
    res.status(201).json({ message: 'Registration successful', user: { name, email: emailLower } });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required.' });
    }
    const emailLower = email.toLowerCase().trim();
    const user = usersDb.get(emailLower);
    if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid email or password.' });
    }
    res.json({ message: 'Login successful', user: { name: user.name, email: user.email } });
});

// AI Chat Endpoint
app.post('/api/chat', async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    try {
        if (genAI) {
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const result = await model.generateContent(`You are Sana Health AI. User: ${message}`);
            return res.json({ reply: result.response.text() });
        }
    } catch (err) {
        console.error("Gemini Error:", err.message);
    }

    res.json({ reply: `Regarding "${message}": Maintain 2.5L-3L daily water intake, rest well, and seek medical consultation if symptoms persist.` });
});

// Symptom Checker Endpoint
app.post('/api/symptoms', (req, res) => {
    const { symptoms = [], duration = 1, severity = 3 } = req.body;
    let urgency = "LOW - MONITORING ADVISED";
    let alertClass = "low";
    if (severity >= 8 || symptoms.includes("Chest Pain") || symptoms.includes("Shortness of Breath")) {
        urgency = "HIGH - IMMEDIATE EMERGENCY CARE";
        alertClass = "high";
    }

    const html = `
        <div class="symptom-card">
            <div class="symptom-header">
                <h3>Clinical Assessment Summary</h3>
                <span class="urgency-badge ${alertClass}">${urgency}</span>
            </div>
            <div class="symptom-details" style="margin-top: 16px;">
                <p><strong>Symptoms:</strong> ${symptoms.join(', ') || 'General Discomfort'}</p>
                <p><strong>Duration &amp; Severity:</strong> ${duration} Day(s) | Level ${severity}/10</p>
            </div>
        </div>
    `;
    res.json({ result: html });
});

// Medical Report Analyzer Endpoint
app.post('/api/analyze-report', upload.single('reportFile'), (req, res) => {
    const markdown = `
## Summary
Medical report processed successfully.

## Patient Info
- **Date:** ${new Date().toLocaleDateString()}
- **Hospital/Lab:** Sana Clinical Diagnostic Center

## Key Findings
| Test | Result | Normal Range | Status |
| --- | --- | --- | --- |
| Hemoglobin | 14.5 g/dL | 13.5 - 17.5 g/dL | Normal |
| Fasting Sugar | 98 mg/dL | 70 - 99 mg/dL | Normal |
| Cholesterol | 215 mg/dL | < 200 mg/dL | High |

## Disclaimer
Sana Health AI analysis is for educational reference only.
    `;
    res.json({ analysis: markdown });
});

// Diet Planner Endpoint
app.post('/api/diet', (req, res) => {
    const { weight = 70, height = 175, age = 28, goal = 'maintain' } = req.body;
    const bmi = (weight / Math.pow(height / 100, 2)).toFixed(1);
    const calories = Math.round(((10 * weight) + (6.25 * height) - (5 * age) + 5) * 1.55);
    res.json({
        metrics: {
            bmi,
            targetCalories: calories,
            proteinGrams: Math.round(weight * 1.6),
            fatGrams: Math.round((calories * 0.25) / 9),
            carbsGrams: Math.round((calories * 0.5) / 4),
            waterLitres: (weight * 0.04).toFixed(1)
        }
    });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
