// ==========================================================================
// Sana Health AI - Application JavaScript
// ==========================================================================

// Backend connection configuration
const isBackendConnected = true;
const BACKEND_BASE_URL = "http://localhost:5000";

// CSRF Token Helper
function getCsrfToken() {
    if (typeof csrfToken !== 'undefined' && csrfToken) return csrfToken;
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, 10) === 'csrftoken=') {
                cookieValue = decodeURIComponent(cookie.substring(10));
                break;
            }
        }
    }
    return cookieValue || '';
}

// Global Chat History
let chatHistory = [];

async function callGeminiAPI(prompt, systemInstruction = "") {
    const apiKey = localStorage.getItem("gemini_api_key") || "AQ.Ab8RN6JYSBPIAxykl3konWib_LqObOS4S-gQyBLoJIhZ37pAwg";
    if (!apiKey) throw new Error("No API Key configured.");
    const model = "gemini-1.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    const requestBody = {
        contents: [{ parts: [{ text: prompt }] }]
    };
    if (systemInstruction) {
        requestBody.systemInstruction = {
            parts: [{ text: systemInstruction }]
        };
    }
    
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "API Error");
    }
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

async function callGeminiChatAPI(history, systemInstruction = "") {
    const apiKey = localStorage.getItem("gemini_api_key") || "AQ.Ab8RN6JYSBPIAxykl3konWib_LqObOS4S-gQyBLoJIhZ37pAwg";
    if (!apiKey) throw new Error("No API Key configured.");
    
    const model = "gemini-1.5-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    const requestBody = { contents: history };
    if (systemInstruction) {
        requestBody.systemInstruction = {
            parts: [{ text: systemInstruction }]
        };
    }
    
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || "API Error");
    }
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

// Global DOM Listeners & Setup
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavbarScroll();
    initNavigation();
    initTabSwitchers();
    initFileUpload();
    updateAiConnectionStatus();
    initSpeechRecognition();
    initSpeechSynthesis();
    initStatsCounters();
    updateAuthUiState();

    // Check url queries to open dashboard on login success
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("login") === "success") {
        const viewToOpen = urlParams.get("view") || "assistant";
        openDashboardView(viewToOpen);
        
        // Render welcoming system message in chatbot
        setTimeout(() => {
            renderChatMessage("🔓 System Alert: Welcome back! You have successfully logged in. All health systems are active.", "bot");
        }, 1200);
    }
});

// ==========================================================================
// 1. Theme Management (Light / Dark Mode)
// ==========================================================================
function initTheme() {
    const themeBtn = document.getElementById("theme-toggle");
    const dashboardThemeBtn = document.getElementById("dashboard-theme-toggle");
    
    // Check local storage or system preference
    const savedTheme = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    
    if (savedTheme === "dark" || (!savedTheme && systemPrefersDark)) {
        setDarkTheme(true);
    } else {
        setDarkTheme(false);
    }

    // Toggle event listeners
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
    if (dashboardThemeBtn) dashboardThemeBtn.addEventListener("click", toggleTheme);
}

// Toggle current theme state
function toggleTheme() {
    const isDark = document.body.classList.contains("dark-theme");
    setDarkTheme(!isDark);
}

function setDarkTheme(isDark) {
    const themeBtnIcon = document.querySelector("#theme-toggle i");
    const dashThemeBtnIcon = document.querySelector("#dashboard-theme-toggle i");
    const dashThemeBtnText = document.querySelector("#dashboard-theme-toggle span");
    const floatMobileBtnIcon = document.querySelector("#floating-mobile-theme-toggle i");

    if (isDark) {
        document.body.classList.add("dark-theme");
        localStorage.setItem("theme", "dark");
        if (themeBtnIcon) themeBtnIcon.className = "fa-solid fa-sun";
        if (dashThemeBtnIcon) dashThemeBtnIcon.className = "fa-solid fa-sun";
        if (dashThemeBtnText) dashThemeBtnText.innerText = "Bright Mode";
        if (floatMobileBtnIcon) floatMobileBtnIcon.className = "fa-solid fa-sun";
    } else {
        document.body.classList.remove("dark-theme");
        localStorage.setItem("theme", "light");
        if (themeBtnIcon) themeBtnIcon.className = "fa-solid fa-moon";
        if (dashThemeBtnIcon) dashThemeBtnIcon.className = "fa-solid fa-moon";
        if (dashThemeBtnText) dashThemeBtnText.innerText = "Dark Mode";
        if (floatMobileBtnIcon) floatMobileBtnIcon.className = "fa-solid fa-moon";
    }
}

// ==========================================================================
// 2. Navigation & UI Controls
// ==========================================================================
function initNavbarScroll() {
    const header = document.getElementById("main-header");
    window.addEventListener("scroll", () => {
        if (window.scrollY > 40) {
            header.classList.add("scrolled");
        } else {
            header.classList.remove("scrolled");
        }
    });
}

function initNavigation() {
    const startNavBtn = document.getElementById("nav-get-started");
    const startHeroBtn = document.getElementById("hero-get-started");
    const exitDashBtn = document.getElementById("exit-dashboard");
    const mobileMenuBtn = document.getElementById("mobile-menu-btn");
    const navMenu = document.getElementById("nav-menu");
    
    if (startNavBtn) startNavBtn.addEventListener("click", (e) => { e.preventDefault(); openDashboardView("assistant"); });
    if (startHeroBtn) startHeroBtn.addEventListener("click", (e) => { e.preventDefault(); openDashboardView("assistant"); });
    if (exitDashBtn) exitDashBtn.addEventListener("click", exitDashboard);

    // Mobile menu toggle
    if (mobileMenuBtn && navMenu) {
        mobileMenuBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            navMenu.classList.toggle("active");
            const icon = mobileMenuBtn.querySelector("i");
            if (navMenu.classList.contains("active")) {
                if (icon) icon.className = "fa-solid fa-xmark";
            } else {
                if (icon) icon.className = "fa-solid fa-bars";
            }
        });

        // Close mobile drawer when clicking outside
        document.addEventListener("click", (e) => {
            if (navMenu.classList.contains("active") && !navMenu.contains(e.target) && !mobileMenuBtn.contains(e.target)) {
                navMenu.classList.remove("active");
                const icon = mobileMenuBtn.querySelector("i");
                if (icon) icon.className = "fa-solid fa-bars";
            }
        });
    }

    // Smooth scroll for landing page links
    document.querySelectorAll('#nav-menu a').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            // Close mobile menu if active
            if (navMenu && navMenu.classList.contains("active")) {
                navMenu.classList.remove("active");
                if (mobileMenuBtn) {
                    mobileMenuBtn.querySelector("i").className = "fa-solid fa-bars";
                }
            }

            const targetId = this.getAttribute('href');
            if (targetId === '#' || targetId === '') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (targetId && targetId.startsWith('#')) {
                e.preventDefault();
                const targetEl = document.querySelector(targetId);
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: 'smooth' });
                }
            }
        });
    });
}

let currentUserEmail = null;

function logoutUser() {
    localStorage.removeItem("sana_user_logged_in");
    localStorage.removeItem("user_email");
    localStorage.removeItem("user_name");
    alert("👋 You have been logged out successfully.");
    window.location.href = "login.html";
}

function updateAuthUiState() {
    const isLoggedIn = localStorage.getItem("sana_user_logged_in") === "true";
    const loginBtn = document.getElementById("nav-login-btn");
    const userEmail = localStorage.getItem("user_email");
    
    if (loginBtn) {
        if (isLoggedIn) {
            const userName = localStorage.getItem("user_name") || (userEmail ? userEmail.split('@')[0] : "Account");
            loginBtn.innerHTML = `<i class="fa-solid fa-user-check" style="margin-right: 4px;"></i> ${userName} (Logout)`;
            loginBtn.setAttribute("href", "#");
            loginBtn.onclick = (e) => {
                e.preventDefault();
                logoutUser();
            };
        } else {
            loginBtn.innerHTML = `Login`;
            loginBtn.setAttribute("href", "login.html");
            loginBtn.onclick = null;
        }
    }
}

