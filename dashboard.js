// =====================================================
// GLOBAL SETUP
// =====================================================

const auth = firebase.auth();
const db = firebase.database();

// Global variables
let currentFingerprintData = null;
let pendingLoginEmail = null;
let pendingLoginPassword = null;
let pendingLoginRole = null;
let fingerprintVerificationAttempts = 0;
const MAX_VERIFICATION_ATTEMPTS = 3;

// Session/security globals
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
let sessionStartTime = null;
let lastActivityTime = null;
let sessionCheckInterval = null;

// Rate-limiting globals
const FINGERPRINT_MAX_ATTEMPTS = 3;
const FINGERPRINT_LOCKOUT_TIME = 5 * 60 * 1000; // 5 minutes
let fingerprintAttempts = 0;
let lastFingerprintAttemptTime = null;
let fingerprintLockedOutUntil = null;

// =====================================================
// UI HELPERS
// =====================================================

function showMessage(msg, type = "info") {
    const box = document.getElementById("message");
    if (!box) return;

    box.innerHTML = msg;

    box.className = "message"; // reset
    if (type === "error") box.classList.add("error");
    if (type === "success") box.classList.add("success");
    if (type === "info") box.classList.add("info");
}

function showLogin() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    if (loginForm) loginForm.style.display = "block";
    if (registerForm) registerForm.style.display = "none";
    showMessage("");
}

function showRegister() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    if (loginForm) loginForm.style.display = "none";
    if (registerForm) registerForm.style.display = "block";
    showMessage("");
}

// Dummy fingerprint modal functions (if needed later)
function showFingerprintModal() {
    // अगर future में modal बनाओ तो यहां show कर सकते हो
    const fpStatusEl = document.getElementById("fingerprintStatus");
    if (fpStatusEl) fpStatusEl.innerHTML = "Login के लिए फिंगरप्रिंट स्कैन हो रहा है...";
}

function closeFingerprintModal() {
    const fpStatusEl = document.getElementById("fingerprintStatus");
    if (fpStatusEl) fpStatusEl.innerHTML = "";
}

// =====================================================
// FINGERPRINT CAPTURE (WEB SIDE – SIMULATED)
// =====================================================

function startFingerprintCapture() {
    const statusEl = document.getElementById("fingerprintStatus");
    const canvas = document.getElementById("fingerprintCanvas");
    const btn = document.getElementById("startFingerprintBtn");

    if (statusEl) statusEl.innerHTML = "स्कैन शुरू... कृपया 3 सेकंड के लिए उंगली रखें।";
    if (canvas) canvas.style.display = "block";
    if (btn) btn.disabled = true;

    // Simulate capture
    setTimeout(() => {
        // Simulated fingerprint data object
        currentFingerprintData = generateRandomFingerprintData();

        if (statusEl) statusEl.innerHTML = "✔ फिंगरप्रिंट कैप्चर हो गया!";
        if (btn) btn.disabled = false;
    }, 3000);
}

function generateRandomFingerprintData() {
    // Simulated fingerprint template
    return {
        templateSize: 200,
        randomSeed: Math.random(),
        capturedAt: Date.now()
    };
}

// =====================================================
// 1. FINGERPRINT HASHING (SHA256)
// =====================================================

function hashFingerprintData(fingerprintData) {
    if (typeof CryptoJS === 'undefined') {
        console.error("CryptoJS not loaded. Add to index.html head.");
        return null;
    }

    const hash = CryptoJS.SHA256(JSON.stringify(fingerprintData)).toString();
    console.log("[SECURITY] Fingerprint hashed: " + hash.substring(0, 16) + "...");
    return hash;
}

function generateVerificationCode(email, timestamp) {
    const data = email + timestamp + Math.random().toString();
    return CryptoJS.SHA256(data).toString().substring(0, 16);
}

function secureCompare(hash1, hash2) {
    if (!hash1 || !hash2) return false;
    if (hash1.length !== hash2.length) {
        return false;
    }

    let result = 0;
    for (let i = 0; i < hash1.length; i++) {
        result |= (hash1.charCodeAt(i) ^ hash2.charCodeAt(i));
    }

    return (result === 0);
}

// =====================================================
// 2. RATE LIMITING & LOCKOUT
// =====================================================

function isFingerprintLockedOut() {
    if (!fingerprintLockedOutUntil) return false;

    const now = Date.now();
    if (now < fingerprintLockedOutUntil) {
        const remainingSeconds = Math.ceil((fingerprintLockedOutUntil - now) / 1000);
        return remainingSeconds;
    }

    fingerprintLockedOutUntil = null;
    fingerprintAttempts = 0;
    return false;
}

