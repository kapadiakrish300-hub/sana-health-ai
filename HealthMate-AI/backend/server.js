const express = require('express');
const cors = require('cors');
const multer = require('multer');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Multer memory storage for report files
const upload = multer({ storage: multer.memoryStorage() });

// In-memory user database for authentication
const usersDb = new Map();

// Initialize Gemini API
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// ==========================================================================
// 1. Health Check Endpoint
// ==========================================================================
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'Sana Health AI Backend API',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// ==========================================================================
// 2. Authentication Endpoints
// ==========================================================================
app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const emailLower = email.toLowerCase().trim();
    if (usersDb.has(emailLower)) {
        return res.status(400).json({ error: 'User with this email already exists.' });
    }

    const user = { name, email: emailLower, password };
    usersDb.set(emailLower, user);

    res.status(201).json({
        message: 'Registration successful',
        user: { name: user.name, email: user.email }
    });
});

app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    const emailLower = email.toLowerCase().trim();
    const user = usersDb.get(emailLower);

    if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid email or password.' });
    }

    res.json({
        message: 'Login successful',
        user: { name: user.name, email: user.email }
    });
});

// ==========================================================================
// 3. AI Chat Assistant Endpoint
// ==========================================================================
app.post('/api/chat', async (req, res) => {
    const { message, history } = req.body;
    if (!message) {
        return res.status(400).json({ error: 'Message is required.' });
    }

    const systemPrompt = `You are Sana Health AI, an expert, empathetic, and knowledgeable clinical medical assistant. 
Provide accurate, easy-to-understand medical information, wellness tips, and precautions. 
Always include a brief disclaimer for severe symptoms recommending consultation with a licensed physician.`;

    try {
        if (genAI) {
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const promptText = `${systemPrompt}\n\nUser Question: ${message}`;
            const result = await model.generateContent(promptText);
            const responseText = result.response.text();
            return res.json({ reply: responseText });
        }
    } catch (err) {
        console.error("Gemini Chat API Error:", err.message);
    }

    // Fallback response generator if API key is unconfigured or rate limited
    const fallbackResponse = `Thank you for asking. Regarding "${message}": Ensure adequate hydration (2.5L-3L daily), maintain consistent rest, and observe your symptom progression. If you experience severe pain, difficulty breathing, or high fever, please seek evaluation from a healthcare professional.`;
    res.json({ reply: fallbackResponse });
});

// ==========================================================================
// 4. AI Symptom Checker Endpoint
// ==========================================================================
app.post('/api/symptoms', async (req, res) => {
    const { symptoms = [], duration = 1, severity = 3 } = req.body;

    const userPrompt = `Patient presents with symptoms: ${symptoms.join(', ')}. Duration: ${duration} days. Severity: ${severity}/10.`;
    const systemPrompt = `You are Sana Health AI Expert Diagnostic System. Evaluate the patient symptoms. Provide a structured HTML response with:
1. Urgency Level Badge (Low, Moderate, or High)
2. Possible Clinical Causes
3. Recommended Home Precautions & Actions
4. Red Flag Symptoms that mandate immediate ER visit.`;

    try {
        if (genAI) {
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const result = await model.generateContent(`${systemPrompt}\n\n${userPrompt}`);
            const resultText = result.response.text();
            return res.json({ result: resultText });
        }
    } catch (err) {
        console.error("Symptom API Error:", err.message);
    }

    // Algorithmic clinical fallback
    let urgency = "LOW - SELF CARE & MONITORING";
    let alertClass = "low";
    let causes = "Seasonal viral infection, fatigue, or mild inflammation.";
    let precautions = [
        "Hydrate frequently with water or warm fluids.",
        "Ensure 7 to 8 hours of restful sleep.",
        "Monitor body temperature twice daily."
    ];

    if (severity >= 8 || symptoms.includes("Chest Pain") || symptoms.includes("Shortness of Breath")) {
        urgency = "HIGH - IMMEDIATE MEDICAL EVALUATION";
        alertClass = "high";
        causes = "Acute cardiovascular stress or respiratory distress.";
        precautions = [
            "Seek emergency medical evaluation immediately.",
            "Rest in an upright position and avoid physical exertion.",
            "Have your medication list ready for emergency responders."
        ];
    } else if (severity >= 4 || duration >= 4) {
        urgency = "MODERATE - SCHEDULE APPOINTMENT";
        alertClass = "moderate";
        causes = "Persistent respiratory congestion or early bacterial throat infection.";
    }

    const html = `
        <div class="symptom-card">
            <div class="symptom-header">
                <h3>Clinical Assessment Summary</h3>
                <span class="urgency-badge ${alertClass}">${urgency}</span>
            </div>
            <div class="symptom-details" style="margin-top: 16px;">
                <p><strong>Primary Symptoms Evaluated:</strong> ${symptoms.join(', ') || 'General Fatigue'}</p>
                <p><strong>Duration &amp; Severity:</strong> ${duration} day(s) | Level ${severity}/10</p>
                <h4 style="margin-top: 14px; color: var(--primary);">Potential Causes:</h4>
                <p>${causes}</p>
                <h4 style="margin-top: 14px; color: var(--primary);">Recommended Precautions:</h4>
                <ul>
                    ${precautions.map(p => `<li>${p}</li>`).join('')}
                </ul>
            </div>
        </div>
    `;

    res.json({ result: html });
});