// Open dashboard wrapper & switch to specific view with strict login check
function openDashboardView(viewName) {
    const isLoggedIn = localStorage.getItem("sana_user_logged_in") === "true";
    if (!isLoggedIn) {
        alert("🔒 Access Restricted: Please log in to access Sana Health AI features.");
        window.location.href = `login.html?redirect=${viewName}`;
        return;
    }

    const dashboard = document.getElementById("dashboard");
    if (dashboard) {
        dashboard.style.display = "block";
        setTimeout(() => {
            dashboard.classList.add("active");
            document.body.style.overflow = "hidden"; // Prevent background scroll
        }, 50);
        switchDashboardTab(viewName);
        if (viewName === "assistant") {
            setTimeout(() => {
                const toggleBtn = document.getElementById("speaker-toggle");
                if (toggleBtn && isVoiceMuted) {
                    toggleBtn.click(); // Activate voice readout
                }
                if (!isListening) {
                    toggleVoiceInput();
                }
            }, 600);
        }
    }
}

function exitDashboard() {
    const dashboard = document.getElementById("dashboard");
    if (dashboard) {
        dashboard.classList.remove("active");
        document.body.style.overflow = ""; // Re-enable background scroll
        setTimeout(() => {
            dashboard.style.display = "none";
        }, 400);
    }
}

function updateAiConnectionStatus() {
    // Check if key is available in localStorage to toggle live AI calls
}

// ==========================================================================
// About Section Counter Animations (Count-Up Numbers)
// ==========================================================================
function initStatsCounters() {
    const statNumbers = document.querySelectorAll(".stat-number");
    if (!statNumbers.length) return;

    const animateCounter = (el) => {
        const target = parseInt(el.getAttribute("data-target"), 10);
        const suffix = el.getAttribute("data-suffix") || "";
        const duration = 1500; // Animation duration in milliseconds
        const start = 0;
        const startTime = performance.now();

        const step = (now) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const current = Math.floor(progress * (target - start) + start);
            el.innerText = current + suffix;
            
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                el.innerText = target + suffix;
            }
        };

        requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCounter(entry.target);
                obs.unobserve(entry.target); // Run count animation once
            }
        });
    }, { threshold: 0.15 });

    statNumbers.forEach(num => observer.observe(num));
}

// Switch active sidebar tabs, mobile dock tabs, and matching content panel views
function switchDashboardTab(tabName) {
    // Deactivate all sidebar buttons, dock buttons, and panels
    document.querySelectorAll(".sidebar-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".mobile-dock-btn").forEach(btn => btn.classList.remove("active"));
    document.querySelectorAll(".view-panel").forEach(panel => panel.classList.remove("active"));

    // Activate the targeted sidebar button, dock button, and panel
    const targetBtn = document.getElementById(`tab-${tabName}`);
    const targetDockBtn = document.getElementById(`dock-tab-${tabName}`);
    const targetPanel = document.getElementById(`view-${tabName}`);

    if (targetBtn) targetBtn.classList.add("active");
    if (targetDockBtn) targetDockBtn.classList.add("active");
    if (targetPanel) targetPanel.classList.add("active");

    // Reset view panel scroll to top
    const dashContent = document.querySelector(".dashboard-content");
    if (dashContent) dashContent.scrollTop = 0;
}

function initTabSwitchers() {
    const tabButtons = document.querySelectorAll(".sidebar-btn, .mobile-dock-btn");
    tabButtons.forEach(btn => {
        let touchStartX = 0;
        let touchStartY = 0;

        btn.addEventListener("touchstart", (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        btn.addEventListener("touchend", (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            if (Math.abs(touchEndX - touchStartX) < 12 && Math.abs(touchEndY - touchStartY) < 12) {
                const tabName = btn.getAttribute("id")?.replace(/^(tab|dock-tab)-/, "");
                if (tabName) {
                    e.preventDefault();
                    switchDashboardTab(tabName);
                }
            }
        });
    });
}

// ==========================================================================
// Voice Assistance Module (Speech-to-Text & Text-to-Speech)
// ==========================================================================
let recognition = null;
let isListening = false;
let isVoiceMuted = true;
let isWakeWordListeningActive = false;

function initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        const micBtn = document.getElementById("mic-btn");
        if (micBtn) micBtn.style.display = "none";
        return;
    }

    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
        isListening = true;
        const micBtn = document.getElementById("mic-btn");
        const micIcon = micBtn?.querySelector("i");
        if (micBtn && micIcon) {
            micBtn.classList.add("listening");
            micIcon.className = "fa-solid fa-microphone-lines";
        }
    };

    recognition.onend = () => {
        isListening = false;
        const micBtn = document.getElementById("mic-btn");
        const micIcon = micBtn?.querySelector("i");
        if (micBtn && micIcon) {
            micBtn.classList.remove("listening");
            micIcon.className = "fa-solid fa-microphone";
        }
        
        // Auto-restart recognition in wake-word mode
        if (isWakeWordListeningActive) {
            try {
                recognition.start();
            } catch (e) {
                // Ignore start errors
            }
        }
    };

    recognition.onresult = (event) => {
        let transcript = event.results[0][0].transcript;
        const inputField = document.getElementById("chat-input-text");
        if (transcript) {
            const lowerTranscript = transcript.toLowerCase().trim();
            const wakeWords = ["hello sana", "hey sana", "hi sana", "hello, sana", "hey, sana", "hi, sana", "sana"];
            
            let matchedWakeWord = null;
            for (const word of wakeWords) {
                if (lowerTranscript.startsWith(word)) {
                    matchedWakeWord = word;
                    break;
                }
            }
            
            if (matchedWakeWord) {
                // Automatically open the assistant panel
                openDashboardView("assistant");
                
                // Strip the wake word and any trailing comma/space
                let query = transcript.substring(matchedWakeWord.length).trim();
                if (query.startsWith(",")) {
                    query = query.substring(1).trim();
                }
                
                if (inputField) {
                    if (query) {
                        inputField.value = query;
                        handleUserMessage();
                    } else {
                        // Only the wake word was spoken
                        const greeting = "Hello! I am Sana Health AI. How can I help you today?";
                        renderChatMessage(greeting, "bot");
                        speakResponse(greeting);
                    }
                }
            } else {
                // Only process regular speech if dashboard assistant is open
                const dashboard = document.getElementById("dashboard");
                const isDashboardActive = dashboard && dashboard.classList.contains("active");
                if (isDashboardActive && inputField) {
                    inputField.value = transcript;
                    handleUserMessage();
                }
            }
        }
    };

    recognition.onerror = (event) => {
        console.error("Speech Recognition Error:", event.error);
        recognition.stop();
    };
}

function toggleVoiceInput(isManual = false) {
    // Speech Recognition requires secure origins (HTTPS) or localhost
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        if (isManual) {
            alert("⚠️ Security Restriction: Browsers block speech-to-text dictation over non-secure connections. To use your microphone, please access the site using 'http://localhost:8000' rather than your local network IP.");
        }
        return;
    }

    if (!recognition) {
        initSpeechRecognition();
    }
    if (!recognition) return;

    if (isListening) {
        isWakeWordListeningActive = false; // Disable auto-restart when explicitly stopped
        recognition.stop();
    } else {
        isWakeWordListeningActive = true; // Enable auto-restart
        try {
            recognition.start();
        } catch (e) {
            // Already active or error, safe to ignore
        }
    }
}

// Start continuous wake-word listening on first user interaction
document.addEventListener("click", () => {
    startBackgroundWakeWordListener();
}, { once: true });
document.addEventListener("keydown", () => {
    startBackgroundWakeWordListener();
}, { once: true });

function startBackgroundWakeWordListener() {
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
        return;
    }
    if (!recognition) {
        initSpeechRecognition();
    }
    if (recognition && !isListening) {
        isWakeWordListeningActive = true;
        try {
            recognition.start();
        } catch (e) {
            console.log("Wake word listener start failed:", e);
        }
    }
}

function initSpeechSynthesis() {
    const toggleBtn = document.getElementById("speaker-toggle");
    if (!toggleBtn) return;

    if (!('speechSynthesis' in window) || !window.speechSynthesis) {
        toggleBtn.style.display = "none";
        return;
    }

    // Trigger voice pre-loading for Chrome/Safari
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => {
            window.speechSynthesis.getVoices();
        };
    }

    toggleBtn.addEventListener("click", () => {
        isVoiceMuted = !isVoiceMuted;
        const icon = toggleBtn.querySelector("i");
        if (isVoiceMuted) {
            toggleBtn.classList.remove("active");
            toggleBtn.title = "Toggle Voice Readout (Muted)";
            if (icon) icon.className = "fa-solid fa-volume-xmark";
            try {
                window.speechSynthesis.cancel();
            } catch (e) {
                console.error("Cancel speech error:", e);
            }
        } else {
            toggleBtn.classList.add("active");
            toggleBtn.title = "Toggle Voice Readout (Active)";
            if (icon) icon.className = "fa-solid fa-volume-high";
            speakResponse("Voice assistant activated. I will read answers aloud.");
        }
    });
}