function checkFingerprintRateLimit() {
    const lockedOutTime = isFingerprintLockedOut();
    if (lockedOutTime) {
        const msg = `फिंगरप्रिंट लॉक्ड है। ${lockedOutTime}s बाद कोशिश करें।`;
        showMessage(msg, "error");
        auditLog("FINGERPRINT_LOCKOUT_ACTIVE", { remainingSeconds: lockedOutTime });
        return false;
    }

    if (lastFingerprintAttemptTime && Date.now() - lastFingerprintAttemptTime > 10 * 60 * 1000) {
        fingerprintAttempts = 0;
    }

    if (fingerprintAttempts >= FINGERPRINT_MAX_ATTEMPTS) {
        fingerprintLockedOutUntil = Date.now() + FINGERPRINT_LOCKOUT_TIME;
        const msg = `बहुत सारे प्रयास। 5 मिनट के लिए लॉक्ड।`;
        showMessage(msg, "error");
        auditLog("FINGERPRINT_MAX_ATTEMPTS_EXCEEDED", { attempts: fingerprintAttempts });
        return false;
    }

    return true;
}

function recordFingerprintFailure() {
    fingerprintAttempts++;
    lastFingerprintAttemptTime = Date.now();

    console.warn(`[SECURITY] Fingerprint verification failed. Attempt ${fingerprintAttempts}/${FINGERPRINT_MAX_ATTEMPTS}`);

    auditLog("FINGERPRINT_VERIFICATION_FAILED", {
        attempt: fingerprintAttempts,
        maxAttempts: FINGERPRINT_MAX_ATTEMPTS
    });

    if (fingerprintAttempts >= FINGERPRINT_MAX_ATTEMPTS) {
        fingerprintLockedOutUntil = Date.now() + FINGERPRINT_LOCKOUT_TIME;
        console.error("[SECURITY] Fingerprint verification locked out!");
        auditLog("FINGERPRINT_LOCKOUT_ACTIVATED", { lockoutDuration: FINGERPRINT_LOCKOUT_TIME });
    }
}

function recordFingerprintSuccess() {
    fingerprintAttempts = 0;
    lastFingerprintAttemptTime = null;
    fingerprintLockedOutUntil = null;

    console.log("[SECURITY] Fingerprint verification successful");
    auditLog("FINGERPRINT_VERIFICATION_SUCCESS", {});
}

// =====================================================
// 3. AUTO FINGERPRINT ID (1–120)
// =====================================================

async function getAvailableFingerprintID() {
    const snap = await db.ref("students").get();
    const used = new Set();

    if (snap.exists()) {
        snap.forEach(s => {
            const v = s.val();
            if (v && v.fingerprintID) {
                used.add(Number(v.fingerprintID));
            }
        });
    }

    for (let i = 1; i <= 120; i++) {
        if (!used.has(i)) return i;
    }

    return null; // Full
}

// =====================================================
// 4. ENHANCED REGISTRATION WITH HASHING + AUTO ID
// =====================================================

async function registerStudent() {
    const name = document.getElementById("regName").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const roll = document.getElementById("regRoll").value;
    const dept = document.getElementById("regDepartment").value;
    const year = document.getElementById("regYear").value;

    if (!name || !email || !password || !roll || !dept || !year) {
        showMessage("कृपया सभी जानकारी भरें", "error");
        auditLog("REGISTRATION_INCOMPLETE", { email: email });
        return;
    }

    if (!currentFingerprintData) {
        showMessage("कृपया पहले अपनी फिंगरप्रिंट स्कैन करें", "error");
        auditLog("REGISTRATION_NO_FINGERPRINT", { email: email });
        return;
    }

    showMessage("Registering... कृपया प्रतीक्षा करें", "info");

    const fingerprintHash = hashFingerprintData(currentFingerprintData);
    if (!fingerprintHash) {
        showMessage("फिंगरप्रिंट हैशिंग विफल", "error");
        return;
    }

    // 🎯 AUTO FINGER ID
    const fingerprintID = await getAvailableFingerprintID();
    if (!fingerprintID) {
        showMessage("❌ कोई भी FingerID (1–120) अब उपलब्ध नहीं!", "error");
        return;
    }

    const verificationCode = generateVerificationCode(email, Date.now());
    const registrationTimestamp = new Date().toISOString();

    // First check roll already exists?
    const existing = await db.ref("students/" + roll).get();
    if (existing.exists()) {
        showMessage("यह Roll पहले से registered है", "error");
        return;
    }

    auth.createUserWithEmailAndPassword(email, password)
        .then((user) => {
            db.ref("students/" + roll).set({
                name: name,
                email: email,
                roll: roll,
                department: dept,
                year: year,
                approved: false,

                fingerprintID: fingerprintID, // ✅ AUTO ID
                fingerprint: fingerprintHash, // ✅ HASHED
                fingerprintEnrolledAt: registrationTimestamp,
                fingerprintVerificationCode: verificationCode,
                registeredAt: registrationTimestamp
            });

            // 🔥 Tell ESP32 which ID to enroll
            db.ref("fingerprint/enroll").set({
                enrollID: fingerprintID,
                status: "pending"
            });

            showMessage(`✓ Registration Successful! FingerID Assigned: ${fingerprintID}<br>Admin approval pending.`, "success");

            auditLog("STUDENT_REGISTERED", {
                roll: roll,
                email: email,
                fingerprintID: fingerprintID,
                verificationCode: verificationCode
            });

            // Reset
            currentFingerprintData = null;
            const fpStatusEl = document.getElementById("fingerprintStatus");
            if (fpStatusEl) fpStatusEl.innerHTML = "";
            const startBtnEl = document.getElementById("startFingerprintBtn");
            if (startBtnEl) startBtnEl.style.background = "#4CAF50";

            setTimeout(() => {
                showLogin();
            }, 2000);
        })
        .catch(err => {
            showMessage(err.message, "error");
            auditLog("REGISTRATION_ERROR", { email: email, error: err.message });
        });
}

