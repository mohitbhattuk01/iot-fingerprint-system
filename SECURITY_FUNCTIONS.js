// =====================================================
// FINGERPRINT SECURITY FUNCTIONS - WEB
// Add these to your script.js
// =====================================================

// =====================================================
// 1. FINGERPRINT HASHING (SHA256)
// =====================================================

// First, add this to your index.html in the <head>:
// <script src="https://cdnjs.cloudflare.com/ajax/libs/crypto-js/4.1.1/crypto-js.min.js"></script>

/**
 * Generate SHA256 hash of fingerprint
 * Uses CryptoJS library
 */
function hashFingerprintData(fingerprintData) {
    if (typeof CryptoJS === 'undefined') {
        console.error("CryptoJS not loaded. Add to index.html head.");
        return null;
    }
    
    // Create hash
    const hash = CryptoJS.SHA256(JSON.stringify(fingerprintData)).toString();
    console.log("[SECURITY] Fingerprint hashed: " + hash.substring(0, 16) + "...");
    
    return hash;
}

/**
 * Generate verification code for audit trail
 */
function generateVerificationCode(email, timestamp) {
    const data = email + timestamp + Math.random().toString();
    return CryptoJS.SHA256(data).toString().substring(0, 16);
}

/**
 * Secure fingerprint comparison (constant-time like)
 */
function secureCompare(hash1, hash2) {
    // Prevent timing attacks by always comparing full length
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

const FINGERPRINT_MAX_ATTEMPTS = 3;
const FINGERPRINT_LOCKOUT_TIME = 5 * 60 * 1000;  // 5 minutes

let fingerprintAttempts = 0;
let lastFingerprintAttemptTime = null;
let fingerprintLockedOutUntil = null;

/**
 * Check if user is locked out due to failed attempts
 */
function isFingerprintLockedOut() {
    if (!fingerprintLockedOutUntil) return false;
    
    const now = Date.now();
    if (now < fingerprintLockedOutUntil) {
        const remainingSeconds = Math.ceil((fingerprintLockedOutUntil - now) / 1000);
        return remainingSeconds;  // Returns remaining seconds
    }
    
    // Lockout expired
    fingerprintLockedOutUntil = null;
    fingerprintAttempts = 0;
    return false;
}

/**
 * Check rate limit before verification attempt
 */
function checkFingerprintRateLimit() {
    // Check if locked out
    const lockedOutTime = isFingerprintLockedOut();
    if (lockedOutTime) {
        const msg = `फिंगरप्रिंट लॉक्ड है। ${lockedOutTime}s बाद कोशिश करें।`;
        showMessage(msg, "error");
        auditLog("FINGERPRINT_LOCKOUT_ACTIVE", {remainingSeconds: lockedOutTime});
        return false;
    }
    
    // Reset attempt counter if new session
    if (lastFingerprintAttemptTime && Date.now() - lastFingerprintAttemptTime > 10 * 60 * 1000) {
        fingerprintAttempts = 0;
    }
    
    // Check attempt limit
    if (fingerprintAttempts >= FINGERPRINT_MAX_ATTEMPTS) {
        fingerprintLockedOutUntil = Date.now() + FINGERPRINT_LOCKOUT_TIME;
        const msg = `बहुत सारे प्रयास। 5 मिनट के लिए लॉक्ड।`;
        showMessage(msg, "error");
        auditLog("FINGERPRINT_MAX_ATTEMPTS_EXCEEDED", {attempts: fingerprintAttempts});
        return false;
    }
    
    return true;  // OK to proceed
}

/**
 * Record failed fingerprint attempt
 */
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
        auditLog("FINGERPRINT_LOCKOUT_ACTIVATED", {lockoutDuration: FINGERPRINT_LOCKOUT_TIME});
    }
}

/**
 * Record successful fingerprint verification
 */
function recordFingerprintSuccess() {
    fingerprintAttempts = 0;
    lastFingerprintAttemptTime = null;
    fingerprintLockedOutUntil = null;
    
    console.log("[SECURITY] Fingerprint verification successful");
    auditLog("FINGERPRINT_VERIFICATION_SUCCESS", {});
}