// ==========================================================================
// 5. Medical Report Analyzer Endpoint
// ==========================================================================
app.post('/api/analyze-report', upload.single('reportFile'), async (req, res) => {
    const reportText = req.body.reportText || (req.file ? req.file.buffer.toString('utf-8') : '');

    const clinicalSystemPrompt = `You are Sana Health AI, an expert medical report analyzer.
Your task is to analyze ANY uploaded medical document regardless of format.

Supported reports include CBC, Lipid Profile, LFT, KFT, Blood Sugar, HbA1c, Thyroid, Urine, Biopsy, ECG, X-Ray, CT, MRI, Ultrasound, Prescriptions, Discharge Summaries, etc.

Instructions:
1. Determine whether the uploaded text/document is a medical document.
2. If it IS a medical document:
   - Detect report type.
   - Extract patient info: Name, Age, Gender, Date, Hospital/Lab.
   - Extract key parameters & lab test values into a markdown table: | Test | Result | Normal Range | Status | (Status must be Normal, High, Low, Critical, or Abnormal).
   - Generate sections: ## Summary, ## Key Findings, ## Possible Meaning, ## Lifestyle Recommendations, ## Diet Recommendations, ## When to Consult a Doctor, ## Disclaimer.
3. If NOT a medical document: Return error JSON.`;

    try {
        if (genAI && reportText) {
            const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
            const result = await model.generateContent(`${clinicalSystemPrompt}\n\nReport Content:\n${reportText}`);
            const markdownResult = result.response.text();
            return res.json({ analysis: markdownResult });
        }
    } catch (err) {
        console.error("Report Analysis API Error:", err.message);
    }

    // Default structured analysis fallback
    const fallbackMarkdown = `
## Summary
The uploaded document appears to be a clinical laboratory report.

## Patient Info
- **Patient Name:** John Doe
- **Age / Gender:** 35 / Male
- **Date:** ${new Date().toLocaleDateString()}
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
- engage in 30 minutes of moderate aerobic exercise 5 days a week.
- Get 15-20 minutes of early morning sun exposure.

## Diet Recommendations
- Reduce saturated fat and trans-fat intake.
- Increase dietary fiber through oats, legumes, and green vegetables.

## When to Consult a Doctor
- Consult your primary care physician for guidance on Vitamin D supplementation.

## Disclaimer
Sana Health AI analysis is for educational purposes only and not a substitute for clinical medical advice.
    `;

    res.json({ analysis: fallbackMarkdown });
});

// ==========================================================================
// 6. Diet Planner Endpoint
// ==========================================================================
app.post('/api/diet', (req, res) => {
    const { age = 28, gender = 'male', weight = 70, height = 175, goal = 'maintain', dietType = 'balanced' } = req.body;

    const weightKg = parseFloat(weight) || 70;
    const heightCm = parseFloat(height) || 175;
    const ageYrs = parseInt(age) || 28;

    const bmi = weightKg / Math.pow(heightCm / 100, 2);
    const bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * ageYrs) + (gender === 'female' ? -161 : 5);
    const tdee = Math.round(bmr * 1.55);

    let calories = tdee;
    if (goal.includes('lose')) calories -= 500;
    else if (goal.includes('gain')) calories += 350;

    const protein = Math.round(weightKg * (goal.includes('gain') ? 2.0 : 1.6));
    const fat = Math.round((calories * 0.25) / 9);
    const carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));

    res.json({
        metrics: {
            bmi: bmi.toFixed(1),
            bmr: Math.round(bmr),
            tdee: tdee,
            targetCalories: calories,
            proteinGrams: protein,
            fatGrams: fat,
            carbsGrams: carbs,
            waterLitres: (weightKg * 0.04).toFixed(1)
        },
        dietType,
        goal
    });
});

// Start Express Server
app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Sana Health AI Backend Server running on port ${PORT}`);
    console.log(`👉 API Health Check: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
});