// =====================================================
// 5. LOGIN WITH ROLE + FINGERPRINT (STUDENT)
// =====================================================

function loginUser() {
    const role = document.getElementById("loginRole").value;
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage("कृपया Email और Password डालें", "error");
        auditLog("LOGIN_INCOMPLETE", { email: email, role: role });
        return;
    }

    // Admin Login
    if (role === "admin" && email === "admin@college.com" && password === "admin123") {
        auditLog("ADMIN_LOGIN", { email: email, status: "success" });
        window.location.href = "dashboard.html?role=admin";
        return;
    }

    // Teacher Login
    if (role === "teacher" && email === "teacher@college.com" && password === "teacher123") {
        auditLog("TEACHER_LOGIN", { email: email, status: "success" });
        window.location.href = "dashboard.html?role=teacher";
        return;
    }

    // Student Login → with fingerprint
    if (role === "student") {
        auth.signInWithEmailAndPassword(email, password)
            .then((userCred) => {
                const userEmail = userCred.user.email;

                db.ref("students")
                    .orderByChild("email")
                    .equalTo(userEmail)
                    .once("value", (snapshot) => {

                        if (!snapshot.exists()) {
                            showMessage("Student record not found", "error");
                            auth.signOut();
                            auditLog("LOGIN_RECORD_NOT_FOUND", { email: userEmail });
                            return;
                        }

                        const studentData = Object.values(snapshot.val())[0];
                        const studentRoll = Object.keys(snapshot.val())[0];

                        if (!studentData.approved) {
                            showMessage("Admin Approval Pending", "error");
                            auth.signOut();
                            auditLog("LOGIN_NOT_APPROVED", { roll: studentRoll, email: userEmail });
                            return;
                        }

                        if (!studentData.fingerprint) {
                            showMessage("Fingerprint not enrolled. Please contact admin.", "error");
                            auth.signOut();
                            auditLog("LOGIN_NO_FINGERPRINT", { roll: studentRoll, email: userEmail });
                            return;
                        }

                        if (!checkFingerprintRateLimit()) {
                            auth.signOut();
                            return;
                        }

                        pendingLoginEmail = userEmail;
                        pendingLoginPassword = password;
                        pendingLoginRole = "student";
                        window.pendingStudentRoll = studentRoll;
                        window.pendingStudentFingerprint = studentData.fingerprint;

                        showFingerprintModal();
                        showMessage("कृपया अपनी फिंगरप्रिंट स्कैन करें", "info");
                        fingerprintVerificationAttempts = 0;
                        startFingerprintVerification();
                    });
            })
            .catch(err => {
                showMessage(err.message, "error");
                auditLog("LOGIN_AUTHENTICATION_FAILED", { email: email, error: err.message });
            });
    }
}

// =====================================================
// 6. FINGERPRINT VERIFICATION (STUDENT LOGIN)
// =====================================================

function startFingerprintVerification() {
    if (!checkFingerprintRateLimit()) {
        return;
    }

    fingerprintVerificationAttempts++;
    console.log(`[SECURITY] Fingerprint verification attempt ${fingerprintVerificationAttempts}`);
    showMessage("स्कैन जारी है... फिंगरप्रिंट रखें", "info");

    setTimeout(() => {
        verifyFingerprintMatch();
    }, 3000);
}