// =====================================================
// 3. ENHANCED REGISTRATION WITH HASHING
// =====================================================

/**
 * UPDATED: Register student with secure fingerprint hashing
 */
function registerStudent() {
    const name = document.getElementById("regName").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const roll = document.getElementById("regRoll").value;
    const dept = document.getElementById("regDepartment").value;
    const year = document.getElementById("regYear").value;

    if (!name || !email || !password || !roll || !dept || !year) {
        showMessage("कृपया सभी जानकारी भरें", "error");
        auditLog("REGISTRATION_INCOMPLETE", {email: email});
        return;
    }

    if (!currentFingerprintData) {
        showMessage("कृपया पहले अपनी फिंगरप्रिंट स्कैन करें", "error");
        auditLog("REGISTRATION_NO_FINGERPRINT", {email: email});
        return;
    }

    showMessage("Registering... कृपया प्रतीक्षा करें", "info");

    // ✅ SECURITY: Hash the fingerprint before storing
    const fingerprintHash = hashFingerprintData(currentFingerprintData);
    
    if (!fingerprintHash) {
        showMessage("फिंगरप्रिंट हैशिंग विफल", "error");
        return;
    }

    const verificationCode = generateVerificationCode(email, Date.now());
    const registrationTimestamp = new Date().toISOString();

    firebase.auth().createUserWithEmailAndPassword(email, password)
        .then((user) => {
            // ✅ SECURITY: Store HASH, not raw fingerprint
            firebase.database().ref("students/" + roll).set({
                name: name,
                email: email,
                roll: roll,
                department: dept,
                year: year,
                approved: false,
                fingerprint: fingerprintHash,        // ✅ HASHED
                fingerprintEnrolledAt: registrationTimestamp,
                fingerprintVerificationCode: verificationCode,
                registeredAt: registrationTimestamp
            });

            showMessage("✓ Registration Successful! Fingerprint Saved. Admin Approval Pending.", "success");
            
            // Log successful registration
            auditLog("STUDENT_REGISTERED", {
                roll: roll,
                email: email,
                verificationCode: verificationCode
            });
            
            // Reset form (safe)
            const registerFormEl = document.getElementById("registerForm");
            if (registerFormEl) {
                if (typeof registerFormEl.reset === 'function') {
                    try { registerFormEl.reset(); } catch (e) { /* ignore */ }
                } else {
                    const inputs = registerFormEl.querySelectorAll('input, textarea, select');
                    inputs.forEach(i => {
                        try {
                            if (i.type === 'checkbox' || i.type === 'radio') i.checked = false;
                            else i.value = '';
                        } catch (e) { /* ignore */ }
                    });
                }
            }
            currentFingerprintData = null;
            const fpStatusEl = document.getElementById("fingerprintStatus"); if (fpStatusEl) fpStatusEl.innerHTML = "";
            const startBtnEl = document.getElementById("startFingerprintBtn"); if (startBtnEl) startBtnEl.style.background = "#4CAF50";
            
            setTimeout(() => {
                showLogin();
            }, 2000);
        })
        .catch(err => {
            showMessage(err.message, "error");
            auditLog("REGISTRATION_ERROR", {email: email, error: err.message});
        });
}

// =====================================================
// 4. ENHANCED LOGIN WITH RATE LIMITING
// =====================================================

/**
 * UPDATED: Login with fingerprint verification & rate limiting
 */