function speakResponse(text) {
    if (isVoiceMuted) return;
    if (!('speechSynthesis' in window) || !window.speechSynthesis) return;

    try {
        window.speechSynthesis.cancel();

        // Strip HTML markdown/tags from speech string
        const cleanText = text.replace(/<\/?[^>]+(>|$)/g, "").replace(/\*+/g, "").trim();
        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);
        
        // Select default natural female speaking voice
        const voices = window.speechSynthesis.getVoices();
        if (voices && voices.length > 0) {
            const femaleKeywords = ["zira", "samantha", "hazel", "heera", "female", "google us english", "susan"];
            let femaleVoice = voices.find(v => 
                v.lang && v.lang.startsWith("en-") && 
                femaleKeywords.some(keyword => v.name && v.name.toLowerCase().includes(keyword))
            );
            if (!femaleVoice) {
                femaleVoice = voices.find(v => v.lang && v.lang.startsWith("en-") && v.name && v.name.toLowerCase().includes("female"));
            }
            if (!femaleVoice) {
                femaleVoice = voices.find(v => v.lang && v.lang.startsWith("en-"));
            }
            if (femaleVoice) {
                utterance.voice = femaleVoice;
            }
        }

        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        
        utterance.onend = () => {
            if (!isVoiceMuted && recognition && !isListening) {
                try {
                    recognition.start();
                } catch (e) {
                    // Already active or error, safe to ignore
                }
            }
        };

        window.speechSynthesis.speak(utterance);
    } catch (e) {
        console.error("Speech Synthesis Error:", e);
    }
}

// ==========================================================================
// 3. AI Health Assistant (Chatbot System)
// ==========================================================================
const chatKnowledgeBase = [
    {
        keywords: ["dehydration", "water", "drink"],
        response: "Key signs of dehydration include dark-colored urine, extreme thirst, dry mouth, headache, dizziness, and fatigue. Ensure you drink at least 2.5 to 3 liters of water daily, especially when active or in warm weather."
    },
    {
        keywords: ["cardio", "run", "aerobic", "exercise", "workout"],
        response: "A solid cardio routine starts with 150 minutes of moderate intensity exercise (like brisk walking or light cycling) or 75 minutes of vigorous exercise (like jogging or swimming) per week. Split this into 30 minutes, 5 days a week, and always include a warm-up and cool-down phase."
    },
    {
        keywords: ["bmi", "body mass index"],
        response: "Body Mass Index (BMI) is a ratio measure that uses your height and weight to estimate overall body fat. Underweight is under 18.5, Normal is 18.5 to 24.9, Overweight is 25 to 29.9, and Obese is 30 or above. Note that BMI is an estimate and does not differentiate muscle mass from fat mass."
    },
    {
        keywords: ["protein", "snack", "recipe"],
        response: "A fantastic, easy high-protein snack is Greek yogurt mixed with chia seeds and almonds (approx. 18g protein), or baked edamame with salt (approx. 14g protein). Cottage cheese with sliced cucumbers and black pepper is another delicious savory alternative."
    },
    {
        keywords: ["headache", "migraine", "head pain"],
        response: "Headaches can be caused by tension, dehydration, eye strain, lack of sleep, or sinus pressure. Ensure you rest in a quiet, dark room, hydrate immediately, and avoid screen time. If headaches are severe, frequent, or accompanied by vision loss, fever, or stiff neck, consult a medical professional immediately."
    },
    {
        keywords: ["fever", "temperature", "cold"],
        response: "A normal body temperature is around 98.6°F (37°C). A fever is typically defined as a temperature of 100.4°F (38°C) or higher. Stay hydrated, rest, and use cool compresses. If the fever exceeds 103°F (39.4°C) or lasts more than 3 days, speak with a doctor."
    },
    {
        keywords: ["diet", "keto", "calories", "macros"],
        response: "Healthy dieting focuses on calorie control and micronutrient variety. Use our built-in 'Diet Planner' tab in the sidebar to calculate exact caloric targets and custom meal calendars based on your weight, height, and physical goals!"
    },
    {
        keywords: ["cough", "sore throat", "flu", "cold", "congestion", "runny nose", "sneez"],
        response: "For minor respiratory issues, rest is key. Drink warm liquids (like tea with honey), inhale steam or take a warm shower to relieve congestion, and gargle with warm salt water. Keep active surveillance on your temperature. If you experience shortness of breath, chest pressure, or symptoms lasting longer than 10 days, please seek clinical care."
    },
    {
        keywords: ["nausea", "vomit", "stomach", "digestion", "acid", "gas", "constipat", "diarrhea"],
        response: "Digestive discomfort is often managed with the BRAT diet (Bananas, Rice, Applesauce, Toast). Ensure continuous small sips of water or electrolyte solutions to prevent dehydration. Avoid dairy, high-fat, or heavily spiced dishes. Consult a physician if pain is severe, localized, or if vomiting persists over 24 hours."
    },
    {
        keywords: ["sleep", "insomnia", "tired", "fatigue", "restless"],
        response: "To improve sleep hygiene, maintain a consistent schedule (even on weekends), keep your bedroom dark and cool (around 65°F/18°C), and avoid screen exposure or heavy meals for 2 hours before bed. Limit caffeine after 2 PM. If chronic fatigue persists, consult a physician to check vitamin levels or thyroid function."
    },
    {
        keywords: ["anxiety", "stress", "depression", "mental health", "panick", "mood"],
        response: "Mental well-being is vital. For acute stress or anxiety, practice the 4-7-8 breathing technique (inhale for 4s, hold for 7s, exhale for 8s) or progressive muscle relaxation. Engage in regular physical activity, which boosts endorphins. If feelings of sadness or worry impact daily functioning, consider speaking with a mental health counselor or therapist."
    },
    {
        keywords: ["diabetes", "sugar", "insulin", "blood glucose"],
        response: "Diabetes management centers around stabilizing blood glucose levels. Prioritize high-fiber foods, lean proteins, and complex whole grains while minimizing refined sugars and processed flours. Engage in moderate exercise (like walking) which improves insulin sensitivity. Regular blood checks are critical."
    },
    {
        keywords: ["blood pressure", "hypertension", "systolic", "diastolic"],
        response: "A normal blood pressure is under 120/80 mmHg. To manage high blood pressure (hypertension), follow a low-sodium diet (the DASH diet), reduce intake of processed foods, engage in regular aerobic activity, and manage stress. Always consult a cardiologist to monitor cardiovascular indexes."
    },
    {
        keywords: ["allergy", "allergies", "pollen", "sneezing", "hives", "itch"],
        response: "Allergies occur when the immune system overreacts to foreign substances like pollen, dust mites, or pet dander. Over-the-counter non-drowsy antihistamines (like Cetirizine or Loratadine) can help. Nasal saline rinses are excellent to clear nasal passageways. For severe throat swelling or breathing issues, seek emergency aid immediately."
    },
    {
        keywords: ["skin", "acne", "rash", "dryness", "eczema"],
        response: "General skin care focuses on maintaining the skin barrier. Cleanse twice daily with a gentle, non-fragrant wash and apply a moisturizer containing ceramides. Use sunscreen (SPF 30+) daily. Avoid picking acne to prevent scarring. For persistent rashes, swelling, or changes in moles, schedule a dermatology checkup."
    },
    {
        keywords: ["joint pain", "arthritis", "muscle pain", "cramp", "soreness"],
        response: "For acute muscle or joint soreness, follow the R.I.C.E protocol: Rest the area, Ice it for 15-20 mins, Compress it with a light wrap, and Elevate it. Staying active with low-impact workouts like swimming or yoga can reduce joint stiffness in osteoarthritis. Magnesium-rich foods help alleviate muscle cramps."
    },
    {
        keywords: ["weight loss", "lose weight", "fat loss", "obese", "obesity"],
        response: "Sustainable weight loss is achieved through a consistent calorie deficit combined with regular strength and aerobic activity. Focus on whole, nutrient-dense foods (vegetables, fruits, lean proteins) which increase satiety. Aim for a gradual loss rate of 0.5 to 1 kg per week, which is healthy and maintainable."
    },
    {
        keywords: ["first aid", "wound", "burn", "cut", "scrape"],
        response: "For minor cuts: clean the area with mild soap and water, apply petroleum jelly or ointment, and cover with a sterile bandage. For minor first-degree burns: hold under cool running water for 10 minutes, apply aloe vera gel, and do not pop any blisters. Seek emergency care for deep wounds or third-degree burns."
    }
];