function verifyFingerprintMatch() {
    const scannedFingerprintData = generateRandomFingerprintData();
    const scannedHash = hashFingerprintData(scannedFingerprintData);
    const enrolledHash = window.pendingStudentFingerprint;

    const isMatch = secureCompare(scannedHash, enrolledHash);
    console.log("[SECURITY] Fingerprint comparison: " + (isMatch ? "MATCH" : "NO MATCH"));

    if (isMatch) {
        recordFingerprintSuccess();
        completeFingerprintLogin();
    } else {
        recordFingerprintFailure();

        if (fingerprintVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
            showMessage("फिंगरप्रिंट मेल नहीं खाया। Login विफल।", "error");
            closeFingerprintModal();
            auth.signOut();
            fingerprintVerificationAttempts = 0;
        } else {
            showMessage(`फिंगरप्रिंट मेल नहीं खाया। ${MAX_VERIFICATION_ATTEMPTS - fingerprintVerificationAttempts} कोशिश बाकी`, "error");
            startFingerprintVerification();
        }
    }
}

function completeFingerprintLogin() {
    showMessage("✓ Fingerprint verified! Redirecting...", "success");

    auditLog("STUDENT_LOGIN_SUCCESS", {
        roll: window.pendingStudentRoll,
        email: pendingLoginEmail
    });

    setTimeout(() => {
        window.location.href = `dashboard.html?role=student&roll=${window.pendingStudentRoll}`;
    }, 1500);
}

// =====================================================
// 7. SESSION MANAGEMENT & SECURITY
// =====================================================

function startSession() {
    sessionStartTime = Date.now();
    lastActivityTime = Date.now();

    auditLog("SESSION_STARTED", {
        timestamp: new Date().toISOString()
    });

    sessionCheckInterval = setInterval(() => {
        const timeSinceLastActivity = Date.now() - lastActivityTime;
        if (timeSinceLastActivity > SESSION_TIMEOUT) {
            logoutUser("SESSION_TIMEOUT");
            showMessage("Session expired. Please login again.", "error");
        }
    }, 60000);

    document.addEventListener('click', recordActivity);
    document.addEventListener('keypress', recordActivity);
    document.addEventListener('mousemove', recordActivity);
}

function recordActivity() {
    lastActivityTime = Date.now();
}

function logoutUser(reason = "USER_LOGOUT") {
    auth.signOut()
        .then(() => {
            auditLog(reason, {
                sessionDuration: Date.now() - sessionStartTime
            });

            sessionStartTime = null;
            lastActivityTime = null;
            if (sessionCheckInterval) clearInterval(sessionCheckInterval);
            clearSensitiveData();
            window.location.href = "index.html";
        })
        .catch(err => {
            console.error("Logout error:", err);
        });
}

// =====================================================
// 8. AUDIT LOGGING
// =====================================================

function auditLog(action, details = {}, status = "success") {
    const timestamp = new Date().toISOString();
    const user = auth.currentUser;

    const logEntry = {
        timestamp: timestamp,
        action: action,
        user: user ? user.email : "anonymous",
        details: details,
        status: status,
        userAgent: navigator.userAgent,
        sessionId: sessionStartTime ? sessionStartTime.toString() : "N/A"
    };

    db.ref("audit_logs").push(logEntry)
        .then(() => {
            console.log("[AUDIT]", action, details);
        })
        .catch(err => {
            console.error("[AUDIT ERROR]", action, err);
        });
}

// =====================================================
// 9. SECURITY UTILITIES
// =====================================================

function validateFingerprintQuality(fingerprintData) {
    if (!fingerprintData) return false;
    if (typeof fingerprintData !== 'object') return false;
    if (!fingerprintData.templateSize || fingerprintData.templateSize < 100) return false;
    return true;
}

function clearSensitiveData() {
    currentFingerprintData = null;
    pendingLoginEmail = null;
    pendingLoginPassword = null;
    pendingLoginRole = null;
    window.pendingStudentRoll = null;
    window.pendingStudentFingerprint = null;
    fingerprintVerificationAttempts = 0;

    console.log("[SECURITY] Sensitive data cleared");
}

function preventDataLeaks() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'F12') {
            e.preventDefault();
            console.warn("Developer tools disabled for security");
        }
        if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'I')) {
            e.preventDefault();
        }
    });
}

// =====================================================
// INITIALIZATION
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
    showLogin();
    startSession();
    preventDataLeaks();
});