function loginUser() {
    const role = document.getElementById("loginRole").value;
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage("कृपया Email और Password डालें", "error");
        auditLog("LOGIN_INCOMPLETE", {email: email, role: role});
        return;
    }

    // Admin Login (No fingerprint required)
    if (role === "admin" && email === "admin@college.com" && password === "admin123") {
        auditLog("ADMIN_LOGIN", {email: email, status: "success"});
        window.location.href = "dashboard.html?role=admin";
        return;
    }

    // Teacher Login (No fingerprint required)
    if (role === "teacher" && email === "teacher@college.com" && password === "teacher123") {
        auditLog("TEACHER_LOGIN", {email: email, status: "success"});
        window.location.href = "dashboard.html?role=teacher";
        return;
    }

    // Student Login → Requires Fingerprint Verification
    if (role === "student") {
        firebase.auth().signInWithEmailAndPassword(email, password)
            .then((userCred) => {
                const userEmail = userCred.user.email;

                firebase.database().ref("students")
                    .orderByChild("email")
                    .equalTo(userEmail)
                    .once("value", (snapshot) => {

                        if (snapshot.exists()) {
                            const studentData = Object.values(snapshot.val())[0];
                            const studentRoll = Object.keys(snapshot.val())[0];

                            if (!studentData.approved) {
                                showMessage("Admin Approval Pending", "error");
                                firebase.auth().signOut();
                                auditLog("LOGIN_NOT_APPROVED", {roll: studentRoll, email: userEmail});
                                return;
                            }

                            if (!studentData.fingerprint) {
                                showMessage("Fingerprint not enrolled. Please contact admin.", "error");
                                firebase.auth().signOut();
                                auditLog("LOGIN_NO_FINGERPRINT", {roll: studentRoll, email: userEmail});
                                return;
                            }

                            // ✅ SECURITY: Check rate limit before asking for fingerprint
                            if (!checkFingerprintRateLimit()) {
                                firebase.auth().signOut();
                                return;
                            }

                            // Store login info and show fingerprint modal
                            pendingLoginEmail = userEmail;
                            pendingLoginPassword = password;
                            pendingLoginRole = "student";
                            window.pendingStudentRoll = studentRoll;
                            window.pendingStudentFingerprint = studentData.fingerprint;

                            showMessage("कृपया अपनी फिंगरप्रिंट स्कैन करें", "info");
                            showFingerprintModal();
                            startFingerprintVerification();

                        } else {
                            showMessage("Student record not found", "error");
                            firebase.auth().signOut();
                            auditLog("LOGIN_RECORD_NOT_FOUND", {email: userEmail});
                        }
                    });
            })
            .catch(err => {
                showMessage(err.message, "error");
                auditLog("LOGIN_AUTHENTICATION_FAILED", {email: email, error: err.message});
            });
    }
}

// =====================================================
// 5. ENHANCED FINGERPRINT VERIFICATION WITH SECURITY
// =====================================================

/**
 * UPDATED: Start fingerprint verification with all security checks
 */
function startFingerprintVerification() {
    // ✅ SECURITY: Check rate limit first
    if (!checkFingerprintRateLimit()) {
        return;
    }

    // Simulate fingerprint scan (in real system, use actual sensor)
    fingerprintVerificationAttempts++;
    
    console.log(`[SECURITY] Fingerprint verification attempt ${fingerprintVerificationAttempts}`);
    
    showMessage("स्कैन जारी है... फिंगरप्रिंट रखें", "info");
    
    // Simulate 3-second scan
    setTimeout(() => {
        verifyFingerprintMatch();
    }, 3000);
}

/**
 * UPDATED: Verify fingerprint match with hashing
 */
function verifyFingerprintMatch() {
    // Generate simulated fingerprint data
    const scannedFingerprintData = generateRandomFingerprintData();
    const scannedHash = hashFingerprintData(scannedFingerprintData);
    
    const enrolledHash = window.pendingStudentFingerprint;
    
    // ✅ SECURITY: Use secure comparison
    const isMatch = secureCompare(scannedHash, enrolledHash);
    
    console.log("[SECURITY] Fingerprint comparison: " + (isMatch ? "MATCH" : "NO MATCH"));
    
    if (isMatch) {
        // ✅ Record success
        recordFingerprintSuccess();
        completeFingerprintLogin();
    } else {
        // ✅ Record failure
        recordFingerprintFailure();
        
        if (fingerprintVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
            showMessage("फिंगरप्रिंट मेल नहीं खाया। Login विफल।", "error");
            closeFingerprintModal();
            firebase.auth().signOut();
            fingerprintVerificationAttempts = 0;
        } else {
            showMessage(`फिंगरप्रिंट मेल नहीं खाया। ${MAX_VERIFICATION_ATTEMPTS - fingerprintVerificationAttempts} कोशिश बाकी`, "error");
            startFingerprintVerification();
        }
    }
}