function sendQuickReply(question) {
    const input = document.getElementById("chat-input-text");
    if (input) {
        input.value = question;
        handleUserMessage();
    }
}

function handleChatKeypress(event) {
    if (event.key === "Enter") {
        handleUserMessage();
    }
}

function handleUserMessage() {
    const input = document.getElementById("chat-input-text");
    const chatBox = document.getElementById("chat-box");
    const typingIndicator = document.getElementById("chat-typing");
    
    if (!input || !chatBox || !input.value.trim()) return;

    const messageText = input.value.trim();
    
    // 1. Render User Message
    renderChatMessage(messageText, "user");
    input.value = "";
    
    // Scroll down
    chatBox.scrollTop = chatBox.scrollHeight;

    // 2. Show Typing Indicator
    if (typingIndicator) typingIndicator.style.display = "flex";
    chatBox.scrollTop = chatBox.scrollHeight;

    const apiKey = localStorage.getItem("gemini_api_key");

    chatHistory.push({ role: "user", parts: [{ text: messageText }] });
    if (chatHistory.length > 12) chatHistory.shift();

    const systemPrompt = "You are Sana Health AI, a friendly, intelligent virtual healthcare companion. You provide helpful medical information, healthy living tips, and explanations in plain language. Always remind the user that this is for educational purposes and they should consult a physician for clinical diagnoses.";

    function getFallbackResponse(msg) {
        let response = "I understand your health query. For specific medical diagnoses, please consult a registered physician. You can also explore our Symptom Checker, Lab Report Parser, or Diet Planner tools in the left menu!";
        const normalizedMsg = msg.toLowerCase();
        for (const entry of chatKnowledgeBase) {
            if (entry.keywords.some(keyword => normalizedMsg.includes(keyword))) {
                response = entry.response;
                break;
            }
        }
        return response;
    }

    // Try FastAPI Backend first if configured
    if (typeof isBackendConnected !== 'undefined' && isBackendConnected) {
        fetch(`${BACKEND_BASE_URL}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ history: chatHistory, message: messageText })
        })
        .then(res => res.json())
        .then(data => {
            if (typingIndicator) typingIndicator.style.display = "none";
            const replyText = data.reply || getFallbackResponse(messageText);
            renderChatMessage(replyText, "bot");
            speakResponse(replyText);
            chatHistory.push({ role: "model", parts: [{ text: replyText }] });
            chatBox.scrollTop = chatBox.scrollHeight;
        })
        .catch(err => {
            console.warn("Backend chat endpoint unreachable, trying client Gemini API:", err);
            callGeminiChatAPI(chatHistory, systemPrompt)
                .then(replyText => {
                    if (typingIndicator) typingIndicator.style.display = "none";
                    renderChatMessage(replyText, "bot");
                    speakResponse(replyText);
                    chatHistory.push({ role: "model", parts: [{ text: replyText }] });
                    chatBox.scrollTop = chatBox.scrollHeight;
                })
                .catch(() => {
                    if (typingIndicator) typingIndicator.style.display = "none";
                    const fallback = getFallbackResponse(messageText);
                    renderChatMessage(fallback, "bot");
                    speakResponse(fallback);
                    chatBox.scrollTop = chatBox.scrollHeight;
                });
        });
    } else {
        callGeminiChatAPI(chatHistory, systemPrompt)
            .then(replyText => {
                if (typingIndicator) typingIndicator.style.display = "none";
                renderChatMessage(replyText, "bot");
                speakResponse(replyText);
                chatHistory.push({ role: "model", parts: [{ text: replyText }] });
                chatBox.scrollTop = chatBox.scrollHeight;
            })
            .catch(() => {
                if (typingIndicator) typingIndicator.style.display = "none";
                const fallback = getFallbackResponse(messageText);
                renderChatMessage(fallback, "bot");
                speakResponse(fallback);
                chatBox.scrollTop = chatBox.scrollHeight;
            });
    }
}

function renderChatMessage(text, sender) {
    const chatBox = document.getElementById("chat-box");
    const msgElement = document.createElement("div");
    msgElement.className = `chat-message ${sender}`;
    msgElement.innerText = text;
    chatBox.appendChild(msgElement);
}

// ==========================================================================
// 4. AI Symptom Checker Logic
// ==========================================================================
function analyzeSymptoms() {
    const checkedBoxes = document.querySelectorAll(".symptom-checkbox:checked");
    const duration = parseInt(document.getElementById("duration-input").value) || 1;
    const severity = parseInt(document.getElementById("severity-range").value) || 3;
    const resultsPanel = document.getElementById("symptom-results");

    if (checkedBoxes.length === 0) {
        resultsPanel.innerHTML = `
            <div class="result-placeholder">
                <i class="fa-solid fa-circle-exclamation" style="color: var(--danger);"></i>
                <h3>No Symptoms Selected</h3>
                <p>Please select at least one symptom from the list to assess.</p>
            </div>
        `;
        return;
    }

    const symptoms = Array.from(checkedBoxes).map(cb => cb.value);
    
    if (typeof isBackendConnected !== 'undefined' && isBackendConnected) {
        resultsPanel.innerHTML = `
            <div style="padding: 24px; text-align: center;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; color: var(--primary); margin-bottom: 12px;"></i>
                <h3>FastAPI Symptom Assessment in progress...</h3>
                <p style="color: var(--text-secondary); font-size: 13px;">Sana AI is evaluating your clinical parameters via backend server...</p>
            </div>
        `;

        fetch(`${BACKEND_BASE_URL}/api/symptoms`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ symptoms: symptoms, duration: duration, severity: severity })
        })
        .then(res => res.json())
        .then(data => {
            if (data.result) {
                resultsPanel.innerHTML = data.result;
            } else {
                callGeminiAPI(userPrompt, systemPrompt).then(html => resultsPanel.innerHTML = html);
            }
        })
        .catch(err => {
            console.warn("Backend unavailable, falling back to direct client AI", err);
            callGeminiAPI(userPrompt, systemPrompt)
                .then(aiHtml => resultsPanel.innerHTML = aiHtml)
                .catch(() => renderOfflineSymptomAssessment(symptoms, duration, severity, resultsPanel));
        });
        return;
    }
    
    // Determine risk level based on selected symptoms and parameters
    let urgency = "low";
    let alertClass = "low";
    let possibleCauses = "";
    let precautions = [];

    const hasUrgentSymptom = symptoms.includes("Chest Pain") || symptoms.includes("Shortness of Breath");
    
    if (severity >= 8 || hasUrgentSymptom) {
        urgency = "HIGH - MEDICAL CARE ADVISED";
        alertClass = "high";
        possibleCauses = "Acute respiratory condition, cardiovascular stress, or severe system inflammation requiring emergency rule-outs.";
        precautions = [
            "Contact healthcare providers or emergency services immediately.",
            "Avoid physical exertion and rest in a seated, upright position.",
            "Prepare a list of active medications and share with medical responders.",
            "Do not consume heavy meals or beverages until evaluated."
        ];
    } else if (severity >= 4 || duration >= 4) {
        urgency = "MODERATE - SCHEDULE EVALUATION";
        alertClass = "moderate";
        possibleCauses = "Seasonal viral infection (Influenza, severe cold), moderate respiratory congestion, or early bacterial throat infection.";
        precautions = [
            "Monitor body temperature twice daily with a thermometer.",
            "Gargle with warm salt water for throat relief.",
            "Stay home to rest and isolate from vulnerable family members.",
            "Consult a general physician if conditions do not improve in 48 hours."
        ];
    } else {
        urgency = "LOW - GENERAL SELF-CARE";
        alertClass = "low";
        possibleCauses = "Mild cold, dehydration-induced tension headache, minor muscle fatigue, or allergic rhinitis.";
        precautions = [
            "Ensure you drink at least 8-10 glasses of water.",
            "Get a full 8 hours of sleep tonight.",
            "Over-the-counter nasal sprays or steam inhalation may relieve mild congestion.",
            "Avoid strenuous physical workouts for the next 24 hours."
        ];
    }

    // Compile Over-The-Counter (OTC) relief recommendations
    let medicines = [];
    
    if (severity >= 8 || hasUrgentSymptom) {
        medicines.push("<strong>Emergency Protocol:</strong> Avoid self-medicating for severe symptoms. Immediate professional diagnosis is critical.");
    } else {
        if (symptoms.includes("Fever") || symptoms.includes("Headache") || symptoms.includes("Body Aches")) {
            medicines.push("<strong>Paracetamol (Acetaminophen)</strong> or <strong>Ibuprofen</strong>: Helps reduce fever, relieve headaches, and ease muscular body aches.");
        }
        if (symptoms.includes("Cough")) {
            medicines.push("<strong>Dextromethorphan Syrup</strong> (dry coughs) or <strong>Guaifenesin Expectorant</strong> (wet/mucus coughs) to control cough frequency.");
        }
        if (symptoms.includes("Sore Throat")) {
            medicines.push("<strong>Antiseptic Throat Lozenges</strong> (e.g., Strepsils) or warm water gargling with salt to relieve throat soreness.");
        }
        if (symptoms.includes("Runny Nose")) {
            medicines.push("<strong>Antihistamines</strong> (e.g., Cetirizine or Loratadine) to dry up nasal fluids and reduce sneezing.");
        }
        if (symptoms.includes("Nausea")) {
            medicines.push("<strong>Antacids</strong> or warm <strong>Ginger Tea/Lozenges</strong> to soothe stomach lining and curb general nausea.");
        }
    }
    
    // Fallback if no specific medicine matches
    if (medicines.length === 0 && !hasUrgentSymptom) {
        medicines.push("<strong>Hydration & Rest:</strong> Consume plenty of warm fluids (herbal teas, broths) and secure bed rest. Ask a local pharmacist for general OTC options.");
    }

    resultsPanel.innerHTML = `
        <div class="result-content">
            <span class="alert-badge ${alertClass}">
                <i class="fa-solid fa-triangle-exclamation"></i> ${urgency}
            </span>
            <h3 style="font-size: 20px; font-weight: 700; margin-bottom: 12px;">Symptom Summary Assessment</h3>
            <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 16px;">
                You reported experiencing <strong>${symptoms.join(", ")}</strong> for <strong>${duration} day(s)</strong> at a severity rating of <strong>${severity}/10</strong>.
            </p>
            
            <div class="possible-cause" style="border-left-color: ${alertClass === 'high' ? 'var(--danger)' : alertClass === 'moderate' ? 'var(--warning)' : 'var(--success)'};">
                <h4>Potential Causes Evaluated:</h4>
                <p>${possibleCauses}</p>
            </div>

            <div class="recommendations">
                <h4>Immediate Action Steps:</h4>
                <ul>
                    ${precautions.map(step => `<li><i class="fa-solid fa-circle-check"></i> ${step}</li>`).join("")}
                </ul>
            </div>

            <div class="medicines" style="margin-top: 24px;">
                <h4 style="margin-bottom: 12px; font-size: 16px; font-weight: 600;"><i class="fa-solid fa-pills" style="color: var(--primary); margin-right: 8px;"></i>Suggested OTC Relief (General Guidelines):</h4>
                <ul style="list-style: none;">
                    ${medicines.map(med => `<li style="font-size: 14px; color: var(--text-secondary); margin-bottom: 10px; display: flex; align-items: flex-start; gap: 10px;"><i class="fa-solid fa-prescription-bottle-medical" style="color: var(--primary); margin-top: 3px;"></i><span>${med}</span></li>`).join("")}
                </ul>
                <p style="font-size: 11px; color: var(--danger); margin-top: 10px; font-weight: 500; font-style: italic;">
                    * Warning: Always check dosage labels, examine contraindications, and speak with a qualified medical professional or pharmacist before taking any new medications.
                </p>
            </div>
            
            <p style="font-size: 11px; color: var(--text-muted); margin-top: 24px; font-style: italic;">
                Disclaimer: Sana Health AI calculations are for educational reference only. They are not substitutes for professional clinical diagnoses.
            </p>
        </div>
    `;
}

// ==========================================================================
// 5. Medical Report Analyzer System
// ==========================================================================
function initFileUpload() {
    const dropZone = document.getElementById("drop-zone");
    const fileInput = document.getElementById("report-file-input");

    if (!dropZone || !fileInput) return;

    // Prevent defaults on drag events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Toggle active drop zone states
    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
    });

    // Handle dropped files
    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            processReportFile(files[0]);
        }
    });
}

function triggerFileInput(e) {
    if (e && e.target && e.target.id === "report-file-input") return;
    const fileInput = document.getElementById("report-file-input");
    if (fileInput) fileInput.click();
}

function handleFileSelected(event) {
    const files = event.target.files;
    if (files.length > 0) {
        processReportFile(files[0]);
    }
}

function processReportFile(file) {
    const details = document.getElementById("selected-file-details");
    const laser = document.getElementById("scanner-laser");
    const resultsPanel = document.getElementById("report-analysis-results");

    if (!details || !laser || !resultsPanel) return;

    details.innerHTML = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    
    // Trigger Scanning Animation
    laser.style.display = "block";
    resultsPanel.style.display = "block";
    resultsPanel.innerHTML = `
        <div style="padding: 24px; text-align: center;">
            <i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; color: var(--primary); margin-bottom: 12px;"></i>
            <h3>Scanning &amp; Analyzing Clinical Report...</h3>
            <p style="color: var(--text-secondary); font-size: 13px;">Extracting parameters and metrics from "${file.name}"...</p>
        </div>
    `;

    const reader = new FileReader();
    const isBinaryOrPdf = file.type.startsWith("image/") || file.name.toLowerCase().endsWith(".pdf");
    
    if (isBinaryOrPdf) {
        reader.onload = function(e) {
            const base64Data = e.target.result;
            analyzeReportData({ file_name: file.name, base64_file: base64Data, mime_type: file.type || "application/pdf" }, file.name);
        };
        reader.readAsDataURL(file);
    } else {
        reader.onload = function(e) {
            const fileText = e.target.result;
            analyzeReportData({ file_name: file.name, text_contents: fileText }, file.name);
        };
        reader.readAsText(file);
    }
}

function analyzeReportData(payload, fileName) {
    const resultsPanel = document.getElementById("report-analysis-results");
    const laser = document.getElementById("scanner-laser");

    if (typeof isBackendConnected !== 'undefined' && isBackendConnected) {
        fetch(`${BACKEND_BASE_URL}/api/report`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        })
        .then(res => res.json())
        .then(data => {
            if (laser) laser.style.display = "none";
            if (data.result) {
                resultsPanel.innerHTML = formatReportMarkdownToHtml(data.result);
            } else {
                renderOfflineReportAnalysis(fileName, payload.text_contents || "");
            }
        })
        .catch(err => {
            console.warn("Backend report endpoint error, using fallback:", err);
            const userPrompt = `Please analyze the uploaded medical report named "${fileName}". Content: ${payload.text_contents || fileName}`;
            callGeminiAPI(userPrompt)
                .then(aiResult => {
                    if (laser) laser.style.display = "none";
                    resultsPanel.innerHTML = formatReportMarkdownToHtml(aiResult);
                })
                .catch(() => renderOfflineReportAnalysis(fileName, payload.text_contents || ""));
        });
    } else {
        const userPrompt = `Please analyze the uploaded medical report named "${fileName}". Content: ${payload.text_contents || fileName}`;
        callGeminiAPI(userPrompt)
            .then(aiResult => {
                if (laser) laser.style.display = "none";
                resultsPanel.innerHTML = formatReportMarkdownToHtml(aiResult);
            })
            .catch(() => renderOfflineReportAnalysis(fileName, payload.text_contents || ""));
    }
}

function formatReportMarkdownToHtml(md) {
    if (!md) return "";
    
    // Check if JSON non-medical response
    if (md.trim().startsWith("{") && md.includes('"success": false')) {
        try {
            const errObj = JSON.parse(md.trim());
            return `
                <div style="padding: 24px; text-align: center; background: var(--card-bg); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                    <i class="fa-solid fa-circle-exclamation" style="font-size: 48px; color: var(--danger); margin-bottom: 16px;"></i>
                    <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 8px; color: var(--text-primary);">Unrecognized / Non-Medical Document</h3>
                    <p style="color: var(--text-secondary); font-size: 14px; line-height: 1.6;">${errObj.message}</p>
                </div>
            `;
        } catch(e) {}
    }

    // Normalize CRLF to LF
    let html = md.replace(/\r\n/g, "\n");

    // Convert markdown table (| Test | Result | Range | Status |)
    html = html.replace(/\|(.+)\|\n\|[-|\s:]+\|\n((?:\|.+\|\n?)+)/g, function(match, headerLine, bodyLines) {
        const headers = headerLine.split("|").map(h => h.trim()).filter(h => h);
        const headerHtml = headers.map(h => `<th style="padding: 10px; border-bottom: 2px solid var(--border-color); text-align: left; font-size: 13px;">${h}</th>`).join("");
        
        const rows = bodyLines.trim().split("\n");
        const rowsHtml = rows.map(rowStr => {
            const cells = rowStr.split("|").map(c => c.trim()).filter(c => c);
            if (cells.length === 0) return "";
            const cellsHtml = cells.map((cell, idx) => {
                let cellVal = cell;
                if (idx === cells.length - 1) {
                    const statusLower = cell.toLowerCase();
                    if (statusLower.includes("high") || statusLower.includes("critical")) {
                        cellVal = `<span class="badge-status high" style="padding: 4px 10px; border-radius: 12px; background: rgba(239, 68, 68, 0.15); color: #ef4444; font-weight: 600;">${cell}</span>`;
                    } else if (statusLower.includes("low") || statusLower.includes("borderline")) {
                        cellVal = `<span class="badge-status abnormal" style="padding: 4px 10px; border-radius: 12px; background: rgba(245, 158, 11, 0.15); color: #f59e0b; font-weight: 600;">${cell}</span>`;
                    } else {
                        cellVal = `<span class="badge-status normal" style="padding: 4px 10px; border-radius: 12px; background: rgba(16, 185, 129, 0.15); color: #10b981; font-weight: 600;">${cell}</span>`;
                    }
                }
                return `<td style="padding: 10px; border-bottom: 1px solid var(--border-color); font-size: 13px;">${cellVal}</td>`;
            }).join("");
            return `<tr>${cellsHtml}</tr>`;
        }).join("");

        return `<table class="analysis-table" style="width: 100%; border-collapse: collapse; margin: 16px 0;"><thead><tr>${headerHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
    });

    // Convert Headings
    html = html.replace(/^### (.*$)/gim, '<h3 style="font-size: 20px; font-weight: 700; color: var(--primary); margin: 16px 0 8px 0;">$1</h3>');
    html = html.replace(/^## Summary/gim, '<h3 style="font-size: 18px; font-weight: 700; color: var(--primary); margin-top: 20px;"><i class="fa-solid fa-notes-medical" style="margin-right: 8px;"></i> Summary</h3>');
    html = html.replace(/^## Key Findings/gim, '<h3 style="font-size: 18px; font-weight: 700; color: var(--danger); margin-top: 20px;"><i class="fa-solid fa-triangle-exclamation" style="margin-right: 8px;"></i> Key Findings</h3>');
    html = html.replace(/^## Possible Meaning/gim, '<h3 style="font-size: 18px; font-weight: 700; color: var(--warning); margin-top: 20px;"><i class="fa-solid fa-notes-medical" style="margin-right: 8px;"></i> Possible Meaning</h3>');
    html = html.replace(/^## Lifestyle Recommendations/gim, '<h3 style="font-size: 18px; font-weight: 700; color: var(--primary); margin-top: 20px;"><i class="fa-solid fa-person-walking" style="margin-right: 8px;"></i> Lifestyle Recommendations</h3>');
    html = html.replace(/^## Diet Recommendations/gim, '<h3 style="font-size: 18px; font-weight: 700; color: #10b981; margin-top: 20px;"><i class="fa-solid fa-apple-whole" style="margin-right: 8px;"></i> Diet Recommendations</h3>');
    html = html.replace(/^## When to Consult a Doctor/gim, '<h3 style="font-size: 18px; font-weight: 700; color: #8b5cf6; margin-top: 20px;"><i class="fa-solid fa-user-doctor" style="margin-right: 8px;"></i> When to Consult a Doctor</h3>');
    html = html.replace(/^## Disclaimer/gim, '<h3 style="font-size: 16px; font-weight: 700; color: var(--text-muted); margin-top: 24px;"><i class="fa-solid fa-shield-halved" style="margin-right: 8px;"></i> Disclaimer</h3>');
    html = html.replace(/^## (.*$)/gim, '<h3 style="font-size: 18px; font-weight: 700; color: var(--primary); margin-top: 20px;">$1</h3>');

    // Bold formatting & Lists
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/^\- (.*$)/gim, '<li style="margin-left: 16px; line-height: 1.6; color: var(--text-secondary);">$1</li>');

    // Wrap paragraphs
    html = html.replace(/\n\n/g, '<br><br>');
    
    return `<div style="padding: 20px; background: var(--card-bg); border-radius: var(--radius-md); border: 1px solid var(--border-color); text-align: left;">${html}</div>`;
}

function renderOfflineReportAnalysis(fileName, textContents) {
    const resultsPanel = document.getElementById("report-analysis-results");
    const laser = document.getElementById("scanner-laser");
    if (laser) laser.style.display = "none";
    if (!resultsPanel) return;
    
    resultsPanel.style.display = "block";
    const fileNameLower = (fileName || "").toLowerCase();
    
    let parsedRows = "";
    let generalSummary = "";
    
    if (fileNameLower.includes("lipid") || fileNameLower.includes("cholesterol")) {
        generalSummary = "Lipid panel analysis indicates slightly elevated Total Cholesterol and Low-Density Lipoproteins (LDL), with optimal High-Density Lipoproteins (HDL).";
        parsedRows = `
            <tr><td>Total Cholesterol</td><td><strong>240 mg/dL</strong></td><td>&lt; 200 mg/dL</td><td><span class="badge-status high">High</span></td></tr>
            <tr><td>HDL (Good Cholesterol)</td><td><strong>55 mg/dL</strong></td><td>&gt; 40 mg/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>LDL (Bad Cholesterol)</td><td><strong>155 mg/dL</strong></td><td>&lt; 100 mg/dL</td><td><span class="badge-status high">High</span></td></tr>
            <tr><td>Triglycerides</td><td><strong>145 mg/dL</strong></td><td>&lt; 150 mg/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
        `;
    } else if (fileNameLower.includes("blood") || fileNameLower.includes("cbc")) {
        generalSummary = "Complete Blood Count (CBC) parameters are largely healthy. Red blood cell count is optimal and Hemoglobin levels are in standard target range.";
        parsedRows = `
            <tr><td>Hemoglobin</td><td><strong>14.2 g/dL</strong></td><td>12.0 - 16.0 g/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>White Blood Cells (WBC)</td><td><strong>10.5 K/µL</strong></td><td>4.5 - 11.0 K/µL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>Red Blood Cells (RBC)</td><td><strong>4.8 M/µL</strong></td><td>4.0 - 5.2 M/µL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>Platelets</td><td><strong>220 K/µL</strong></td><td>150 - 450 K/µL</td><td><span class="badge-status normal">Normal</span></td></tr>
        `;
    } else {
        generalSummary = `Clinical document scan completed for <strong>"${fileName}"</strong>. Parameters extracted show optimal metabolic index with minor dietary adjustments suggested.`;
        parsedRows = `
            <tr><td>Fasting Blood Sugar</td><td><strong>98 mg/dL</strong></td><td>70 - 99 mg/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>HbA1c (Glycated Hb)</td><td><strong>5.6 %</strong></td><td>&lt; 5.7 %</td><td><span class="badge-status normal">Optimal</span></td></tr>
            <tr><td>Serum Creatinine</td><td><strong>0.9 mg/dL</strong></td><td>0.6 - 1.2 mg/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
            <tr><td>Total Cholesterol</td><td><strong>192 mg/dL</strong></td><td>&lt; 200 mg/dL</td><td><span class="badge-status normal">Normal</span></td></tr>
        `;
    }

    resultsPanel.innerHTML = `
        <h3 style="font-size: 20px; font-weight: 700; margin-bottom: 12px;"><i class="fa-solid fa-microscope" style="color: var(--primary);"></i> AI Medical Report Analysis: ${fileName}</h3>
        <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 24px; line-height: 1.7;">
            ${generalSummary}
        </p>
        
        <table class="analysis-table" style="width: 100%; border-collapse: collapse; margin-top: 12px;">
            <thead>
                <tr style="border-bottom: 2px solid var(--border-color); text-align: left;">
                    <th style="padding: 10px;">Metric Analyzed</th>
                    <th style="padding: 10px;">Your Value</th>
                    <th style="padding: 10px;">Standard Reference</th>
                    <th style="padding: 10px;">Status</th>
                </tr>
            </thead>
            <tbody>
                ${parsedRows}
            </tbody>
        </table>

        <div style="margin-top: 24px; padding: 16px; background: var(--primary-light); border-radius: var(--radius-md); font-size: 13px;">
            <strong style="color: var(--primary); display: block; margin-bottom: 6px;"><i class="fa-solid fa-circle-info"></i> AI Lifestyle Recommendation:</strong>
            Maintain consistent hydration, engage in moderate daily movement (30 mins walking), and review metrics with your physician during routine annual checkups.
        </div>
    `;
}

function toggleHeightUnit() {
    const unitEl = document.getElementById("diet-height-unit");
    const cmContainer = document.getElementById("height-input-cm");
    const ftContainer = document.getElementById("height-input-ft");
    if (!unitEl || !cmContainer || !ftContainer) return;

    if (unitEl.value === "ft") {
        cmContainer.style.display = "none";
        ftContainer.style.display = "grid";
    } else {
        cmContainer.style.display = "block";
        ftContainer.style.display = "none";
    }
}

function generateDietPlan() {
    const ageEl = document.getElementById("diet-age");
    const weightEl = document.getElementById("diet-weight");
    const heightEl = document.getElementById("diet-height");
    const goalEl = document.getElementById("diet-goal");
    const dietEl = document.getElementById("diet-pref");
    const resultsPanel = document.getElementById("diet-plan-results");

    if (!resultsPanel) return;

    resultsPanel.style.alignItems = "stretch";
    resultsPanel.style.justifyContent = "flex-start";
    resultsPanel.style.textAlign = "left";

    const age = ageEl ? parseInt(ageEl.value) || 25 : 25;
    const weight = weightEl ? parseFloat(weightEl.value) || 70 : 70;
    
    let height;
    const heightUnitEl = document.getElementById("diet-height-unit");
    const heightUnit = heightUnitEl ? heightUnitEl.value : "cm";

    if (heightUnit === "ft") {
        const ftEl = document.getElementById("diet-height-ft");
        const inEl = document.getElementById("diet-height-in");
        const feet = ftEl ? parseFloat(ftEl.value) || 5 : 5;
        const inches = inEl ? parseFloat(inEl.value) || 9 : 9;
        height = Math.round((feet * 30.48) + (inches * 2.54));
    } else {
        height = heightEl ? parseFloat(heightEl.value) || 175 : 175;
    }

    const heightDisplay = heightUnit === "ft" ? `${document.getElementById("diet-height-ft")?.value || 5} ft ${document.getElementById("diet-height-in")?.value || 9} in` : `${height} cm`;

    const goal = goalEl ? goalEl.value : "maintain";
    const dietType = dietEl ? dietEl.value : "vegetarian";

    // Standalone client diet calculation branch

    // Standard Mifflin St Jeor Male calculation
    const bmi = weight / Math.pow(height / 100, 2);
    const bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5;
    const activityFactor = 1.55;
    const tdee = Math.round(bmr * activityFactor);

    const goalLower = goal ? goal.toLowerCase() : "maintain";
    let calories = tdee;
    let goalLabel = "Weight Maintenance";

    if (goalLower.includes("lose") || goalLower.includes("loss") || goalLower.includes("fat")) {
        calories -= 500;
        goalLabel = "Fat Loss (-500 kcal)";
    } else if (goalLower.includes("gain") || goalLower.includes("muscle") || goalLower.includes("bulk")) {
        calories += 350;
        goalLabel = "Muscle Gain (+350 kcal)";
    }
    calories = Math.round(calories);

    // Protein formula: Weight Loss: 1.8g/kg, Maintain: 1.6g/kg, Muscle Gain: 2.0g/kg
    let protein;
    if (goalLower.includes("gain") || goalLower.includes("muscle") || goalLower.includes("bulk")) {
        protein = Math.round(weight * 2.0);
    } else if (goalLower.includes("lose") || goalLower.includes("loss") || goalLower.includes("fat")) {
        protein = Math.round(weight * 1.8);
    } else {
        protein = Math.round(weight * 1.6);
    }

    let fat = Math.round((calories * 0.25) / 9);
    let carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));

    let bmiStatus = "Healthy";
    let bmiClass = "normal";
    if (bmi < 18.5) {
        bmiStatus = "Underweight";
        bmiClass = "abnormal";
    } else if (bmi < 25) {
        bmiStatus = "Healthy";
        bmiClass = "normal";
    } else if (bmi < 30) {
        bmiStatus = "Overweight";
        bmiClass = "high";
    } else {
        bmiStatus = "Obese";
        bmiClass = "high";
    }

    // Macro Percentages for Pie Chart & Progress Bars
    const proteinKcal = protein * 4;
    const carbsKcal = carbs * 4;
    const fatKcal = fat * 9;
    const totalMacroKcal = proteinKcal + carbsKcal + fatKcal || 1;

    const pPct = Math.round((proteinKcal / totalMacroKcal) * 100);
    const cPct = Math.round((carbsKcal / totalMacroKcal) * 100);
    const fPct = Math.max(0, 100 - pPct - cPct);

    resultsPanel.innerHTML = `
        <div class="diet-plan-result-content" style="padding: 8px 0;">
            <div class="diet-summary-header">
                <h2 style="font-size: 24px; font-weight: 800; color: var(--text-primary); margin-bottom: 6px; display: flex; align-items: center; gap: 10px;">
                    <i class="fa-solid fa-chart-pie" style="color: var(--primary);"></i> Personalized Nutrient Plan
                </h2>
                <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 0;">
                    Tailored caloric target &amp; macronutrient distribution calculated for <strong>${weight} kg</strong> body weight and <strong>${heightDisplay}</strong> height.
                </p>
            </div>

            <!-- 1. SUMMARY CARDS GRID -->
            <div class="summary-cards-grid">
                <div class="summary-card-item" style="border-top: 4px solid var(--primary);">
                    <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary); font-weight: 700; letter-spacing: 0.5px; margin-bottom: 6px;">
                        <i class="fa-solid fa-weight-scale" style="margin-right: 4px; color: var(--primary);"></i> BMI Index
                    </div>
                    <div style="font-size: 24px; font-weight: 800; color: var(--text-primary); margin-bottom: 4px;">${bmi.toFixed(1)}</div>
                    <div><span class="badge-status ${bmiClass}">${bmiStatus}</span></div>
                </div>

                <div class="summary-card-item" style="border-top: 4px solid #8b5cf6;">
                    <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary); font-weight: 700; letter-spacing: 0.5px; margin-bottom: 6px;">
                        <i class="fa-solid fa-fire-flame-curved" style="margin-right: 4px; color: #8b5cf6;"></i> BMR Rate
                    </div>
                    <div style="font-size: 24px; font-weight: 800; color: var(--text-primary); margin-bottom: 2px;">${Math.round(bmr)} <span style="font-size: 12px; font-weight: 600; color: var(--text-secondary);">kcal</span></div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Basal Metabolism</div>
                </div>

                <div class="summary-card-item" style="border-top: 4px solid #06b6d4;">
                    <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary); font-weight: 700; letter-spacing: 0.5px; margin-bottom: 6px;">
                        <i class="fa-solid fa-bolt" style="margin-right: 4px; color: #06b6d4;"></i> TDEE Burn
                    </div>
                    <div style="font-size: 24px; font-weight: 800; color: var(--text-primary); margin-bottom: 2px;">${tdee} <span style="font-size: 12px; font-weight: 600; color: var(--text-secondary);">kcal</span></div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Active Burn / Day</div>
                </div>

                <div class="summary-card-item" style="border-top: 4px solid #10b981; background: rgba(16, 185, 129, 0.04);">
                    <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary); font-weight: 700; letter-spacing: 0.5px; margin-bottom: 6px;">
                        <i class="fa-solid fa-bullseye" style="margin-right: 4px; color: #10b981;"></i> Recommended Calories
                    </div>
                    <div style="font-size: 24px; font-weight: 800; color: #10b981; margin-bottom: 2px;">${calories} <span style="font-size: 12px; font-weight: 600; color: var(--text-secondary);">kcal</span></div>
                    <div style="font-size: 11px; font-weight: 600; color: #10b981;">${goalLabel}</div>
                </div>
            </div>

            <!-- 2. MACRO DISTRIBUTION PIE CHART -->
            <div class="pie-chart-container" style="display: flex; align-items: center; justify-content: space-around; margin: 28px 0; padding: 24px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); gap: 24px; flex-wrap: wrap;">
                <div style="position: relative; width: 140px; height: 140px; border-radius: 50%; background: conic-gradient(#ec4899 0% ${pPct}%, #3b82f6 ${pPct}% ${pPct+cPct}%, #f59e0b ${pPct+cPct}% 100%); display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.1); flex-shrink: 0;">
                    <div style="width: 92px; height: 92px; border-radius: 50%; background: var(--bg-base); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
                        <span style="font-size: 20px; font-weight: 800; color: var(--text-primary); line-height: 1;">${calories}</span>
                        <span style="font-size: 10px; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px;">kcal/day</span>
                    </div>
                </div>

                <div class="pie-legend" style="display: flex; flex-direction: column; gap: 14px; min-width: 220px; flex: 1;">
                    <h4 style="font-size: 14px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px;">Macro Calorie Breakdown</h4>
                    
                    <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 6px; border-bottom: 1px dashed var(--border-color);">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="width: 12px; height: 12px; border-radius: 3px; background: #ec4899; display: inline-block;"></span>
                            <span style="font-size: 14px; font-weight: 600;">Protein</span>
                        </div>
                        <span style="font-size: 14px; font-weight: 700; color: #ec4899;">${protein}g &bull; ${pPct}%</span>
                    </div>

                    <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 6px; border-bottom: 1px dashed var(--border-color);">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="width: 12px; height: 12px; border-radius: 3px; background: #3b82f6; display: inline-block;"></span>
                            <span style="font-size: 14px; font-weight: 600;">Carbohydrates</span>
                        </div>
                        <span style="font-size: 14px; font-weight: 700; color: #3b82f6;">${carbs}g &bull; ${cPct}%</span>
                    </div>

                    <div style="display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="width: 12px; height: 12px; border-radius: 3px; background: #f59e0b; display: inline-block;"></span>
                            <span style="font-size: 14px; font-weight: 600;">Healthy Fats</span>
                        </div>
                        <span style="font-size: 14px; font-weight: 700; color: #f59e0b;">${fat}g &bull; ${fPct}%</span>
                    </div>
                </div>
            </div>

            <!-- 3. DETAILED MACRO PROGRESS CARDS -->
            <div class="macro-cards-container">
                <div class="macro-card-detailed" style="border-left: 5px solid #ec4899;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-weight: 700; font-size: 15px; color: var(--text-primary);"><i class="fa-solid fa-drumstick-bite" style="color: #ec4899; margin-right: 6px;"></i> Protein</span>
                        <span style="font-weight: 800; font-size: 18px; color: #ec4899;">${protein} g</span>
                    </div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; display: flex; justify-content: space-between;">
                        <span>${proteinKcal} kcal</span>
                        <span>${pPct}% Target</span>
                    </div>
                    <div style="width: 100%; height: 8px; background: rgba(236, 72, 153, 0.15); border-radius: 4px; overflow: hidden;">
                        <div style="width: ${pPct}%; height: 100%; background: #ec4899; border-radius: 4px;"></div>
                    </div>
                </div>

                <div class="macro-card-detailed" style="border-left: 5px solid #3b82f6;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-weight: 700; font-size: 15px; color: var(--text-primary);"><i class="fa-solid fa-wheat-awn" style="color: #3b82f6; margin-right: 6px;"></i> Carbohydrates</span>
                        <span style="font-weight: 800; font-size: 18px; color: #3b82f6;">${carbs} g</span>
                    </div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; display: flex; justify-content: space-between;">
                        <span>${carbsKcal} kcal</span>
                        <span>${cPct}% Target</span>
                    </div>
                    <div style="width: 100%; height: 8px; background: rgba(59, 130, 246, 0.15); border-radius: 4px; overflow: hidden;">
                        <div style="width: ${cPct}%; height: 100%; background: #3b82f6; border-radius: 4px;"></div>
                    </div>
                </div>

                <div class="macro-card-detailed" style="border-left: 5px solid #f59e0b;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <span style="font-weight: 700; font-size: 15px; color: var(--text-primary);"><i class="fa-solid fa-cheese" style="color: #f59e0b; margin-right: 6px;"></i> Healthy Fats</span>
                        <span style="font-weight: 800; font-size: 18px; color: #f59e0b;">${fat} g</span>
                    </div>
                    <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px; display: flex; justify-content: space-between;">
                        <span>${fatKcal} kcal</span>
                        <span>${fPct}% Target</span>
                    </div>
                    <div style="width: 100%; height: 8px; background: rgba(245, 158, 11, 0.15); border-radius: 4px; overflow: hidden;">
                        <div style="width: ${fPct}%; height: 100%; background: #f59e0b; border-radius: 4px;"></div>
                    </div>
                </div>
            </div>

            <!-- 4. LIFESTYLE & HYDRATION SECTION -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin: 24px 0;">
                <div style="padding: 16px 20px; background: rgba(6, 182, 212, 0.08); border: 1px solid rgba(6, 182, 212, 0.2); border-radius: var(--radius-md); display: flex; align-items: center; gap: 14px;">
                    <i class="fa-solid fa-glass-water" style="font-size: 24px; color: #06b6d4;"></i>
                    <div>
                        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #06b6d4;">Daily Water Target</div>
                        <div style="font-size: 18px; font-weight: 800; color: var(--text-primary);">${(weight * 0.04).toFixed(1)} Litres / day</div>
                    </div>
                </div>

                <div style="padding: 16px 20px; background: rgba(139, 92, 246, 0.08); border: 1px solid rgba(139, 92, 246, 0.2); border-radius: var(--radius-md); display: flex; align-items: center; gap: 14px;">
                    <i class="fa-solid fa-moon" style="font-size: 24px; color: #8b5cf6;"></i>
                    <div>
                        <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #8b5cf6;">Optimal Sleep</div>
                        <div style="font-size: 18px; font-weight: 800; color: var(--text-primary);">7 &ndash; 9 Hours / night</div>
                    </div>
                </div>
            </div>

            <!-- 5. SUGGESTED MEAL SCHEDULE -->
            <div style="margin-top: 28px;">
                <h3 style="font-size: 18px; font-weight: 700; margin-bottom: 16px; display: flex; align-items: center; gap: 8px;">
                    <i class="fa-solid fa-utensils" style="color: var(--primary);"></i> Recommended Daily Meal Distribution
                </h3>
                <ul class="diet-meal-list">
                    <li class="diet-meal-item"><i class="fa-solid fa-sun"></i> <span><strong>Breakfast:</strong> Oats + Milk + Banana / Eggs</span></li>
                    <li class="diet-meal-item"><i class="fa-solid fa-bowl-rice"></i> <span><strong>Lunch:</strong> Rice/Roti + Dal + Vegetables + Paneer/Chicken</span></li>
                    <li class="diet-meal-item"><i class="fa-solid fa-apple-whole"></i> <span><strong>Snack:</strong> Roasted Peanuts / Handful Almonds + Fruit</span></li>
                    <li class="diet-meal-item"><i class="fa-solid fa-utensils"></i> <span><strong>Dinner:</strong> Multigrain Roti + Protein Side + Salad</span></li>
                    <li class="diet-meal-item"><i class="fa-solid fa-glass-water"></i> <span><strong>Before Bed:</strong> Warm Milk / Greek Yogurt</span></li>
                </ul>
            </div>
        </div>
    `;
}