/**
 * Complete login after successful fingerprint verification
 */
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
// 6. SESSION MANAGEMENT & SECURITY
// =====================================================

const SESSION_TIMEOUT = 30 * 60 * 1000;  // 30 minutes
let sessionStartTime = null;
let lastActivityTime = null;
let sessionCheckInterval = null;

/**
 * Start session timeout monitoring
 */
function startSession() {
    sessionStartTime = Date.now();
    lastActivityTime = Date.now();
    
    auditLog("SESSION_STARTED", {
        timestamp: new Date().toISOString()
    });
    
    // Check session timeout every minute
    sessionCheckInterval = setInterval(() => {
        const timeSinceLastActivity = Date.now() - lastActivityTime;
        if (timeSinceLastActivity > SESSION_TIMEOUT) {
            logoutUser("SESSION_TIMEOUT");
            showMessage("Session expired. Please login again.", "error");
        }
    }, 60000);
    
    // Track all user activity
    document.addEventListener('click', recordActivity);
    document.addEventListener('keypress', recordActivity);
    document.addEventListener('mousemove', recordActivity);
}

/**
 * Record user activity to refresh timeout
 */
function recordActivity() {
    lastActivityTime = Date.now();
}

/**
 * Logout user safely
 */
function logoutUser(reason = "USER_LOGOUT") {
    firebase.auth().signOut()
        .then(() => {
            auditLog(reason, {
                sessionDuration: Date.now() - sessionStartTime
            });
            
            sessionStartTime = null;
            lastActivityTime = null;
            
            if (sessionCheckInterval) clearInterval(sessionCheckInterval);
            
            window.location.href = "index.html";
        })
        .catch(err => {
            console.error("Logout error:", err);
        });
}

// =====================================================
// 7. AUDIT LOGGING
// =====================================================

/**
 * Log security events to Firebase
 */
function auditLog(action, details = {}, status = "success") {
    const timestamp = new Date().toISOString();
    const user = firebase.auth().currentUser;
    
    const logEntry = {
        timestamp: timestamp,
        action: action,
        user: user ? user.email : "anonymous",
        details: details,
        status: status,
        userAgent: navigator.userAgent,
        sessionId: sessionStartTime ? sessionStartTime.toString() : "N/A"
    };
    
    firebase.database().ref("audit_logs").push(logEntry)
        .then(() => {
            console.log("[AUDIT]", action, details);
        })
        .catch(err => {
            console.error("[AUDIT ERROR]", action, err);
        });
}

// =====================================================
// 8. FINGERPRINT QUALITY CHECK
// =====================================================

/**
 * Check fingerprint quality/validity
 */
function validateFingerprintQuality(fingerprintData) {
    // In real system with actual sensor, check:
    // - Image quality (0-255)
    // - Template validity
    // - Size requirements
    // - Liveness detection
    
    if (!fingerprintData) return false;
    if (typeof fingerprintData !== 'object') return false;
    if (!fingerprintData.templateSize || fingerprintData.templateSize < 100) return false;
    
    return true;
}

// =====================================================
// 9. SECURE DATA HANDLING
// =====================================================

/**
 * Clear sensitive data from memory
 */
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

/**
 * Prevent accidental data leaks
 */
function preventDataLeaks() {
    // Disable DevTools (optional - users can still open it)
    document.addEventListener('keydown', (e) => {
        // F12 - DevTools
        if (e.key === 'F12') {
            e.preventDefault();
            console.warn("Developer tools disabled for security");
        }
        // Ctrl+Shift+K - Console
        if (e.ctrlKey && e.shiftKey && e.key === 'K') {
            e.preventDefault();
        }
        // Ctrl+Shift+I - Inspector
        if (e.ctrlKey && e.shiftKey && e.key === 'I') {
            e.preventDefault();
        }
    });
}

// =====================================================
// INITIALIZATION
// =====================================================

// Call on page load:
// startSession();
// preventDataLeaks();
// When logging out:
// clearSensitiveData();
