// // ----------------------------------------
// // FINGERPRINT SYSTEM - GLOBAL VARIABLES
// // ----------------------------------------

// let currentFingerprintData = null;
// let pendingLoginEmail = null;
// let pendingLoginPassword = null;
// let pendingLoginRole = null;
// let fingerprintVerificationAttempts = 0;
// const MAX_VERIFICATION_ATTEMPTS = 3;

// // ----------------------------------------
// // SHOW LOGIN / REGISTER FORMS (Index Page)
// // ----------------------------------------

// // Ensure SheetJS (XLSX) is available. If not, dynamically load it from CDN.
// function ensureXLSXLoaded(timeout = 8000) {
//     return new Promise((resolve, reject) => {
//         if (typeof XLSX !== 'undefined') return resolve(true);

//         // If already loading, poll for availability
//         if (window._loadingXLSX) {
//             const start = Date.now();
//             const iv = setInterval(() => {
//                 if (typeof XLSX !== 'undefined') { clearInterval(iv);
//                     resolve(true); }
//                 if (Date.now() - start > timeout) { clearInterval(iv);
//                     reject(new Error('XLSX load timeout')); }
//             }, 200);
//             return;
//         }

//         window._loadingXLSX = true;
//         const script = document.createElement('script');
//         script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.min.js';
//         script.async = true;
//         script.onload = () => { window._loadingXLSX = false;
//             resolve(true); };
//         script.onerror = () => { window._loadingXLSX = false;
//             reject(new Error('Failed to load XLSX library')); };
//         document.head.appendChild(script);

//         // safety timeout
//         setTimeout(() => {
//             if (typeof XLSX !== 'undefined') return; // already loaded
//             window._loadingXLSX = false;
//             reject(new Error('XLSX load timeout'));
//         }, timeout);
//     });
// }


// function showRegister() {
//     document.getElementById("loginForm").style.display = "none";
//     document.getElementById("registerForm").style.display = "block";
// }

// function showLogin() {
//     document.getElementById("registerForm").style.display = "none";
//     document.getElementById("loginForm").style.display = "block";
// }

// function showMessage(msg, type = "error") {
//     // Safe showMessage: ensure there is a #message element; if not, create a transient floating one
//     try {
//         let box = document.getElementById("message");
//         if (!box) {
//             box = document.createElement('div');
//             box.id = 'message';
//             box.className = 'message ' + type;
//             // Minimal floating styles so admin/dashboard pages without a #message still display feedback
//             box.style.position = 'fixed';
//             box.style.top = '12px';
//             box.style.right = '12px';
//             box.style.zIndex = 9999;
//             box.style.padding = '10px 14px';
//             box.style.borderRadius = '6px';
//             box.style.boxShadow = '0 6px 18px rgba(0,0,0,0.12)';
//             document.body.appendChild(box);
//         }

//         box.innerHTML = msg;
//         box.className = 'message ' + type;

//         // auto-hide the transient message after 6s (only for created floating box)
//         if (!box._persist) {
//             if (box._hideTimer) clearTimeout(box._hideTimer);
//             box._hideTimer = setTimeout(() => {
//                 try { box.parentNode && box.parentNode.removeChild(box); } catch (e) { /* ignore */ }
//             }, 6000);
//         }
//     } catch (e) {
//         // If DOM operations fail, fallback to console so the app doesn't crash inside callbacks
//         try { console.warn('showMessage fallback:', msg, type); } catch (ee) { /* ignore */ }
//     }
// }

// // --------------------------------------------------
// // STUDENT REGISTRATION → SAVE TO FIREBASE
// // --------------------------------------------------

// function registerStudent() {
//     const name = document.getElementById("regName").value;
//     const email = document.getElementById("regEmail").value;
//     const password = document.getElementById("regPassword").value;
//     const roll = document.getElementById("regRoll").value;
//     const dept = document.getElementById("regDepartment").value;
//     const year = document.getElementById("regYear").value;

//     if (!name || !email || !password || !roll || !dept || !year) {
//         showMessage("कृपया सभी जानकारी भरें", "error");
//         return;
//     }

//     // Fingerprint enrollment is handled on the student dashboard after login.

//     showMessage("Registering... कृपया प्रतीक्षा करें", "info");

//     // Firebase Authentication
//     // First check if the email is already in use in Firebase Auth to give a clearer message
//     firebase.auth().fetchSignInMethodsForEmail(email)
//         .then((methods) => {
//             if (methods && methods.length > 0) {
//                 // Email already used
//                 showMessage("यह ईमेल पहले से उपयोग में है — कृपया अलग ईमेल चुनें या पासवर्ड रीसेट करें।", "error");
//                 return Promise.reject(new Error('auth/email-already-in-use'));
//             }

//             // Safe to create the user
//             return firebase.auth().createUserWithEmailAndPassword(email, password);
//         })
//         .then((user) => {
//             // Store student data in database with physical fingerprint enrollment info
//             const fpData = currentFingerprintData || null;

//             return firebase.database().ref("students/" + roll).set({
//                 name: name,
//                 email: email,
//                 roll: roll,
//                 department: dept,
//                 year: year,
//                 approved: false,
//                 fingerprint: fpData ? fpData.fingerprintId : null, // Store physical sensor ID
//                 fingerprintEnrolledAt: fpData ? fpData.enrolledAt : null,
//                 fingerprintSensor: fpData ? fpData.sensor : null,
//                 fingerprintScore: fpData ? fpData.confidence : null
//             });
//         })
//         .then(() => {
//             showMessage("✓ Registration Successful! Admin Approval Pending.", "success");

//             // Reset form (safe)
//             safeClearForm("registerForm");
//             currentFingerprintData = null;
//             const fpStatusEl = document.getElementById("fingerprintStatus");
//             if (fpStatusEl) fpStatusEl.innerHTML = "";
//             const startBtn = document.getElementById("startFingerprintBtn");
//             if (startBtn) startBtn.style.background = "#4CAF50";

//             setTimeout(() => {
//                 showLogin();
//             }, 2000);
//         })
//         .catch(err => {
//             // Handle known Firebase error code
//             if (err && err.code === 'auth/email-already-in-use') {
//                 // already displayed a friendly message above; nothing further.
//                 return;
//             }
//             console.error('Registration error:', err);
//             showMessage(err && err.message ? err.message : 'Registration failed', 'error');
//         });
// }

// // --------------------------------------------------

// // --------------------------
// // CSV fallback helpers
// // --------------------------
// function arrayToCSV(rows) {
//     if (!rows || !rows.length) return '';
//     const keys = Object.keys(rows[0]);
//     const escape = (v) => {
//         if (v === null || v === undefined) return '';
//         const s = String(v);
//         if (s.includes('"') || s.includes(',') || s.includes('\n')) {
//             return '"' + s.replace(/"/g, '""') + '"';
//         }
//         return s;
//     };
//     const header = keys.join(',');
//     const lines = rows.map(r => keys.map(k => escape(r[k])).join(','));
//     return header + '\n' + lines.join('\n');
// }

// function downloadBlob(filename, content, mime = 'text/csv;charset=utf-8;') {
//     const blob = new Blob([content], { type: mime });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = filename;
//     document.body.appendChild(a);
//     a.click();
//     a.remove();
//     URL.revokeObjectURL(url);
// }

// function exportStudentsCSV() {
//     firebase.database().ref('students').once('value')
//         .then(snapshot => {
//             if (!snapshot.exists()) {
//                 alert('No students found in database!');
//                 return;
//             }
//             const students = [];
//             snapshot.forEach(child => {
//                 const st = child.val();
//                 const roll = st.roll || child.key;
//                 students.push({
//                     'Roll Number': roll,
//                     'Name': st.name || '',
//                     'Email': st.email || '',
//                     'Department': st.department || '',
//                     'Year': st.year || '',
//                     'Approved': st.approved ? 'Yes' : 'No',
//                     'Fingerprint Registered': st.fingerprint ? 'Yes' : 'No'
//                 });
//             });
//             const csv = arrayToCSV(students);
//             const fileName = `Students_List_${new Date().toISOString().slice(0,10)}.csv`;
//             downloadBlob(fileName, csv);
//             alert('Students CSV downloaded: ' + fileName);
//         })
//         .catch(err => {
//             console.error('Error fetching students for CSV:', err);
//             alert('Error fetching students: ' + (err.message || err));
//         });
// }

// function exportToCSVAll() {
//     Promise.all([
//         firebase.database().ref('students').once('value'),
//         firebase.database().ref('attendance').once('value')
//     ]).then(([studentsSnap, attendanceSnap]) => {
//         const students = [];
//         const studentsMap = {};
//         if (studentsSnap.exists()) {
//             studentsSnap.forEach(child => {
//                 const st = child.val();
//                 const roll = st.roll || child.key;
//                 students.push({
//                     'Roll Number': roll,
//                     'Name': st.name || '',
//                     'Email': st.email || '',
//                     'Department': st.department || '',
//                     'Year': st.year || '',
//                     'Approved': st.approved ? 'Yes' : 'No',
//                     'Fingerprint Registered': st.fingerprint ? 'Yes' : 'No'
//                 });
//                 studentsMap[roll] = st;
//             });
//         }

//         const attendanceData = [];
//         if (attendanceSnap.exists()) {
//             const attObj = attendanceSnap.val();
//             Object.keys(attObj).forEach(roll => {
//                 const records = attObj[roll] || {};
//                 Object.keys(records).forEach(date => {
//                     attendanceData.push({
//                         'Roll Number': roll,
//                         'Student Name': (studentsMap[roll] && studentsMap[roll].name) ? studentsMap[roll].name : '',
//                         'Date': date,
//                         'Status': records[date]
//                     });
//                 });
//             });
//         }

//         const studentsCSV = arrayToCSV(students.length ? students : [{ 'Info': 'No students found' }]);
//         const studentsFile = `Students_List_${new Date().toISOString().slice(0,10)}.csv`;
//         downloadBlob(studentsFile, studentsCSV);

//         if (attendanceData.length) {
//             const attCSV = arrayToCSV(attendanceData);
//             const attFile = `Attendance_${new Date().toISOString().slice(0,10)}.csv`;
//             downloadBlob(attFile, attCSV);
//         } else {
//             alert('Attendance is empty — only students CSV downloaded.');
//         }

//     }).catch(err => {
//         console.error('Error fetching data for CSV fallback:', err);
//         alert('Export failed: ' + (err.message || err));
//     });
// }
// // LOGIN SYSTEM (Student / Teacher / Admin)
// // --------------------------------------------------

// // Safe form clear helper — calls form.reset() when available,
// // otherwise clears input/textarea/select values and unchecks boxes.
// function safeClearForm(formId) {
//     const el = document.getElementById(formId);
//     if (!el) return;
//     if (typeof el.reset === 'function') {
//         try { el.reset(); return; } catch (e) { /* ignore */ }
//     }
//     const inputs = el.querySelectorAll('input, textarea, select');
//     inputs.forEach(i => {
//         try {
//             if (i.type === 'checkbox' || i.type === 'radio') i.checked = false;
//             else i.value = '';
//         } catch (e) { /* ignore individual field errors */ }
//     });
// }

// function loginUser() {
//     const role = document.getElementById("loginRole").value;
//     const email = document.getElementById("loginEmail").value;
//     const password = document.getElementById("loginPassword").value;

//     if (!email || !password) {
//         showMessage("कृपया Email और Password डालें", "error");
//         return;
//     }

//     // Admin Login (No fingerprint required)
//     if (role === "admin" && email === "admin@college.com" && password === "admin123") {
//         window.location.href = "dashboard.html?role=admin";
//         return;
//     }

//     // Teacher Login (No fingerprint required)
//     if (role === "teacher" && email === "teacher@college.com" && password === "teacher123") {
//         window.location.href = "dashboard.html?role=teacher";
//         return;
//     }

//     // Student Login → allow login; fingerprint verification is optional and happens on dashboard actions
//     if (role === "student") {
//         firebase.auth().signInWithEmailAndPassword(email, password)
//             .then((userCred) => {
//                 const userEmail = userCred.user.email;

//                 // Check student approval and retrieve roll; do NOT force fingerprint verification here
//                 firebase.database().ref("students")
//                     .orderByChild("email")
//                     .equalTo(userEmail)
//                     .once("value", (snapshot) => {

//                         if (snapshot.exists()) {
//                             const studentData = Object.values(snapshot.val())[0];
//                             const studentRoll = Object.keys(snapshot.val())[0];

//                             if (!studentData.approved) {
//                                 showMessage("Admin Approval Pending", "error");
//                                 firebase.auth().signOut();
//                                 return;
//                             }

//                             // Allow login regardless of fingerprint presence. If fingerprint exists,
//                             // student can verify on dashboard when needed. If not, they can enroll there.
//                             showMessage("Redirecting to dashboard...", "info");
//                             setTimeout(() => {
//                                 window.location.href = "dashboard.html?role=student&roll=" + studentRoll;
//                             }, 400);

//                         } else {
//                             showMessage("Student Not Found", "error");
//                             firebase.auth().signOut();
//                         }

//                     });

//             })
//             .catch(err => {
//                 showMessage(err.message, "error");
//             });
//         return;
//     }

//     showMessage("Invalid role selected", "error");
// }

// // --------------------------------------------------
// // DASHBOARD PAGE HANDLING
// // --------------------------------------------------

// if (window.location.pathname.includes("dashboard.html")) {
//     const url = new URLSearchParams(window.location.search);
//     const role = url.get("role");

//     document.getElementById("roleTitle").innerText =
//         role === "admin" ? "Admin Dashboard" :
//         role === "teacher" ? "Teacher Dashboard" :
//         "Student Dashboard";

//     if (role === "admin") {
//         loadPendingStudents();
//         loadTeachers();
//     }
//     if (role === "teacher") loadApprovedStudents();
//     if (role === "student") {
//         // inject fingerprint modal into DOM for students only
//         createFingerprintModal();
//         loadStudentInfo(url.get("roll"));

//         // If we were redirected here immediately after login and require verification,
//         // show the fingerprint modal and set pending data from sessionStorage.
//         // We no longer force fingerprint verification immediately after login.
//         // If the student wants to verify, they can click 'Scan Fingerprint' on the dashboard.
//     }

//     // If not a student, remove/hide fingerprint UI elements from the dashboard
//     if (role !== 'student') {
//         // Remove scan button (if present)
//         const scanBtn = document.getElementById('scanFingerprintBtn');
//         if (scanBtn && scanBtn.parentNode) scanBtn.parentNode.removeChild(scanBtn);
//         // fingerprint modal removed from HTML, no need to remove here
//     }
// }

// // Create and append fingerprint verification modal to document body (students only)
// function createFingerprintModal() {
//     if (document.getElementById('fingerprintModal')) return; // already present

//     const modalHtml = `
//     <div id="fingerprintModal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center;">
//         <div style="background: white; padding: 30px; border-radius: 10px; text-align: center; max-width: 400px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
//             <h3>🔐 Verify Fingerprint</h3>
//             <p style="color: #666; margin-bottom: 20px;">Place your registered finger on the scanner</p>
//             <div style="border: 2px dashed #2196F3; padding: 30px; border-radius: 8px; background: #f0f8ff; margin: 20px 0;">
//                 <button type="button" onclick="startFingerprintVerification()" id="startVerifyBtn" style="background: #2196F3; color: white; padding: 12px 24px; border: none; border-radius: 5px; cursor: pointer; font-weight: bold; font-size: 14px;">📱 Scan Fingerprint</button>
//                 <p id="verificationStatus" style="margin-top: 15px; font-size: 13px; color: #666;"></p>
//             </div>
//             <div style="display:flex; gap:8px; justify-content:center; align-items:center; margin-top:10px;">
//                 <button type="button" id="confirmVerifyBtn" style="display:none; background:#28a745; color:white; padding:10px 16px; border:none; border-radius:6px; cursor:pointer; font-weight:bold;">✓ Confirm</button>
//                 <button type="button" onclick="closeFingerprintModal()" style="background: #f44336; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer;">Cancel</button>
//             </div>
//         </div>
//     </div>`;

//     const wrapper = document.createElement('div');
//     wrapper.innerHTML = modalHtml;
//     document.body.appendChild(wrapper.firstElementChild);
// }

// // --------------------------------------------------
// // ADMIN → VIEW ALL STUDENTS & APPROVE
// // --------------------------------------------------

// let allStudentsData = {};
// let filteredRole = "all";
// let searchQuery = "";
// let previousPendingCount = 0;

// function loadPendingStudents() {
//     document.getElementById("adminPanel").style.display = "block";

//     firebase.database().ref("students")
//         .on("value", (snapshot) => {
//             allStudentsData = {};
//             let total = 0,
//                 approved = 0,
//                 pending = 0,
//                 fingerprint = 0;

//             snapshot.forEach((child) => {
//                 const st = child.val();
//                 allStudentsData[child.key] = st;
//                 total++;
//                 if (st.approved) approved++;
//                 else pending++;
//                 if (st.fingerprint) fingerprint++;
//             });

//             // Update pending badge and Approve All button
//             const badge = document.getElementById('pendingCountBadge');
//             const approveAllBtn = document.getElementById('approveAllBtn');
//             if (badge) {
//                 if (pending > 0) {
//                     badge.style.display = 'inline-block';
//                     badge.innerText = `Pending: ${pending}`;
//                 } else {
//                     badge.style.display = 'none';
//                 }
//             }
//             if (approveAllBtn) {
//                 approveAllBtn.style.display = pending > 0 ? 'inline-block' : 'none';
//             }

//             // Notify admin on new pending registrations
//             if (pending > previousPendingCount) {
//                 const diff = pending - previousPendingCount;
//                 showMessage(`🔔 ${diff} new registration${diff>1? 's':''} awaiting approval`, 'info');
//             }
//             previousPendingCount = pending;

//             // Display pending for approval
//             displayPendingForApproval();

//             // Populate attendance dropdown
//             populateAttendanceDropdown();

//             // Populate admin full student list
//             loadAllStudentsForAdmin();
//         });
// }

// function displayPendingForApproval() {
//     const box = document.getElementById("pendingStudents");
//     box.innerHTML = "";
//     let hasPending = false;

//     Object.keys(allStudentsData).forEach((roll) => {
//         const st = allStudentsData[roll];
//         if (!st.approved) {
//             hasPending = true;
//             box.innerHTML += `
//                 <div style="background: #fff3cd; padding: 12px; margin: 8px 0; border-radius: 8px; border-left: 4px solid #ff9800;">
//                     <p style="margin: 0 0 8px 0;"><b>${st.name}</b> (${st.roll})</p>
//                     <p style="margin: 0 0 8px 0; font-size: 13px;">📧 ${st.email}</p>
//                     <p style="margin: 0 0 10px 0; font-size: 13px;">Dept: ${st.department} | Year: ${st.year}</p>
//                     <div style="display:flex; gap:8px;">
//                         <button onclick="approveStudent('${st.roll}')" style="background: #28a745; color: white; border: none; padding: 8px 15px; border-radius: 6px; cursor: pointer; font-weight: bold;">✓ Approve</button>
//                         <button onclick="rejectStudent('${st.roll}')" style="background:#ff9800;color:white;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;">✗ Reject</button>
//                         <button onclick="removeStudent('${st.roll}')" style="background:#ff4444;color:white;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;">🗑 Remove</button>
//                     </div>
//                 </div>
//             `;
//         }
//     });

//     if (!hasPending) {
//         box.innerHTML = "<p style='color: #999; font-style: italic;'>✓ No pending approvals</p>";
//     }
// }

// function approveStudent(roll) {
//     firebase.database().ref("students/" + roll).update({
//         approved: true
//     });
//     showMessage("✓ Student Approved!", "success");
// }

// // Reject a student registration (mark as rejected). Does not delete record.
// function rejectStudent(roll) {
//     if (!confirm('Are you sure you want to reject this student registration?')) return;
//     const rejectedAt = new Date().toISOString();
//     firebase.database().ref("students/" + roll).update({
//         approved: false,
//         rejected: true,
//         rejectedAt: rejectedAt
//     }).then(() => {
//         showMessage('Student registration rejected', 'info');
//         // Optionally, send a notification/email in future
//     }).catch(err => {
//         console.error('Error rejecting student:', err);
//         showMessage('Error rejecting student: ' + (err.message || err), 'error');
//     });
// }

// // --------------------------------------------------
// // ADMIN → TEACHER MANAGEMENT
// // --------------------------------------------------

// function showTeacherForm() {
//     document.getElementById("addTeacherForm").style.display = "block";
// }

// function hideTeacherForm() {
//     const formEl = document.getElementById("addTeacherForm");
//     if (formEl) formEl.style.display = "none";
//     if (document.getElementById("teacherName")) document.getElementById("teacherName").value = "";
//     if (document.getElementById("teacherEmail")) document.getElementById("teacherEmail").value = "";
//     if (document.getElementById("teacherBranch")) document.getElementById("teacherBranch").value = "";
// }

// function addTeacher() {
//     const name = document.getElementById("teacherName").value.trim();
//     const email = document.getElementById("teacherEmail").value.trim();
//     const branch = document.getElementById("teacherBranch") ? document.getElementById("teacherBranch").value : "";

//     if (!name) {
//         showMessage("कृपया Teacher का नाम डालें", "error");
//         return;
//     }

//     if (!branch) {
//         showMessage("कृपया Branch चुनें", "error");
//         return;
//     }

//     // Disable save button if present
//     const saveBtn = document.getElementById("saveTeacherBtn");
//     if (saveBtn) { saveBtn.disabled = true;
//         saveBtn.style.opacity = 0.7; }
//     showMessage("Adding teacher...", "info");

//     const teachersRef = firebase.database().ref("teachers").push();
//     const teacherKey = teachersRef.key;
//     teachersRef.set({
//             name: name,
//             email: email || "",
//             branch: branch || "",
//             createdAt: Date.now()
//         })
//         .then(() => {
//             showMessage("Teacher added successfully", "success");

//             // re-enable save button
//             if (saveBtn) { saveBtn.disabled = false;
//                 saveBtn.style.opacity = 1; }

//             // clear fields
//             if (document.getElementById("teacherName")) document.getElementById("teacherName").value = "";
//             if (document.getElementById("teacherEmail")) document.getElementById("teacherEmail").value = "";
//             if (document.getElementById("teacherBranch")) document.getElementById("teacherBranch").value = "";

//             // If on add_teacher page, show created details (do not redirect)
//             if (window.location.pathname.includes("add_teacher.html")) {
//                 const createdBox = document.getElementById('teacherCreated');
//                 const createdDetails = document.getElementById('teacherCreatedDetails');
//                 if (createdBox && createdDetails) {
//                     createdDetails.innerHTML = `
//                     <div><strong>Name:</strong> ${name}</div>
//                     <div><strong>Email:</strong> ${email || '-'}</div>
//                     <div><strong>Branch:</strong> ${branch || '-'}</div>
//                     <div style="margin-top:6px;"><strong>Firebase Key:</strong> <code>${teacherKey}</code></div>
//                 `;
//                     createdBox.style.display = 'block';
//                 }
//             } else {
//                 if (document.getElementById("teacherList")) loadTeachers();
//             }
//         })
//         .catch(err => {
//             showMessage(err.message, "error");
//             if (saveBtn) { saveBtn.disabled = false;
//                 saveBtn.style.opacity = 1; }
//         });
// }

// function loadTeachers() {
//     const box = document.getElementById("teacherList");
//     box.innerHTML = "<p style='color:#666;'>Loading teachers...</p>";

//     firebase.database().ref("teachers").orderByChild("createdAt").once("value", (snapshot) => {
//         box.innerHTML = "";
//         if (!snapshot.exists()) {
//             box.innerHTML = "<p style='color:#999; font-style: italic;'>No teachers added yet</p>";
//             return;
//         }
//         const search = (document.getElementById('teacherSearch') && document.getElementById('teacherSearch').value || '').toLowerCase().trim();
//         snapshot.forEach((child) => {
//             const t = child.val();
//             const displayStr = `${t.name} ${t.branch || ''}`.toLowerCase();
//             if (search && !displayStr.includes(search)) return; // filter
//             box.innerHTML += `
//                 <div style="background:#f8f9fa; padding:10px; border-radius:8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
//                     <div>
//                         <strong>${t.name}</strong> <small style='color:#666;'>[${t.branch || '-'}]</small><br>
//                         <small style='color:#666;'>${t.email || "-"}</small>
//                     </div>
//                     <div>
//                         <button onclick="removeTeacher('${child.key}')" style="background:#ff4d4d; color:white; border:none; padding:6px 10px; border-radius:6px; cursor:pointer;">Remove</button>
//                     </div>
//                 </div>
//             `;
//         });
//     });
// }

// function removeTeacher(key) {
//     if (!confirm("Are you sure you want to remove this teacher?")) return;
//     firebase.database().ref("teachers/" + key).remove()
//         .then(() => {
//             showMessage("Teacher removed", "success");
//             loadTeachers();
//         })
//         .catch(err => showMessage(err.message, "error"));
// }

// // --------------------------------------------------
// // ADMIN → TAB SWITCHING
// // --------------------------------------------------

// function switchAdminTab(tab) {
//     // Hide all tabs
//     document.getElementById("overviewTab").style.display = "none";
//     document.getElementById("attendanceTab").style.display = "none";

//     // Show selected tab
//     if (tab === "overview") {
//         document.getElementById("overviewTab").style.display = "block";
//         document.getElementById("tabOverview").style.background = "#007bff";
//         document.getElementById("tabOverview").style.color = "white";
//         document.getElementById("tabAttendance").style.background = "#e0e0e0";
//         document.getElementById("tabAttendance").style.color = "#333";
//     } else if (tab === "attendance") {
//         document.getElementById("attendanceTab").style.display = "block";
//         document.getElementById("tabAttendance").style.background = "#007bff";
//         document.getElementById("tabAttendance").style.color = "white";
//         document.getElementById("tabOverview").style.background = "#e0e0e0";
//         document.getElementById("tabOverview").style.color = "#333";
//     }
// }

// // --------------------------------------------------
// // ADMIN → ATTENDANCE VIEWING
// // --------------------------------------------------

// function populateAttendanceDropdown() {
//     const dropdown = document.getElementById("attendanceStudent");
//     const currentValue = dropdown.value;

//     dropdown.innerHTML = '<option value="">Select Student to View Attendance</option>';

//     Object.keys(allStudentsData).forEach((roll) => {
//         const st = allStudentsData[roll];
//         const option = document.createElement("option");
//         option.value = roll;
//         option.textContent = `${st.name} (${st.roll})`;
//         dropdown.appendChild(option);
//     });

//     // Event listener for dropdown change
//     dropdown.removeEventListener("change", onAttendanceStudentChange);
//     dropdown.addEventListener("change", onAttendanceStudentChange);
// }

// function onAttendanceStudentChange() {
//     const roll = document.getElementById("attendanceStudent").value;
//     if (roll) {
//         loadAttendanceRecords(roll);
//     }
// }

// function loadAttendanceRecords(roll) {
//     const recordsBox = document.getElementById("attendanceRecords");
//     recordsBox.innerHTML = "<p style='text-align: center; color: #666;'>Loading...</p>";

//     firebase.database().ref("attendance/" + roll)
//         .on("value", (snapshot) => {
//             recordsBox.innerHTML = "";

//             if (!snapshot.exists()) {
//                 recordsBox.innerHTML = "<p style='color: #999; text-align: center;'>No attendance records found</p>";
//                 return;
//             }

//             const records = snapshot.val();
//             let totalPresent = 0;
//             let totalClasses = 0;
//             let html = "";

//             // Sort records by date (newest first)
//             const sortedDates = Object.keys(records).sort().reverse();

//             sortedDates.forEach((date) => {
//                 const status = records[date];
//                 totalClasses++;
//                 if (status === "present") totalPresent++;

//                 const statusColor = status === "present" ? "#28a745" : "#ff4444";
//                 const statusIcon = status === "present" ? "✓" : "✗";
//                 const statusText = status === "present" ? "Present" : "Absent";

//                 html += `
//                     <div style="background: ${status === 'present' ? '#e8f5e9' : '#ffebee'}; padding: 12px; margin: 8px 0; border-radius: 8px; border-left: 4px solid ${statusColor}; display: flex; justify-content: space-between; align-items: center;">
//                         <div>
//                             <p style="margin: 0; font-weight: bold; font-size: 16px;">${date}</p>
//                             <p style="margin: 5px 0 0 0; font-size: 12px; color: #666;">Status: <span style="color: ${statusColor}; font-weight: bold;">${statusText}</span></p>
//                         </div>
//                         <div style="font-size: 24px; color: ${statusColor};">${statusIcon}</div>
//                     </div>
//                 `;
//             });

//             const percentage = totalClasses > 0 ? ((totalPresent / totalClasses) * 100).toFixed(1) : 0;

//             recordsBox.innerHTML = `
//                 <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin-bottom: 20px; display: flex; gap: 20px; justify-content: space-around;">
//                     <div style="text-align: center;">
//                         <p style="color: #666; font-size: 12px; margin: 0;">Total Classes</p>
//                         <h3 style="color: #007bff; margin: 5px 0;">${totalClasses}</h3>
//                     </div>
//                     <div style="text-align: center;">
//                         <p style="color: #666; font-size: 12px; margin: 0;">Present</p>
//                         <h3 style="color: #28a745; margin: 5px 0;">${totalPresent}</h3>
//                     </div>
//                     <div style="text-align: center;">
//                         <p style="color: #666; font-size: 12px; margin: 0;">Absent</p>
//                         <h3 style="color: #ff4444; margin: 5px 0;">${totalClasses - totalPresent}</h3>
//                     </div>
//                     <div style="text-align: center;">
//                         <p style="color: #666; font-size: 12px; margin: 0;">Attendance %</p>
//                         <h3 style="color: ${percentage >= 75 ? '#28a745' : '#ff9800'}; margin: 5px 0;">${percentage}%</h3>
//                     </div>
//                 </div>
//                 <h5 style="margin-top: 15px;">Attendance History:</h5>
//                 ${html}
//             `;
//         });
// }

// // --------------------------------------------------
// // TEACHER → VIEW APPROVED STUDENTS
// // --------------------------------------------------

// function loadApprovedStudents() {
//     document.getElementById("teacherPanel").style.display = "block";

//     const box = document.getElementById("approvedStudents");

//     firebase.database().ref("students")
//         .orderByChild("approved")
//         .equalTo(true)
//         .on("value", (snapshot) => {

//             box.innerHTML = "";

//             snapshot.forEach((child) => {
//                 const st = child.val();
//                 const rollKey = child.key;
//                 box.innerHTML += `
//                     <div style="background:#f8f9fa; padding:10px; border-radius:8px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
//                         <div>
//                             <strong>${st.name}</strong> <small style='color:#666;'>(${st.roll || rollKey})</small><br>
//                             <small style='color:#666;'>Dept: ${st.department || '-'}, Year: ${st.year || '-'}</small>
//                         </div>
//                         <div style="display:flex; gap:8px;">
//                             <button onclick="viewStudentForTeacher('${rollKey}')" style="background:#17a2b8;color:white;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">👁 View</button>
//                         </div>
//                     </div>
//                 `;
//             });
//         });
// }

// /**
//  * View student details inside the teacher panel
//  */
// function viewStudentForTeacher(roll) {
//     const details = document.getElementById('teacherStudentDetails');
//     if (!details) return;

//     details.innerHTML = '<p style="color:#666;">Loading student details...</p>';

//     firebase.database().ref('students/' + roll).once('value')
//         .then(snap => {
//             if (!snap.exists()) {
//                 details.innerHTML = '<p style="color:#c00;">Student not found</p>';
//                 return;
//             }

//             const st = snap.val();
//             const html = `
//                 <h4 style="margin-top:0;">${st.name} <small style='color:#666;'>(${st.roll || roll})</small></h4>
//                 <p style="margin:6px 0;"><strong>Email:</strong> ${st.email || '-'}</p>
//                 <p style="margin:6px 0;"><strong>Department:</strong> ${st.department || '-'}</p>
//                 <p style="margin:6px 0;"><strong>Year:</strong> ${st.year || '-'}</p>
//                 <p style="margin:6px 0;"><strong>Approved:</strong> ${st.approved ? 'Yes' : 'No'}</p>
//                 <p style="margin:6px 0;"><strong>Fingerprint:</strong> ${st.fingerprint ? 'Registered' : 'Not Registered'}</p>
//                 <hr>
//                 <h5 style="margin:8px 0;">Recent Attendance</h5>
//                 <div id="teacherRecentAttendance">Loading...</div>
//             `;

//             details.innerHTML = html;

//             // Load last 5 attendance entries
//             firebase.database().ref('attendance/' + roll).once('value')
//                 .then(attSnap => {
//                     const box = document.getElementById('teacherRecentAttendance');
//                     if (!attSnap.exists()) {
//                         box.innerHTML = '<p style="color:#999;">No attendance records</p>';
//                         return;
//                     }

//                     const records = attSnap.val();
//                     const dates = Object.keys(records).sort().reverse().slice(0, 5);
//                     let out = '';
//                     dates.forEach(d => {
//                         const status = records[d];
//                         out += `<div style="padding:8px;border-radius:6px;margin-bottom:6px;background:${status==='present'?'#e8f5e9':'#fff3f3'};border-left:4px solid ${status==='present'?'#28a745':'#ff4444'};">${d} — <strong style="color:${status==='present'?'#28a745':'#ff4444'};">${status==='present'?'Present':'Absent'}</strong></div>`;
//                     });
//                     box.innerHTML = out;
//                 })
//                 .catch(err => {
//                     const box = document.getElementById('teacherRecentAttendance');
//                     box.innerHTML = '<p style="color:#c00;">Error loading attendance</p>';
//                     console.error('Error loading attendance for teacher view', err);
//                 });
//         })
//         .catch(err => {
//             details.innerHTML = '<p style="color:#c00;">Error loading student</p>';
//             console.error('Error fetching student for teacher view', err);
//         });
// }

// // --------------------------------------------------
// // STUDENT → PERSONAL DASHBOARD
// // --------------------------------------------------

// let currentStudentRoll = null;

// function loadStudentInfo(roll) {
//     currentStudentRoll = roll;
//     const studentPanel = document.getElementById("studentPanel");
//     const markBtn = document.getElementById("markAttendanceBtn");

//     if (studentPanel) studentPanel.style.display = "block";
//     if (markBtn) { markBtn.style.display = 'none';
//         markBtn.disabled = false;
//         markBtn.innerText = '✓ Mark Attendance'; }

//     firebase.database().ref("students/" + roll)
//         .on("value", (snapshot) => {
//             const st = snapshot.val();

//             document.getElementById("studentInfo").innerHTML = `
//                 <b>${st.name}</b> (${st.roll})<br>
//                 Dept: ${st.department} | Year: ${st.year}
//             `;

//             document.getElementById("fpStatus").innerText =
//                 st.fingerprint ? "Registered" : "Not Registered";

//             // Show Enroll Fingerprint button when not registered
//             const enrollContainerId = 'enrollFingerprintContainer';
//             let enrollContainer = document.getElementById(enrollContainerId);
//             if (!enrollContainer) {
//                 enrollContainer = document.createElement('div');
//                 enrollContainer.id = enrollContainerId;
//                 enrollContainer.style.marginTop = '10px';
//                 document.getElementById('studentInfo').appendChild(enrollContainer);
//             }
//             enrollContainer.innerHTML = '';
//             if (!st.fingerprint) {
//                 enrollContainer.innerHTML = `<button id="enrollFingerprintBtn" style="background:#0069d9;color:white;border:none;padding:8px 14px;border-radius:6px;cursor:pointer;margin-top:8px;">👆 Enroll Fingerprint</button>`;
//                 const enrollBtn = document.getElementById('enrollFingerprintBtn');
//                 if (enrollBtn) enrollBtn.onclick = () => { enrollFingerprint(roll); };
//             }

//             // Show and wire the Mark Attendance button
//             if (markBtn) {
//                 markBtn.style.display = 'inline-block';
//                 markBtn.disabled = true; // temporarily until we check
//                 markBtn.onclick = () => { markAttendance(roll); };

//                 // Check if today's attendance already exists
//                 const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
//                 firebase.database().ref('attendance/' + roll + '/' + today).once('value')
//                     .then(snap => {
//                         if (snap.exists()) {
//                             markBtn.disabled = true;
//                             markBtn.innerText = '✓ Attendance Marked';
//                         } else {
//                             markBtn.disabled = false;
//                             markBtn.innerText = '✓ Mark Attendance';
//                         }
//                     })
//                     .catch(() => {
//                         // On error, still allow marking
//                         markBtn.disabled = false;
//                     });
//             }
//             // Show and wire the Scan Fingerprint button for student dashboard
//             const scanBtn = document.getElementById('scanFingerprintBtn');
//             if (scanBtn) {
//                 scanBtn.style.display = 'inline-block';
//                 scanBtn.disabled = false;
//                 scanBtn.onclick = () => { scanFingerprintForAttendance(roll); };
//             }
//         });
// }

// // --------------------------------------------------
// // STUDENT → MARK ATTENDANCE
// // --------------------------------------------------

// /**
//  * Enroll fingerprint for the given student roll.
//  * This triggers a simulated capture using startFingerprintCapture()
//  * and when capture completes, writes the fingerprint hash to DB.
//  */
// function enrollFingerprint(roll) {
//     if (!roll) { showMessage('Roll not found', 'error'); return; }
//     if (!fingerprintAllowed()) { showMessage('Fingerprint option is available for students only', 'error'); return; }

//     const enrollBtn = document.getElementById('enrollFingerprintBtn');
//     const fpStatus = document.getElementById('fpStatus');
//     if (enrollBtn) { enrollBtn.disabled = true;
//         enrollBtn.innerText = 'Scanning...'; }
//     if (fpStatus) fpStatus.innerText = 'Scanning...';

//     // Reset any previous captured data
//     currentFingerprintData = null;

//     // Start simulated capture
//     startFingerprintCapture();

//     // Poll for currentFingerprintData (timeout 12s)
//     const start = Date.now();
//     const iv = setInterval(() => {
//         if (currentFingerprintData) {
//             clearInterval(iv);
//             // Save to DB
//             const updates = {
//                 fingerprint: currentFingerprintData,
//                 fingerprintEnrolledAt: new Date().toLocaleString('en-IN')
//             };
//             firebase.database().ref('students/' + roll).update(updates)
//                 .then(() => {
//                     showMessage('✓ Fingerprint enrolled successfully', 'success');
//                     try { showSuccessTick(); } catch (e) { /* ignore */ }
//                     if (fpStatus) fpStatus.innerText = 'Registered';
//                     if (enrollBtn) { enrollBtn.innerText = 'Enrolled ✓';
//                         enrollBtn.disabled = true; }
//                     // clear captured data from memory
//                     currentFingerprintData = null;
//                 })
//                 .catch(err => {
//                     console.error('Error saving fingerprint:', err);
//                     showMessage('Error saving fingerprint: ' + (err.message || err), 'error');
//                     if (enrollBtn) { enrollBtn.innerText = 'Enroll Fingerprint';
//                         enrollBtn.disabled = false; }
//                     if (fpStatus) fpStatus.innerText = 'Not Registered';
//                 });
//             return;
//         }
//         if (Date.now() - start > 12000) {
//             clearInterval(iv);
//             showMessage('Fingerprint capture timed out. Try again.', 'error');
//             if (enrollBtn) { enrollBtn.innerText = 'Enroll Fingerprint';
//                 enrollBtn.disabled = false; }
//             if (fpStatus) fpStatus.innerText = 'Not Registered';
//         }
//     }, 400);
// }

// function markAttendance(roll) {
//     if (!roll) {
//         showMessage('Roll not found', 'error');
//         return;
//     }

//     const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
//     const btn = document.getElementById('markAttendanceBtn');
//     if (btn) { btn.disabled = true;
//         btn.innerText = 'Marking...'; }

//     const attRef = firebase.database().ref('attendance/' + roll + '/' + today);
//     attRef.once('value')
//         .then(snap => {
//             if (snap.exists()) {
//                 showMessage('Attendance already marked for today', 'info');
//                 if (btn) { btn.innerText = '✓ Attendance Marked';
//                     btn.disabled = true; }
//                 return null;
//             }
//             // write present status
//             return attRef.set('present');
//         })
//         .then((res) => {
//             if (res === null) return; // already existed
//             showMessage('Attendance recorded. ✓', 'success');
//             if (btn) { btn.innerText = '✓ Attendance Marked';
//                 btn.disabled = true; }
//         })
//         .catch(err => {
//             showMessage(err.message || 'Error recording attendance', 'error');
//             if (btn) { btn.innerText = '✓ Mark Attendance';
//                 btn.disabled = false; }
//         });
// }

// // --------------------------------------------------
// // LOGOUT
// // --------------------------------------------------

// function logout() {
//     firebase.auth().signOut();
//     window.location.href = "index.html";
// }

// // --------------------------------------------------
// // ADMIN → EXPORT TO EXCEL
// // --------------------------------------------------

// function exportToExcel() {
//     // Check if XLSX available; use CSV fallback if not
//     if (typeof XLSX === 'undefined') {
//         alert("XLSX library not available. Downloading as CSV instead...");
//         exportToCSVAll();
//         return;
//     }

//     alert("Preparing Excel file... Please wait!");

//     // Fetch all students directly from Firebase to ensure export contains full data
//     firebase.database().ref("students").once("value")
//         .then((snapshot) => {
//             if (!snapshot.exists()) {
//                 alert("No students found in database!");
//                 return;
//             }
//             const studentsData = [];
//             const studentsMap = {};
//             const rolls = [];

//             snapshot.forEach((child) => {
//                 const st = child.val();
//                 // ensure roll key
//                 const rollKey = st.roll || child.key;
//                 rolls.push(rollKey);

//                 // populate array for Students sheet
//                 studentsData.push({
//                     "Roll Number": rollKey,
//                     "Name": st.name || "",
//                     "Email": st.email || "",
//                     "Department": st.department || "",
//                     "Year": st.year || "",
//                     "Approved": st.approved ? "Yes" : "No",
//                     "Fingerprint Registered": st.fingerprint ? "Yes" : "No"
//                 });

//                 // populate map for quick lookup when creating attendance/summary sheets
//                 studentsMap[rollKey] = st;
//             });

//             const allAttendanceData = {};
//             let completed = 0;
//             const total = rolls.length;

//             // Fetch attendance for each roll
//             if (total === 0) {
//                 // No students, just create workbook with empty data
//                 createExcelFile(studentsData, allAttendanceData, studentsMap);
//             } else {
//                 rolls.forEach((r) => {
//                     firebase.database().ref("attendance/" + r).once("value")
//                         .then((attSnap) => {
//                             if (attSnap.exists()) allAttendanceData[r] = attSnap.val();
//                         })
//                         .catch(() => { /* ignore individual errors */ })
//                         .finally(() => {
//                             completed++;
//                             if (completed === total) {
//                                 createExcelFile(studentsData, allAttendanceData, studentsMap);
//                             }
//                         });
//                 });
//             }
//         })
//         .catch((err) => {
//             console.error("Error fetching students:", err);
//             alert("Error fetching students: " + err.message);
//         });
// }

// function createExcelFile(studentsData, allAttendanceData, studentsMap) {
//     try {
//         // Create workbook
//         const workbook = XLSX.utils.book_new();

//         // Define header style (Blue background, white text, bold)
//         const headerStyle = {
//             fill: { fgColor: { rgb: "FF007BFF" } },
//             font: { bold: true, color: { rgb: "FFFFFFFF" }, size: 12 },
//             alignment: { horizontal: "center", vertical: "center", wrapText: true },
//             border: {
//                 top: { style: "thin", color: { rgb: "FF000000" } },
//                 bottom: { style: "thin", color: { rgb: "FF000000" } },
//                 left: { style: "thin", color: { rgb: "FF000000" } },
//                 right: { style: "thin", color: { rgb: "FF000000" } }
//             }
//         };

//         // Define cell style (Light gray border)
//         const cellStyle = {
//             alignment: { horizontal: "left", vertical: "center", wrapText: true },
//             border: {
//                 top: { style: "thin", color: { rgb: "FFE0E0E0" } },
//                 bottom: { style: "thin", color: { rgb: "FFE0E0E0" } },
//                 left: { style: "thin", color: { rgb: "FFE0E0E0" } },
//                 right: { style: "thin", color: { rgb: "FFE0E0E0" } }
//             }
//         };

//         // Sheet 1: Students List
//         const studentsSheet = XLSX.utils.json_to_sheet(studentsData);
//         studentsSheet['!cols'] = [
//             { wch: 15 }, { wch: 20 }, { wch: 25 },
//             { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 20 }
//         ];

//         // Apply header style to first row
//         for (let i = 0; i < 7; i++) {
//             const cellRef = XLSX.utils.encode_col(i) + "1";
//             if (!studentsSheet[cellRef]) studentsSheet[cellRef] = {};
//             studentsSheet[cellRef].s = headerStyle;
//         }

//         // Apply cell styles to data rows
//         for (let row = 2; row <= studentsData.length + 1; row++) {
//             for (let col = 0; col < 7; col++) {
//                 const cellRef = XLSX.utils.encode_col(col) + row;
//                 if (!studentsSheet[cellRef]) studentsSheet[cellRef] = {};
//                 studentsSheet[cellRef].s = cellStyle;
//             }
//         }

//         XLSX.utils.book_append_sheet(workbook, studentsSheet, "Students");

//         // Sheet 2: Attendance Records
//         let attendanceData = [];
//         Object.keys(allAttendanceData).forEach((roll) => {
//             const records = allAttendanceData[roll];
//             const student = (studentsMap && studentsMap[roll]) ? studentsMap[roll] : { name: '-', department: '-', year: '' };

//             Object.keys(records).forEach((date) => {
//                 attendanceData.push({
//                     "Roll Number": roll,
//                     "Student Name": student.name || '-',
//                     "Date": date,
//                     "Status": records[date],
//                     "Department": student.department || '-',
//                     "Year": student.year || ''
//                 });
//             });
//         });

//         if (attendanceData.length > 0) {
//             const attendanceSheet = XLSX.utils.json_to_sheet(attendanceData);
//             attendanceSheet['!cols'] = [
//                 { wch: 15 }, { wch: 20 }, { wch: 12 },
//                 { wch: 12 }, { wch: 18 }, { wch: 8 }
//             ];

//             // Apply header style
//             for (let i = 0; i < 6; i++) {
//                 const cellRef = XLSX.utils.encode_col(i) + "1";
//                 if (!attendanceSheet[cellRef]) attendanceSheet[cellRef] = {};
//                 attendanceSheet[cellRef].s = headerStyle;
//             }

//             // Apply cell styles with color coding for status
//             for (let row = 2; row <= attendanceData.length + 1; row++) {
//                 for (let col = 0; col < 6; col++) {
//                     const cellRef = XLSX.utils.encode_col(col) + row;
//                     if (!attendanceSheet[cellRef]) attendanceSheet[cellRef] = {};

//                     // Color code the status column
//                     if (col === 3) {
//                         const status = attendanceData[row - 2].Status;
//                         if (status === "present") {
//                             attendanceSheet[cellRef].s = {
//                                 ...cellStyle,
//                                 fill: { fgColor: { rgb: "FFE8F5E9" } }
//                             };
//                         } else if (status === "absent") {
//                             attendanceSheet[cellRef].s = {
//                                 ...cellStyle,
//                                 fill: { fgColor: { rgb: "FFFFE0E0" } }
//                             };
//                         } else {
//                             attendanceSheet[cellRef].s = cellStyle;
//                         }
//                     } else {
//                         attendanceSheet[cellRef].s = cellStyle;
//                     }
//                 }
//             }

//             XLSX.utils.book_append_sheet(workbook, attendanceSheet, "Attendance");
//         }

//         // Sheet 3: Attendance Summary
//         let summaryData = [];
//         Object.keys(studentsMap || {}).forEach((roll) => {
//             const student = studentsMap[roll];
//             const records = allAttendanceData[roll] || {};

//             let totalClasses = 0;
//             let presentCount = 0;

//             Object.keys(records).forEach((date) => {
//                 totalClasses++;
//                 if (records[date] === "present") {
//                     presentCount++;
//                 }
//             });

//             const attendance_percentage = totalClasses > 0 ? ((presentCount / totalClasses) * 100).toFixed(2) : "N/A";

//             summaryData.push({
//                 "Roll Number": roll,
//                 "Name": student.name,
//                 "Department": student.department,
//                 "Year": student.year,
//                 "Total Classes": totalClasses,
//                 "Present": presentCount,
//                 "Absent": totalClasses - presentCount,
//                 "Attendance %": attendance_percentage
//             });
//         });

//         if (summaryData.length > 0) {
//             const summarySheet = XLSX.utils.json_to_sheet(summaryData);
//             summarySheet['!cols'] = [
//                 { wch: 15 }, { wch: 20 }, { wch: 18 },
//                 { wch: 8 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 14 }
//             ];

//             // Apply header style
//             for (let i = 0; i < 8; i++) {
//                 const cellRef = XLSX.utils.encode_col(i) + "1";
//                 if (!summarySheet[cellRef]) summarySheet[cellRef] = {};
//                 summarySheet[cellRef].s = headerStyle;
//             }

//             // Apply cell styles with color coding for attendance %
//             for (let row = 2; row <= summaryData.length + 1; row++) {
//                 for (let col = 0; col < 8; col++) {
//                     const cellRef = XLSX.utils.encode_col(col) + row;
//                     if (!summarySheet[cellRef]) summarySheet[cellRef] = {};

//                     // Color code the attendance percentage column
//                     if (col === 7) {
//                         const percentage = parseFloat(summaryData[row - 2]["Attendance %"]);
//                         if (percentage >= 75) {
//                             summarySheet[cellRef].s = {
//                                 ...cellStyle,
//                                 fill: { fgColor: { rgb: "FFE8F5E9" } },
//                                 font: { bold: true, color: { rgb: "FF2E7D32" } }
//                             };
//                         } else if (percentage >= 50) {
//                             summarySheet[cellRef].s = {
//                                 ...cellStyle,
//                                 fill: { fgColor: { rgb: "FFFFF3E0" } },
//                                 font: { bold: true, color: { rgb: "FFF57C00" } }
//                             };
//                         } else {
//                             summarySheet[cellRef].s = {
//                                 ...cellStyle,
//                                 fill: { fgColor: { rgb: "FFFFE0E0" } },
//                                 font: { bold: true, color: { rgb: "FFC62828" } }
//                             };
//                         }
//                     } else {
//                         summarySheet[cellRef].s = cellStyle;
//                     }
//                 }
//             }

//             XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
//         }

//         // Download the file
//         const fileName = `Attendance_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
//         XLSX.writeFile(workbook, fileName);

//         alert(`✓ Excel file downloaded successfully!\nFile: ${fileName}`);

//     } catch (error) {
//         console.error("Error creating Excel file:", error);
//         alert("Error creating Excel file: " + error.message);
//     }
// }

// // Approve all pending students at once
// function approveAll() {
//     if (!confirm('Are you sure you want to approve all pending students?')) return;

//     const updates = {};
//     let any = false;
//     Object.keys(allStudentsData).forEach((roll) => {
//         const st = allStudentsData[roll];
//         if (!st.approved) {
//             updates['/students/' + roll + '/approved'] = true;
//             any = true;
//         }
//     });

//     if (!any) { showMessage('No pending students to approve', 'info'); return; }

//     firebase.database().ref().update(updates)
//         .then(() => {
//             showMessage('All pending students approved', 'success');
//             // refresh list
//             loadPendingStudents();
//         })
//         .catch(err => showMessage(err.message || 'Error approving students', 'error'));
// }

// // --------------------------------------------------
// // EXPORT → Students List Only
// // --------------------------------------------------
// function exportStudentsList() {
//     // Check if XLSX available; use CSV fallback if not
//     if (typeof XLSX === 'undefined') {
//         alert("XLSX library not available. Downloading as CSV instead...");
//         exportStudentsCSV();
//         return;
//     }

//     alert('Preparing students list...');

//     firebase.database().ref('students').once('value')
//         .then((snapshot) => {
//             if (!snapshot.exists()) {
//                 alert('No students found in database!');
//                 return;
//             }

//             const studentsData = [];
//             snapshot.forEach((child) => {
//                 const st = child.val();
//                 const rollKey = st.roll || child.key;
//                 studentsData.push({
//                     'Roll Number': rollKey,
//                     'Name': st.name || '',
//                     'Email': st.email || '',
//                     'Department': st.department || '',
//                     'Year': st.year || '',
//                     'Approved': st.approved ? 'Yes' : 'No',
//                     'Fingerprint Registered': st.fingerprint ? 'Yes' : 'No'
//                 });
//             });

//             try {
//                 const workbook = XLSX.utils.book_new();
//                 const sheet = XLSX.utils.json_to_sheet(studentsData);
//                 sheet['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 28 }, { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 18 }];
//                 XLSX.utils.book_append_sheet(workbook, sheet, 'Students');
//                 const fileName = `Students_List_${new Date().toISOString().slice(0,10)}.xlsx`;
//                 XLSX.writeFile(workbook, fileName);
//                 alert('Students list downloaded: ' + fileName);
//             } catch (err) {
//                 console.error('Error creating students Excel:', err);
//                 alert('Error creating students Excel: ' + (err.message || err));
//             }
//         })
//         .catch((err) => {
//             console.error('Error fetching students:', err);
//             alert('Error fetching students: ' + err.message);
//         });
// }

// // --------------------------------------------------
// // FINGERPRINT SYSTEM - REGISTRATION & VERIFICATION
// // --------------------------------------------------

// // Helper: return true when fingerprint actions are allowed (student contexts)
// function fingerprintAllowed() {
//     try {
//         // If login flow set student role
//         if (typeof pendingLoginRole !== 'undefined' && pendingLoginRole === 'student') return true;

//         // If a pending student roll is set (dashboard student view)
//         if (window.pendingStudentRoll) return true;

//         // If scan-for-attendance flow is active
//         if (window.scanForAttendance) return true;

//         // If on dashboard and role=student in query param
//         if (window.location.pathname.includes('dashboard.html')) {
//             const url = new URLSearchParams(window.location.search);
//             if (url.get('role') === 'student') return true;
//         }
//         // Allow fingerprint capture when registration form is visible on index.html
//         try {
//             const regForm = document.getElementById('registerForm');
//             if (regForm && regForm.style && regForm.style.display !== 'none') return true;
//         } catch (e) { /* ignore */ }
//     } catch (e) {
//         // fallback deny
//     }
//     return false;
// }

// /**
//  * Start fingerprint capture during registration
//  * Waits for real fingerprint from ESP32 physical sensor
//  */
// function startFingerprintCapture() {
//     if (!fingerprintAllowed()) {
//         showMessage('Fingerprint option is available for students only', 'error');
//         return;
//     }

//     const statusEl = document.getElementById("fingerprintStatus");
//     const btnEl = document.getElementById("startFingerprintBtn");

//     statusEl.innerHTML = "🔄 Waiting for ESP32 Fingerprint Scanner...<br><small>Go to Serial Menu on ESP32 → Press 1 to Enroll</small>";
//     btnEl.disabled = true;
//     btnEl.style.opacity = "0.5";

//     // Show instructions for ESP32
//     const roll = document.getElementById("regRoll").value;
//     if (!roll) {
//         statusEl.innerHTML = "⚠️ Please enter Roll Number first";
//         btnEl.disabled = false;
//         btnEl.style.opacity = "1";
//         return;
//     }

//     // Store current roll for ESP32 enrollment
//     window.currentEnrollRoll = roll;

//     // Listen for fingerprint from Firebase
//     const fingerprintRef = firebase.database().ref("temp/fingerprint_enroll/" + roll);

//     // Set a timeout (60 seconds to enroll)
//     const timeout = setTimeout(() => {
//         statusEl.innerHTML = "❌ Timeout! ESP32 enrollment took too long.<br><small>Try again</small>";
//         btnEl.disabled = false;
//         btnEl.style.opacity = "1";
//         fingerprintRef.off('value');
//     }, 60000);

//     // Listen for enrollment completion from ESP32
//     fingerprintRef.on('value', (snapshot) => {
//         if (snapshot.exists()) {
//             const data = snapshot.val();

//             if (data.status === 'success' && data.id) {
//                 clearTimeout(timeout);

//                 // Store fingerprint ID and metadata
//                 currentFingerprintData = {
//                     fingerprintId: data.id,
//                     roll: roll,
//                     enrolledAt: data.enrolledAt,
//                     sensor: 'R307',
//                     confidence: data.confidence || 100
//                 };

//                 statusEl.innerHTML = `✅ Fingerprint Enrolled!<br><small>ID: ${data.id} | Score: ${data.confidence}%</small>`;
//                 btnEl.style.background = "#4CAF50";
//                 btnEl.innerHTML = "✓ Fingerprint Saved";
//                 btnEl.disabled = true;

//                 // Clean up
//                 fingerprintRef.off('value');

//                 // Remove from temp storage
//                 firebase.database().ref("temp/fingerprint_enroll/" + roll).remove();
//             } else if (data.status === 'error') {
//                 clearTimeout(timeout);
//                 statusEl.innerHTML = `❌ Enrollment Failed: ${data.message}<br><small>Try again on ESP32</small>`;
//                 btnEl.disabled = false;
//                 btnEl.style.opacity = "1";
//                 fingerprintRef.off('value');
//             }
//         }
//     });
// }



// // New: Start fingerprint verification but support a scan-for-attendance flow.
// function startFingerprintVerification() {
//     // Only allow verification on the dashboard page or when scan-for-attendance flow is active.
//     if (!(window.location.pathname.includes('dashboard.html') || window.scanForAttendance)) {
//         showMessage('Fingerprint verification is performed after login on the dashboard', 'error');
//         return;
//     }

//     const statusEl = document.getElementById("verificationStatus");
//     const btnEl = document.getElementById("startVerifyBtn");

//     fingerprintVerificationAttempts++;

//     statusEl.innerHTML = "Scanning... कृपया प्रतीक्षा करें 👆";
//     btnEl.disabled = true;
//     btnEl.style.opacity = "0.5";

//     // Simulate fingerprint scanning (3 seconds)
//     setTimeout(() => {
//         const scannedFingerprint = generateFingerprintHash();

//         // Decide which registered fingerprint to compare against
//         const registeredFingerprint = window.scanForAttendance ? window.pendingStudentFingerprint : window.pendingStudentFingerprint;

//         // Verify fingerprint match (with some tolerance for real-world variations)
//         const isMatch = verifyFingerprintMatch(scannedFingerprint, registeredFingerprint);

//         if (isMatch) {
//             // Show a visual success tick briefly
//             try { showSuccessTick(); } catch (e) { /* ignore if helper missing */ }

//             // Reveal the Confirm button in the modal so user can explicitly continue
//             try {
//                 const confirmBtn = document.getElementById('confirmVerifyBtn');
//                 if (confirmBtn) {
//                     // store target roll for the confirm handler
//                     window._lastVerifiedTargetRoll = window.scanTargetRoll || window.pendingStudentRoll;
//                     confirmBtn.style.display = 'inline-block';
//                     confirmBtn.disabled = false;
//                     confirmBtn.onclick = () => {
//                         // If this verification was for marking attendance
//                         const target = window._lastVerifiedTargetRoll;
//                         if (window.scanForAttendance) {
//                             closeFingerprintModal();
//                             markAttendance(target);
//                             window.scanForAttendance = false;
//                             window.scanTargetRoll = null;
//                         } else {
//                             closeFingerprintModal(false);
//                             // Complete login flow
//                             completeFingerprintLogin();
//                         }
//                     };
//                 }
//             } catch (e) { /* ignore if DOM missing */ }

//             if (window.scanForAttendance) {
//                 statusEl.innerHTML = "✅ Fingerprint Verified!<br><small>Press ✓ Confirm to mark attendance</small>";
//                 btnEl.style.background = "#4CAF50";
//                 btnEl.disabled = true;
//             } else {
//                 statusEl.innerHTML = "✅ Fingerprint Verified!<br><small>Press ✓ Confirm to continue</small>";
//                 btnEl.style.background = "#4CAF50";
//                 btnEl.disabled = true;
//             }
//         } else {
//             if (fingerprintVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
//                 statusEl.innerHTML = `❌ Fingerprint mismatch (${fingerprintVerificationAttempts}/${MAX_VERIFICATION_ATTEMPTS})<br><small style="color: red;">Max attempts reached. Please try again later.</small>`;
//                 btnEl.disabled = true;
//                 setTimeout(() => {
//                     closeFingerprintModal();
//                     window.scanForAttendance = false;
//                     window.scanTargetRoll = null;
//                 }, 3000);
//             } else {
//                 statusEl.innerHTML = `❌ Fingerprint mismatch (${fingerprintVerificationAttempts}/${MAX_VERIFICATION_ATTEMPTS})<br><small>Try again</small>`;
//                 btnEl.disabled = false;
//                 btnEl.style.opacity = "1";
//             }
//         }
//     }, 3000);
// }

// /**
//  * Generate unique fingerprint hash for simulation
//  * In real implementation, this would come from the fingerprint hardware
//  */
// function generateFingerprintHash() {
//     // Create a pseudo-random but consistent hash based on timestamp
//     const hash = Math.random().toString(36).substring(2, 15) +
//         Math.random().toString(36).substring(2, 15);
//     return hash;
// }

// /**
//  * Verify if scanned fingerprint matches registered fingerprint
//  * With tolerance for real-world variations (80% match threshold)
//  */
// function verifyFingerprintMatch(scannedFingerprint, registeredFingerprint) {
//     // In simulation, compare using string similarity
//     // In real system, compare using biometric algorithms

//     if (!registeredFingerprint || !scannedFingerprint) return false;

//     // For simulation: generate deterministic result based on student roll
//     // In real system: use proper fingerprint matching algorithm
//     const roll = window.pendingStudentRoll;

//     // Simulate matching with 85% success rate for same user
//     // This is purely for demo - real fingerprint matching is much more sophisticated
//     const matchProbability = 0.85;
//     const random = Math.random();

//     return random < matchProbability;
// }

// /**
//  * Complete the login after fingerprint verification
//  */
// function completeFingerprintLogin() {
//     // If we're already on the dashboard page (verification happening there),
//     // just close the modal (don't sign the user out) and keep them on the page.
//     if (window.location.pathname.includes('dashboard.html')) {
//         closeFingerprintModal(false);
//         showMessage('✓ Fingerprint verified. Login complete.', 'success');
//         return;
//     }

//     closeFingerprintModal();
//     window.location.href = "dashboard.html?role=student&roll=" + window.pendingStudentRoll;
// }

// /**
//  * Show fingerprint verification modal
//  */
// function showFingerprintModal() {
//     // Only show verification modal on dashboard or during scan-for-attendance
//     if (!(window.location.pathname.includes('dashboard.html') || window.scanForAttendance)) {
//         showMessage('Fingerprint verification is performed after login on the dashboard', 'error');
//         return;
//     }
//     const modal = document.getElementById("fingerprintModal");
//     if (modal) modal.style.display = "flex";
// }

// /**
//  * Close fingerprint verification modal
//  */
// function closeFingerprintModal() {
//     // default: signOut true to preserve previous behaviour where closing modal signed user out
//     const signOut = (typeof arguments[0] === 'boolean') ? arguments[0] : true;
//     const modal = document.getElementById("fingerprintModal");
//     if (modal) modal.style.display = "none";
//     const vs = document.getElementById("verificationStatus");
//     if (vs) vs.innerHTML = "";
//     const sv = document.getElementById("startVerifyBtn");
//     if (sv) { sv.disabled = false;
//         sv.style.opacity = "1";
//         sv.style.background = "#2196F3"; }
//     if (signOut) {
//         try { firebase.auth().signOut(); } catch (e) { /* ignore */ }
//     }
// }

// /**
//  * Begin a fingerprint scan specifically to mark attendance.
//  * This sets a short-lived flag and shows the verification modal.
//  */
// function scanFingerprintForAttendance(roll) {
//     if (!roll) {
//         showMessage('Roll not found', 'error');
//         return;
//     }
//     // Ensure only students can start this flow
//     if (!fingerprintAllowed()) {
//         showMessage('Fingerprint option is available for students only', 'error');
//         return;
//     }

//     // Set global flags so verification handler knows to write attendance
//     window.scanForAttendance = true;
//     window.scanTargetRoll = roll;
//     fingerprintVerificationAttempts = 0;

//     // Ensure we have the student's registered fingerprint; fetch from DB if needed
//     firebase.database().ref('students/' + roll).once('value')
//         .then(snap => {
//             if (!snap.exists()) {
//                 showMessage('Student record not found', 'error');
//                 window.scanForAttendance = false;
//                 window.scanTargetRoll = null;
//                 return;
//             }

//             const st = snap.val();
//             if (!st.fingerprint) {
//                 showMessage('Fingerprint not enrolled for this student', 'error');
//                 window.scanForAttendance = false;
//                 window.scanTargetRoll = null;
//                 return;
//             }

//             // Set pending fingerprint data used by verification
//             window.pendingStudentFingerprint = st.fingerprint;
//             showMessage('Place your finger on the scanner to mark attendance', 'info');
//             showFingerprintModal();
//         })
//         .catch(err => {
//             console.error('Error fetching student fingerprint:', err);
//             showMessage('Error preparing scan: ' + (err.message || err), 'error');
//             window.scanForAttendance = false;
//             window.scanTargetRoll = null;
//         });
// }

// // Load all students into the admin "All Students" list with remove option
// function loadAllStudentsForAdmin() {
//     const listBox = document.getElementById('allStudentsAdminList');
//     if (!listBox) return;
//     listBox.innerHTML = '<p style="color:#666;">Loading students...</p>';

//     firebase.database().ref('students').once('value')
//         .then(snapshot => {
//             if (!snapshot.exists()) {
//                 listBox.innerHTML = '<p style="color:#999; font-style:italic;">No students found</p>';
//                 return;
//             }

//             let html = '';
//             snapshot.forEach(child => {
//                 const st = child.val();
//                 const roll = child.key;
//                 html += `
//                     <div style="background:#f8f9fa;padding:10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
//                         <div>
//                             <strong>${st.name}</strong> <small style='color:#666;'>(${st.roll || roll})</small><br>
//                             <small style='color:#666;'>${st.email || '-'}</small>
//                         </div>
//                         <div>
//                             <button onclick="removeStudent('${roll}')" style="background:#ff4444;color:white;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">🗑 Remove</button>
//                         </div>
//                     </div>
//                 `;
//             });

//             listBox.innerHTML = html;
//         })
//         .catch(err => {
//             console.error('Error loading all students for admin:', err);
//             listBox.innerHTML = '<p style="color:#c00;">Error loading students</p>';
//         });
// }

// // Remove a student (admin). This deletes student DB record and attendance entries.
// function removeStudent(roll) {
//     if (!confirm('Are you sure you want to permanently remove this student? This will delete their record and attendance.')) return;

//     const updates = {};
//     updates['/students/' + roll] = null;
//     updates['/attendance/' + roll] = null;

//     firebase.database().ref().update(updates)
//         .then(() => {
//             showMessage('Student removed successfully', 'success');
//             // refresh local structures and UI
//             loadPendingStudents(); // reloads pending and will call populateAttendanceDropdown
//             loadAllStudentsForAdmin();
//         })
//         .catch(err => {
//             console.error('Error removing student:', err);
//             showMessage('Error removing student: ' + (err.message || err), 'error');
//         });
// }

// // Small visual tick animation for successful actions
// function showSuccessTick(duration = 900) {
//     try {
//         const id = 'successTickOverlay';
//         if (document.getElementById(id)) return; // already showing

//         const el = document.createElement('div');
//         el.id = id;
//         el.style.position = 'fixed';
//         el.style.left = '50%';
//         el.style.top = '30%';
//         el.style.transform = 'translateX(-50%) translateY(-50%)';
//         el.style.zIndex = 2000;
//         el.style.pointerEvents = 'none';
//         el.innerHTML = `
//             <div style="width:96px;height:96px;border-radius:48px;background:rgba(40,167,69,0.95);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(0,0,0,0.2);">
//                 <div style="font-size:48px;color:white;line-height:1;">✓</div>
//             </div>
//         `;

//         document.body.appendChild(el);

//         // simple fade/scale out
//         el.animate([
//             { transform: 'translateX(-50%) translateY(-50%) scale(0.8)', opacity: 0 },
//             { transform: 'translateX(-50%) translateY(-50%) scale(1)', opacity: 1 },
//             { transform: 'translateX(-50%) translateY(-50%) scale(1.2)', opacity: 0 }
//         ], { duration: duration, easing: 'cubic-bezier(.2,.8,.2,1)' });

//         setTimeout(() => {
//             if (el && el.parentNode) el.parentNode.removeChild(el);
//         }, duration + 50);
//     } catch (e) { /* ignore DOM errors */ }
// }// ----------------------------------------
// FINGERPRINT SYSTEM - GLOBAL VARIABLES
// ----------------------------------------

let currentFingerprintData = null;
let pendingLoginEmail = null;
let pendingLoginPassword = null;
let pendingLoginRole = null;
let fingerprintVerificationAttempts = 0;
const MAX_VERIFICATION_ATTEMPTS = 3;

// ----------------------------------------
// AUTO FINGERPRINT ID (1–120)
// ----------------------------------------
async function getAvailableFingerprintID() {
    const snap = await firebase.database().ref("students").once("value");
    const used = new Set();

    if (snap.exists()) {
        snap.forEach(s => {
            const v = s.val();
            if (v.fingerprintID) used.add(Number(v.fingerprintID));
        });
    }

    for (let i = 1; i <= 120; i++) {
        if (!used.has(i)) return i;
    }
    return null;
}

// ----------------------------------------
// SHOW LOGIN / REGISTER FORMS (Index Page)
// ----------------------------------------

// Ensure SheetJS (XLSX) is available. If not, dynamically load it from CDN.
function ensureXLSXLoaded(timeout = 8000) {
    return new Promise((resolve, reject) => {
        if (typeof XLSX !== 'undefined') return resolve(true);

        if (window._loadingXLSX) {
            const start = Date.now();
            const iv = setInterval(() => {
                if (typeof XLSX !== 'undefined') {
                    clearInterval(iv);
                    resolve(true);
                }
                if (Date.now() - start > timeout) {
                    clearInterval(iv);
                    reject(new Error('XLSX load timeout'));
                }
            }, 200);
            return;
        }

        window._loadingXLSX = true;
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.min.js';
        script.async = true;
        script.onload = () => {
            window._loadingXLSX = false;
            resolve(true);
        };
        script.onerror = () => {
            window._loadingXLSX = false;
            reject(new Error('Failed to load XLSX library'));
        };
        document.head.appendChild(script);

        setTimeout(() => {
            if (typeof XLSX !== 'undefined') return;
            window._loadingXLSX = false;
            reject(new Error('XLSX load timeout'));
        }, timeout);
    });
}

function showRegister() {
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("registerForm").style.display = "block";
}

function showLogin() {
    document.getElementById("registerForm").style.display = "none";
    document.getElementById("loginForm").style.display = "block";
}

function showMessage(msg, type = "error") {
    try {
        let box = document.getElementById("message");
        if (!box) {
            box = document.createElement('div');
            box.id = 'message';
            box.className = 'message ' + type;
            box.style.position = 'fixed';
            box.style.top = '12px';
            box.style.right = '12px';
            box.style.zIndex = 9999;
            box.style.padding = '10px 14px';
            box.style.borderRadius = '6px';
            box.style.boxShadow = '0 6px 18px rgba(0,0,0,0.12)';
            document.body.appendChild(box);
        }

        box.innerHTML = msg;
        box.className = 'message ' + type;

        if (!box._persist) {
            if (box._hideTimer) clearTimeout(box._hideTimer);
            box._hideTimer = setTimeout(() => {
                try { box.parentNode && box.parentNode.removeChild(box); } catch (e) {}
            }, 6000);
        }
    } catch (e) {
        try { console.warn('showMessage fallback:', msg, type); } catch (ee) {}
    }
}

// --------------------------------------------------
// STUDENT REGISTRATION (with Auto FingerID)
// --------------------------------------------------

function registerStudent() {
    const name = document.getElementById("regName").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;
    const roll = document.getElementById("regRoll").value;
    const dept = document.getElementById("regDepartment").value;
    const year = document.getElementById("regYear").value;

    if (!name || !email || !password || !roll || !dept || !year) {
        showMessage("कृपया सभी जानकारी भरें", "error");
        return;
    }

    showMessage("Registering... कृपया प्रतीक्षा करें", "info");

    firebase.auth().fetchSignInMethodsForEmail(email)
        .then((methods) => {
            if (methods && methods.length > 0) {
                showMessage("यह ईमेल पहले से मौजूद है", "error");
                return Promise.reject(new Error('auth/email-already-in-use'));
            }

            return firebase.auth().createUserWithEmailAndPassword(email, password);
        })

    .then(async() => {

        // ⭐ AUTO FINGERPRINT ID ASSIGNED HERE ⭐
        const fingerprintID = await getAvailableFingerprintID();
        if (!fingerprintID) {
            showMessage("❌ No Fingerprint ID Available (1–120 used)", "error");
            return Promise.reject("no-fp-id");
        }

        return firebase.database().ref("students/" + roll).set({
            name: name,
            email: email,
            roll: roll,
            department: dept,
            year: year,
            approved: false,
            fingerprintID: fingerprintID, // ⭐ IMPORTANT
            fingerprint: false,
            fingerprintEnrolledAt: null
        });
    })

    .then(() => {
        showMessage("✓ Registration Successful! Admin Approval Pending", "success");
        safeClearForm("registerForm");

        setTimeout(() => {
            showLogin();
        }, 2000);
    })

    .catch(err => {
        if (err === "no-fp-id") return;
        showMessage(err.message || "Registration failed", "error");
    });
} // --------------------------------------------------
// CSV fallback helpers
// --------------------------------------------------
function arrayToCSV(rows) {
    if (!rows || !rows.length) return '';
    const keys = Object.keys(rows[0]);
    const escape = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        if (s.includes('"') || s.includes(',') || s.includes('\n')) {
            return '"' + s.replace(/"/g, '""') + '"';
        }
        return s;
    };
    const header = keys.join(',');
    const lines = rows.map(r => keys.map(k => escape(r[k])).join(','));
    return header + '\n' + lines.join('\n');
}

function downloadBlob(filename, content, mime = 'text/csv;charset=utf-8;') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function exportStudentsCSV() {
    firebase.database().ref('students').once('value')
        .then(snapshot => {
            if (!snapshot.exists()) {
                alert('No students found in database!');
                return;
            }
            const students = [];
            snapshot.forEach(child => {
                const st = child.val();
                const roll = st.roll || child.key;
                students.push({
                    'Roll Number': roll,
                    'Name': st.name || '',
                    'Email': st.email || '',
                    'Department': st.department || '',
                    'Year': st.year || '',
                    'Approved': st.approved ? 'Yes' : 'No',
                    'Fingerprint Registered': st.fingerprint ? 'Yes' : 'No'
                });
            });
            const csv = arrayToCSV(students);
            const fileName = `Students_List_${new Date().toISOString().slice(0,10)}.csv`;
            downloadBlob(fileName, csv);
        })
        .catch(err => {
            alert('Error fetching students: ' + (err.message || err));
        });
}

// LOGIN SYSTEM (Student / Teacher / Admin)
// --------------------------------------------------

// Safe form clear
function safeClearForm(formId) {
    const el = document.getElementById(formId);
    if (!el) return;
    if (typeof el.reset === 'function') {
        try { el.reset(); return; } catch (e) {}
    }
    const inputs = el.querySelectorAll('input, textarea, select');
    inputs.forEach(i => {
        try {
            if (i.type === 'checkbox' || i.type === 'radio') i.checked = false;
            else i.value = '';
        } catch (e) {}
    });
}

function loginUser() {
    const role = document.getElementById("loginRole").value;
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage("कृपया Email और Password डालें", "error");
        return;
    }

    // Admin Login (Static)
    if (role === "admin" && email === "admin@college.com" && password === "admin123") {
        window.location.href = "dashboard.html?role=admin";
        return;
    }

    // Teacher Login (Static)
    if (role === "teacher" && email === "teacher@college.com" && password === "teacher123") {
        window.location.href = "dashboard.html?role=teacher";
        return;
    }

    // Student Login
    if (role === "student") {
        firebase.auth().signInWithEmailAndPassword(email, password)
            .then((userCred) => {
                const userEmail = userCred.user.email;

                firebase.database().ref("students")
                    .orderByChild("email")
                    .equalTo(userEmail)
                    .once("value", (snapshot) => {

                        if (snapshot.exists()) {
                            const st = Object.values(snapshot.val())[0];
                            const roll = Object.keys(snapshot.val())[0];

                            if (!st.approved) {
                                showMessage("Admin Approval Pending", "error");
                                firebase.auth().signOut();
                                return;
                            }

                            window.location.href = "dashboard.html?role=student&roll=" + roll;
                        } else {
                            showMessage("Student Not Found", "error");
                            firebase.auth().signOut();
                        }

                    });

            })
            .catch(err => showMessage(err.message, "error"));

        return;
    }

    showMessage("Invalid role", "error");
}

// --------------------------------------------------
// DASHBOARD ROLE HANDLING
// --------------------------------------------------

if (window.location.pathname.includes("dashboard.html")) {
    const url = new URLSearchParams(window.location.search);
    const role = url.get("role");

    document.getElementById("roleTitle").innerText =
        role === "admin" ? "Admin Dashboard" :
        role === "teacher" ? "Teacher Dashboard" :
        "Student Dashboard";

    if (role === "admin") loadPendingStudents();
    if (role === "teacher") loadApprovedStudents();
    if (role === "student") {
        createFingerprintModal();
        loadStudentInfo(url.get("roll"));
    }

    if (role !== 'student') {
        const scanBtn = document.getElementById('scanFingerprintBtn');
        if (scanBtn) scanBtn.remove();
    }
}

// --------------------------------------------------
// ADMIN → PENDING STUDENTS
// --------------------------------------------------

let allStudentsData = {};
let previousPendingCount = 0;

function loadPendingStudents() {
    document.getElementById("adminPanel").style.display = "block";

    firebase.database().ref("students")
        .on("value", (snapshot) => {
            allStudentsData = {};
            let total = 0,
                approved = 0,
                pending = 0;

            snapshot.forEach((child) => {
                const st = child.val();
                allStudentsData[child.key] = st;
                total++;
                if (st.approved) approved++;
                else pending++;
            });

            displayPendingForApproval();
        });
}

function displayPendingForApproval() {
    const box = document.getElementById("pendingStudents");
    box.innerHTML = "";
    let hasPending = false;

    Object.keys(allStudentsData).forEach((roll) => {
        const st = allStudentsData[roll];
        if (!st.approved) {
            hasPending = true;
            box.innerHTML += `
                <div style="background:#fff3cd;padding:12px;margin:8px 0;border-radius:8px;border-left:4px solid #ff9800;">
                    <p><b>${st.name}</b> (${st.roll})</p>
                    <p style="font-size:13px;">Dept: ${st.department} | Year: ${st.year}</p>
                    <button onclick="approveStudent('${roll}')" style="background:#28a745;color:white;padding:6px 12px;border:none;border-radius:6px;">✓ Approve</button>
                </div>
            `;
        }
    });

    if (!hasPending) {
        box.innerHTML = "<p style='color:#777;font-style:italic;'>No pending approvals</p>";
    }
}

function approveStudent(roll) {
    firebase.database().ref("students/" + roll).update({ approved: true });
    showMessage("✓ Student Approved", "success");
} // --------------------------------------------------
// TEACHER → VIEW APPROVED STUDENTS
// --------------------------------------------------

function loadApprovedStudents() {
    document.getElementById("teacherPanel").style.display = "block";

    const box = document.getElementById("approvedStudents");

    firebase.database().ref("students")
        .orderByChild("approved")
        .equalTo(true)
        .on("value", (snapshot) => {

            box.innerHTML = "";

            snapshot.forEach((child) => {
                const st = child.val();
                const rollKey = child.key;
                box.innerHTML += `
                    <div style="background:#f8f9fa;padding:10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;">
                        <div>
                            <strong>${st.name}</strong> <small>(${st.roll})</small><br>
                            <small style='color:#666;'>Dept: ${st.department}, Year: ${st.year}</small>
                        </div>
                        <div>
                            <button onclick="viewStudentForTeacher('${rollKey}')" style="background:#17a2b8;color:white;border:none;padding:6px 10px;border-radius:6px;">👁 View</button>
                        </div>
                    </div>
                `;
            });
        });
}

function viewStudentForTeacher(roll) {
    const details = document.getElementById("teacherStudentDetails");
    details.innerHTML = "<p>Loading...</p>";

    firebase.database().ref("students/" + roll).once("value")
        .then(snap => {
            const st = snap.val();
            details.innerHTML = `
                <h4>${st.name} <small>(${st.roll})</small></h4>
                <p><b>Email:</b> ${st.email}</p>
                <p><b>Department:</b> ${st.department}</p>
                <p><b>Year:</b> ${st.year}</p>
                <p><b>Fingerprint:</b> ${st.fingerprint ? "Registered" : "Not Registered"}</p>
                <hr>
                <h5>Recent Attendance</h5>
                <div id="teacherRecentAttendance">Loading...</div>
            `;

            firebase.database().ref("attendance/" + roll)
                .once("value")
                .then(attSnap => {
                    const box = document.getElementById("teacherRecentAttendance");

                    if (!attSnap.exists()) {
                        box.innerHTML = "<p>No records</p>";
                        return;
                    }

                    const rec = attSnap.val();
                    const dates = Object.keys(rec).sort().reverse().slice(0, 5);

                    let html = "";
                    dates.forEach(d => {
                        const s = rec[d];
                        html += `
                            <div style="padding:8px;border-radius:6px;margin-bottom:6px;background:${s === 'present' ? '#e8f5e9' : '#ffebee'};">
                                ${d} — <b style="color:${s==='present'?'#28a745':'#ff4444'}">${s}</b>
                            </div>
                        `;
                    });

                    box.innerHTML = html;
                });
        });
}

// --------------------------------------------------
// STUDENT DASHBOARD
// --------------------------------------------------

let currentStudentRoll = null;

function loadStudentInfo(roll) {
    currentStudentRoll = roll;

    document.getElementById("studentPanel").style.display = "block";

    firebase.database().ref("students/" + roll)
        .on("value", (snapshot) => {
            const st = snapshot.val();

            document.getElementById("studentInfo").innerHTML = `
                <b>${st.name}</b> (${st.roll})<br>
                Dept: ${st.department} | Year: ${st.year}
            `;

            document.getElementById("fpStatus").innerText =
                st.fingerprint ? "Registered" : "Not Registered";

            // SHOW ENROLL BUTTON
            const c = document.getElementById("enrollFingerprintContainer");
            c.innerHTML = "";

            if (!st.fingerprint) {
                c.innerHTML = `
                    <button id="enrollFingerprintBtn" 
                        style="background:#007bff;color:white;padding:8px 14px;border:none;border-radius:6px;">
                        👆 Enroll Fingerprint
                    </button>
                `;
                document.getElementById("enrollFingerprintBtn").onclick = () => enrollFingerprint(roll);
            }

            // Attendance button
            const markBtn = document.getElementById("markAttendanceBtn");
            markBtn.style.display = "inline-block";
            markBtn.onclick = () => markAttendance(roll);

            const today = new Date().toLocaleDateString("en-CA");

            firebase.database().ref("attendance/" + roll + "/" + today)
                .once("value")
                .then(snap => {
                    if (snap.exists()) {
                        markBtn.disabled = true;
                        markBtn.innerText = "✓ Attendance Marked";
                    } else {
                        markBtn.disabled = false;
                        markBtn.innerText = "✓ Mark Attendance";
                    }
                });

            // Fingerprint scan btn
            const scanBtn = document.getElementById("scanFingerprintBtn");
            scanBtn.onclick = () => scanFingerprintForAttendance(roll);
        });
}

// --------------------------------------------------
// FINGERPRINT ENROLL
// --------------------------------------------------

function enrollFingerprint(roll) {
    const btn = document.getElementById("enrollFingerprintBtn");
    btn.disabled = true;
    btn.innerText = "Scanning...";

    showMessage("Place finger on ESP32 sensor", "info");

    firebase.database().ref("temp/fingerprint_enroll/" + roll).remove();

    const ref = firebase.database().ref("temp/fingerprint_enroll/" + roll);

    const timeout = setTimeout(() => {
        showMessage("⛔ Timeout! Try again", "error");
        btn.disabled = false;
        btn.innerText = "👆 Enroll Fingerprint";
        ref.off();
    }, 30000);

    ref.on("value", (snap) => {
        if (!snap.exists()) return;
        const d = snap.val();

        if (d.status === "success") {
            clearTimeout(timeout);

            firebase.database().ref("students/" + roll).update({
                fingerprint: d.id,
                fingerprintEnrolledAt: d.enrolledAt
            });

            btn.innerText = "✓ Enrolled";
            showMessage("Fingerprint Successfully Enrolled!", "success");

            ref.off();
            firebase.database().ref("temp/fingerprint_enroll/" + roll).remove();
        }

        if (d.status === "error") {
            clearTimeout(timeout);
            showMessage("Error: " + d.message, "error");
            btn.disabled = false;
            btn.innerText = "👆 Enroll Fingerprint";
            ref.off();
        }
    });
}

// --------------------------------------------------
// MARK ATTENDANCE
// --------------------------------------------------

function markAttendance(roll) {
    const btn = document.getElementById("markAttendanceBtn");
    btn.disabled = true;
    btn.innerText = "Marking...";

    const today = new Date().toLocaleDateString("en-CA");

    firebase.database().ref("attendance/" + roll + "/" + today)
        .once("value")
        .then(snap => {
            if (snap.exists()) {
                showMessage("Already marked today", "info");
                btn.innerText = "✓ Attendance Marked";
                return;
            }

            return firebase.database().ref("attendance/" + roll + "/" + today).set("present");
        })
        .then(() => {
            showMessage("Attendance Recorded!", "success");
            btn.innerText = "✓ Attendance Marked";
        })
        .catch(err => {
            btn.disabled = false;
            btn.innerText = "✓ Mark Attendance";
            showMessage(err.message, "error");
        });
} // --------------------------------------------------
// LOGOUT
// --------------------------------------------------

function logout() {
    firebase.auth().signOut();
    window.location.href = "index.html";
}

// --------------------------------------------------
// ADMIN → EXPORT TO EXCEL (FULL REPORT)
// --------------------------------------------------

function exportToExcel() {
    // Check if XLSX available; use CSV fallback if not
    if (typeof XLSX === 'undefined') {
        alert("XLSX library not available. Downloading as CSV instead...");
        exportToCSVAll();
        return;
    }

    alert("Preparing Excel file... Please wait!");

    // Fetch all students directly from Firebase to ensure export contains full data
    firebase.database().ref("students").once("value")
        .then((snapshot) => {
            if (!snapshot.exists()) {
                alert("No students found in database!");
                return;
            }
            const studentsData = [];
            const studentsMap = {};
            const rolls = [];

            snapshot.forEach((child) => {
                const st = child.val();
                // ensure roll key
                const rollKey = st.roll || child.key;
                rolls.push(rollKey);

                // populate array for Students sheet
                studentsData.push({
                    "Roll Number": rollKey,
                    "Name": st.name || "",
                    "Email": st.email || "",
                    "Department": st.department || "",
                    "Year": st.year || "",
                    "Approved": st.approved ? "Yes" : "No",
                    "Fingerprint Registered": st.fingerprint ? "Yes" : "No"
                });

                // populate map for quick lookup when creating attendance/summary sheets
                studentsMap[rollKey] = st;
            });

            const allAttendanceData = {};
            let completed = 0;
            const total = rolls.length;

            // Fetch attendance for each roll
            if (total === 0) {
                // No students, just create workbook with empty data
                createExcelFile(studentsData, allAttendanceData, studentsMap);
            } else {
                rolls.forEach((r) => {
                    firebase.database().ref("attendance/" + r).once("value")
                        .then((attSnap) => {
                            if (attSnap.exists()) allAttendanceData[r] = attSnap.val();
                        })
                        .catch(() => { /* ignore individual errors */ })
                        .finally(() => {
                            completed++;
                            if (completed === total) {
                                createExcelFile(studentsData, allAttendanceData, studentsMap);
                            }
                        });
                });
            }
        })
        .catch((err) => {
            console.error("Error fetching students:", err);
            alert("Error fetching students: " + err.message);
        });
}

function createExcelFile(studentsData, allAttendanceData, studentsMap) {
    try {
        // Create workbook
        const workbook = XLSX.utils.book_new();

        // Define header style (Blue background, white text, bold)
        const headerStyle = {
            fill: { fgColor: { rgb: "FF007BFF" } },
            font: { bold: true, color: { rgb: "FFFFFFFF" }, size: 12 },
            alignment: { horizontal: "center", vertical: "center", wrapText: true },
            border: {
                top: { style: "thin", color: { rgb: "FF000000" } },
                bottom: { style: "thin", color: { rgb: "FF000000" } },
                left: { style: "thin", color: { rgb: "FF000000" } },
                right: { style: "thin", color: { rgb: "FF000000" } }
            }
        };

        // Define cell style (Light gray border)
        const cellStyle = {
            alignment: { horizontal: "left", vertical: "center", wrapText: true },
            border: {
                top: { style: "thin", color: { rgb: "FFE0E0E0" } },
                bottom: { style: "thin", color: { rgb: "FFE0E0E0" } },
                left: { style: "thin", color: { rgb: "FFE0E0E0" } },
                right: { style: "thin", color: { rgb: "FFE0E0E0" } }
            }
        };

        // Sheet 1: Students List
        const studentsSheet = XLSX.utils.json_to_sheet(studentsData);
        studentsSheet['!cols'] = [
            { wch: 15 }, { wch: 20 }, { wch: 25 },
            { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 20 }
        ];

        // Apply header style to first row
        for (let i = 0; i < 7; i++) {
            const cellRef = XLSX.utils.encode_col(i) + "1";
            if (!studentsSheet[cellRef]) studentsSheet[cellRef] = {};
            studentsSheet[cellRef].s = headerStyle;
        }

        // Apply cell styles to data rows
        for (let row = 2; row <= studentsData.length + 1; row++) {
            for (let col = 0; col < 7; col++) {
                const cellRef = XLSX.utils.encode_col(col) + row;
                if (!studentsSheet[cellRef]) studentsSheet[cellRef] = {};
                studentsSheet[cellRef].s = cellStyle;
            }
        }

        XLSX.utils.book_append_sheet(workbook, studentsSheet, "Students");

        // Sheet 2: Attendance Records
        let attendanceData = [];
        Object.keys(allAttendanceData).forEach((roll) => {
            const records = allAttendanceData[roll];
            const student = (studentsMap && studentsMap[roll]) ? studentsMap[roll] : { name: '-', department: '-', year: '' };

            Object.keys(records).forEach((date) => {
                attendanceData.push({
                    "Roll Number": roll,
                    "Student Name": student.name || '-',
                    "Date": date,
                    "Status": records[date],
                    "Department": student.department || '-',
                    "Year": student.year || ''
                });
            });
        });

        if (attendanceData.length > 0) {
            const attendanceSheet = XLSX.utils.json_to_sheet(attendanceData);
            attendanceSheet['!cols'] = [
                { wch: 15 }, { wch: 20 }, { wch: 12 },
                { wch: 12 }, { wch: 18 }, { wch: 8 }
            ];

            // Apply header style
            for (let i = 0; i < 6; i++) {
                const cellRef = XLSX.utils.encode_col(i) + "1";
                if (!attendanceSheet[cellRef]) attendanceSheet[cellRef] = {};
                attendanceSheet[cellRef].s = headerStyle;
            }

            // Apply cell styles with color coding for status
            for (let row = 2; row <= attendanceData.length + 1; row++) {
                for (let col = 0; col < 6; col++) {
                    const cellRef = XLSX.utils.encode_col(col) + row;
                    if (!attendanceSheet[cellRef]) attendanceSheet[cellRef] = {};

                    // Color code the status column
                    if (col === 3) {
                        const status = attendanceData[row - 2].Status;
                        if (status === "present") {
                            attendanceSheet[cellRef].s = {
                                ...cellStyle,
                                fill: { fgColor: { rgb: "FFE8F5E9" } }
                            };
                        } else if (status === "absent") {
                            attendanceSheet[cellRef].s = {
                                ...cellStyle,
                                fill: { fgColor: { rgb: "FFFFE0E0" } }
                            };
                        } else {
                            attendanceSheet[cellRef].s = cellStyle;
                        }
                    } else {
                        attendanceSheet[cellRef].s = cellStyle;
                    }
                }
            }

            XLSX.utils.book_append_sheet(workbook, attendanceSheet, "Attendance");
        }

        // Sheet 3: Attendance Summary
        let summaryData = [];
        Object.keys(studentsMap || {}).forEach((roll) => {
            const student = studentsMap[roll];
            const records = allAttendanceData[roll] || {};

            let totalClasses = 0;
            let presentCount = 0;

            Object.keys(records).forEach((date) => {
                totalClasses++;
                if (records[date] === "present") {
                    presentCount++;
                }
            });

            const attendance_percentage = totalClasses > 0 ? ((presentCount / totalClasses) * 100).toFixed(2) : "N/A";

            summaryData.push({
                "Roll Number": roll,
                "Name": student.name,
                "Department": student.department,
                "Year": student.year,
                "Total Classes": totalClasses,
                "Present": presentCount,
                "Absent": totalClasses - presentCount,
                "Attendance %": attendance_percentage
            });
        });

        if (summaryData.length > 0) {
            const summarySheet = XLSX.utils.json_to_sheet(summaryData);
            summarySheet['!cols'] = [
                { wch: 15 }, { wch: 20 }, { wch: 18 },
                { wch: 8 }, { wch: 14 }, { wch: 10 }, { wch: 10 }, { wch: 14 }
            ];

            // Apply header style
            for (let i = 0; i < 8; i++) {
                const cellRef = XLSX.utils.encode_col(i) + "1";
                if (!summarySheet[cellRef]) summarySheet[cellRef] = {};
                summarySheet[cellRef].s = headerStyle;
            }

            // Apply cell styles with color coding for attendance %
            for (let row = 2; row <= summaryData.length + 1; row++) {
                for (let col = 0; col < 8; col++) {
                    const cellRef = XLSX.utils.encode_col(col) + row;
                    if (!summarySheet[cellRef]) summarySheet[cellRef] = {};

                    // Color code the attendance percentage column
                    if (col === 7) {
                        const percentage = parseFloat(summaryData[row - 2]["Attendance %"]);
                        if (percentage >= 75) {
                            summarySheet[cellRef].s = {
                                ...cellStyle,
                                fill: { fgColor: { rgb: "FFE8F5E9" } },
                                font: { bold: true, color: { rgb: "FF2E7D32" } }
                            };
                        } else if (percentage >= 50) {
                            summarySheet[cellRef].s = {
                                ...cellStyle,
                                fill: { fgColor: { rgb: "FFFFF3E0" } },
                                font: { bold: true, color: { rgb: "FFF57C00" } }
                            };
                        } else {
                            summarySheet[cellRef].s = {
                                ...cellStyle,
                                fill: { fgColor: { rgb: "FFFFE0E0" } },
                                font: { bold: true, color: { rgb: "FFC62828" } }
                            };
                        }
                    } else {
                        summarySheet[cellRef].s = cellStyle;
                    }
                }
            }

            XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
        }

        // Download the file
        const fileName = `Attendance_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
        XLSX.writeFile(workbook, fileName);

        alert(`✓ Excel file downloaded successfully!\nFile: ${fileName}`);

    } catch (error) {
        console.error("Error creating Excel file:", error);
        alert("Error creating Excel file: " + error.message);
    }
}

// --------------------------------------------------
// APPROVE ALL PENDING STUDENTS
// --------------------------------------------------

function approveAll() {
    if (!confirm('Are you sure you want to approve all pending students?')) return;

    const updates = {};
    let any = false;
    Object.keys(allStudentsData).forEach((roll) => {
        const st = allStudentsData[roll];
        if (!st.approved) {
            updates['/students/' + roll + '/approved'] = true;
            any = true;
        }
    });

    if (!any) {
        showMessage('No pending students to approve', 'info');
        return;
    }

    firebase.database().ref().update(updates)
        .then(() => {
            showMessage('All pending students approved', 'success');
            // refresh list
            loadPendingStudents();
        })
        .catch(err => showMessage(err.message || 'Error approving students', 'error'));
}

// --------------------------------------------------
// EXPORT → STUDENTS LIST ONLY
// --------------------------------------------------

function exportStudentsList() {
    // Check if XLSX available; use CSV fallback if not
    if (typeof XLSX === 'undefined') {
        alert("XLSX library not available. Downloading as CSV instead...");
        exportStudentsCSV();
        return;
    }

    alert('Preparing students list...');

    firebase.database().ref('students').once('value')
        .then((snapshot) => {
            if (!snapshot.exists()) {
                alert('No students found in database!');
                return;
            }

            const studentsData = [];
            snapshot.forEach((child) => {
                const st = child.val();
                const rollKey = st.roll || child.key;
                studentsData.push({
                    'Roll Number': rollKey,
                    'Name': st.name || '',
                    'Email': st.email || '',
                    'Department': st.department || '',
                    'Year': st.year || '',
                    'Approved': st.approved ? 'Yes' : 'No',
                    'Fingerprint Registered': st.fingerprint ? 'Yes' : 'No'
                });
            });

            try {
                const workbook = XLSX.utils.book_new();
                const sheet = XLSX.utils.json_to_sheet(studentsData);
                sheet['!cols'] = [
                    { wch: 15 }, { wch: 25 }, { wch: 28 },
                    { wch: 18 }, { wch: 8 }, { wch: 12 }, { wch: 18 }
                ];
                XLSX.utils.book_append_sheet(workbook, sheet, 'Students');
                const fileName = `Students_List_${new Date().toISOString().slice(0,10)}.xlsx`;
                XLSX.writeFile(workbook, fileName);
                alert('Students list downloaded: ' + fileName);
            } catch (err) {
                console.error('Error creating students Excel:', err);
                alert('Error creating students Excel: ' + (err.message || err));
            }
        })
        .catch((err) => {
            console.error('Error fetching students:', err);
            alert('Error fetching students: ' + err.message);
        });
}

// --------------------------------------------------
// FINGERPRINT SYSTEM - REGISTRATION & VERIFICATION
// (ADVANCED – OPTIONAL, IF YOU USE WEB-SIDE SCAN)
// --------------------------------------------------

// Helper: return true when fingerprint actions are allowed (student contexts)
function fingerprintAllowed() {
    try {
        // If login flow set student role
        if (typeof pendingLoginRole !== 'undefined' && pendingLoginRole === 'student') return true;

        // If a pending student roll is set (dashboard student view)
        if (window.pendingStudentRoll) return true;

        // If scan-for-attendance flow is active
        if (window.scanForAttendance) return true;

        // If on dashboard and role=student in query param
        if (window.location.pathname.includes('dashboard.html')) {
            const url = new URLSearchParams(window.location.search);
            if (url.get('role') === 'student') return true;
        }
        // Allow fingerprint capture when registration form is visible on index.html
        try {
            const regForm = document.getElementById('registerForm');
            if (regForm && regForm.style && regForm.style.display !== 'none') return true;
        } catch (e) { /* ignore */ }
    } catch (e) {
        // fallback deny
    }
    return false;
}

/**
 * Start fingerprint capture during registration
 * (Old simulation – can be ignored if ESP32 is doing everything)
 */
function startFingerprintCapture() {
    if (!fingerprintAllowed()) {
        showMessage('Fingerprint option is available for students only', 'error');
        return;
    }

    const statusEl = document.getElementById("fingerprintStatus");
    const btnEl = document.getElementById("startFingerprintBtn");

    statusEl.innerHTML = "🔄 Waiting for ESP32 Fingerprint Scanner...<br><small>Go to Serial Menu on ESP32 → Press 1 to Enroll</small>";
    btnEl.disabled = true;
    btnEl.style.opacity = "0.5";

    const roll = document.getElementById("regRoll").value;
    if (!roll) {
        statusEl.innerHTML = "⚠️ Please enter Roll Number first";
        btnEl.disabled = false;
        btnEl.style.opacity = "1";
        return;
    }

    window.currentEnrollRoll = roll;

    const fingerprintRef = firebase.database().ref("temp/fingerprint_enroll/" + roll);

    const timeout = setTimeout(() => {
        statusEl.innerHTML = "❌ Timeout! ESP32 enrollment took too long.<br><small>Try again</small>";
        btnEl.disabled = false;
        btnEl.style.opacity = "1";
        fingerprintRef.off('value');
    }, 60000);

    fingerprintRef.on('value', (snapshot) => {
        if (snapshot.exists()) {
            const data = snapshot.val();

            if (data.status === 'success' && data.id) {
                clearTimeout(timeout);

                currentFingerprintData = {
                    fingerprintId: data.id,
                    roll: roll,
                    enrolledAt: data.enrolledAt,
                    sensor: 'R307',
                    confidence: data.confidence || 100
                };

                statusEl.innerHTML = `✅ Fingerprint Enrolled!<br><small>ID: ${data.id} | Score: ${data.confidence}%</small>`;
                btnEl.style.background = "#4CAF50";
                btnEl.innerHTML = "✓ Fingerprint Saved";
                btnEl.disabled = true;

                fingerprintRef.off('value');
                firebase.database().ref("temp/fingerprint_enroll/" + roll).remove();
            } else if (data.status === 'error') {
                clearTimeout(timeout);
                statusEl.innerHTML = `❌ Enrollment Failed: ${data.message}<br><small>Try again on ESP32</small>`;
                btnEl.disabled = false;
                btnEl.style.opacity = "1";
                fingerprintRef.off('value');
            }
        }
    });
}

// New: Start fingerprint verification but support a scan-for-attendance flow.
function startFingerprintVerification() {
    // Only allow verification on the dashboard page or when scan-for-attendance flow is active.
    if (!(window.location.pathname.includes('dashboard.html') || window.scanForAttendance)) {
        showMessage('Fingerprint verification is performed after login on the dashboard', 'error');
        return;
    }

    const statusEl = document.getElementById("verificationStatus");
    const btnEl = document.getElementById("startVerifyBtn");

    fingerprintVerificationAttempts++;

    statusEl.innerHTML = "Scanning... कृपया प्रतीक्षा करें 👆";
    btnEl.disabled = true;
    btnEl.style.opacity = "0.5";

    // Simulate fingerprint scanning (3 seconds)
    setTimeout(() => {
        const scannedFingerprint = generateFingerprintHash();

        // Decide which registered fingerprint to compare against
        const registeredFingerprint = window.scanForAttendance ? window.pendingStudentFingerprint : window.pendingStudentFingerprint;

        // Verify fingerprint match (with some tolerance for real-world variations)
        const isMatch = verifyFingerprintMatch(scannedFingerprint, registeredFingerprint);

        if (isMatch) {
            try { showSuccessTick(); } catch (e) {}

            try {
                const confirmBtn = document.getElementById('confirmVerifyBtn');
                if (confirmBtn) {
                    window._lastVerifiedTargetRoll = window.scanTargetRoll || window.pendingStudentRoll;
                    confirmBtn.style.display = 'inline-block';
                    confirmBtn.disabled = false;
                    confirmBtn.onclick = () => {
                        const target = window._lastVerifiedTargetRoll;
                        if (window.scanForAttendance) {
                            closeFingerprintModal();
                            markAttendance(target);
                            window.scanForAttendance = false;
                            window.scanTargetRoll = null;
                        } else {
                            closeFingerprintModal(false);
                            completeFingerprintLogin();
                        }
                    };
                }
            } catch (e) {}

            if (window.scanForAttendance) {
                statusEl.innerHTML = "✅ Fingerprint Verified!<br><small>Press ✓ Confirm to mark attendance</small>";
                btnEl.style.background = "#4CAF50";
                btnEl.disabled = true;
            } else {
                statusEl.innerHTML = "✅ Fingerprint Verified!<br><small>Press ✓ Confirm to continue</small>";
                btnEl.style.background = "#4CAF50";
                btnEl.disabled = true;
            }
        } else {
            if (fingerprintVerificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
                statusEl.innerHTML = `❌ Fingerprint mismatch (${fingerprintVerificationAttempts}/${MAX_VERIFICATION_ATTEMPTS})<br><small style="color: red;">Max attempts reached. Please try again later.</small>`;
                btnEl.disabled = true;
                setTimeout(() => {
                    closeFingerprintModal();
                    window.scanForAttendance = false;
                    window.scanTargetRoll = null;
                }, 3000);
            } else {
                statusEl.innerHTML = `❌ Fingerprint mismatch (${fingerprintVerificationAttempts}/${MAX_VERIFICATION_ATTEMPTS})<br><small>Try again</small>`;
                btnEl.disabled = false;
                btnEl.style.opacity = "1";
            }
        }
    }, 3000);
}

// Simulation helper for fingerprint hash
function generateFingerprintHash() {
    const hash = Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15);
    return hash;
}

function verifyFingerprintMatch(scannedFingerprint, registeredFingerprint) {
    if (!registeredFingerprint || !scannedFingerprint) return false;

    const matchProbability = 0.85;
    const random = Math.random();

    return random < matchProbability;
}

function completeFingerprintLogin() {
    if (window.location.pathname.includes('dashboard.html')) {
        closeFingerprintModal(false);
        showMessage('✓ Fingerprint verified. Login complete.', 'success');
        return;
    }

    closeFingerprintModal();
    window.location.href = "dashboard.html?role=student&roll=" + window.pendingStudentRoll;
}

function showFingerprintModal() {
    if (!(window.location.pathname.includes('dashboard.html') || window.scanForAttendance)) {
        showMessage('Fingerprint verification is performed after login on the dashboard', 'error');
        return;
    }
    const modal = document.getElementById("fingerprintModal");
    if (modal) modal.style.display = "flex";
}

function closeFingerprintModal() {
    const signOut = (typeof arguments[0] === 'boolean') ? arguments[0] : true;
    const modal = document.getElementById("fingerprintModal");
    if (modal) modal.style.display = "none";
    const vs = document.getElementById("verificationStatus");
    if (vs) vs.innerHTML = "";
    const sv = document.getElementById("startVerifyBtn");
    if (sv) {
        sv.disabled = false;
        sv.style.opacity = "1";
        sv.style.background = "#2196F3";
    }
    if (signOut) {
        try { firebase.auth().signOut(); } catch (e) {}
    }
}

// --------------------------------------------------
// SCAN FINGERPRINT FOR ATTENDANCE (Dashboard Button)
// --------------------------------------------------

function scanFingerprintForAttendance(roll) {
    if (!roll) {
        showMessage('Roll not found', 'error');
        return;
    }

    if (!fingerprintAllowed()) {
        showMessage('Fingerprint option is available for students only', 'error');
        return;
    }

    window.scanForAttendance = true;
    window.scanTargetRoll = roll;
    fingerprintVerificationAttempts = 0;

    firebase.database().ref('students/' + roll).once('value')
        .then(snap => {
            if (!snap.exists()) {
                showMessage('Student record not found', 'error');
                window.scanForAttendance = false;
                window.scanTargetRoll = null;
                return;
            }

            const st = snap.val();
            if (!st.fingerprint) {
                showMessage('Fingerprint not enrolled for this student', 'error');
                window.scanForAttendance = false;
                window.scanTargetRoll = null;
                return;
            }

            window.pendingStudentFingerprint = st.fingerprint;
            showMessage('Place your finger on the scanner to mark attendance', 'info');
            showFingerprintModal();
        })
        .catch(err => {
            console.error('Error fetching student fingerprint:', err);
            showMessage('Error preparing scan: ' + (err.message || err), 'error');
            window.scanForAttendance = false;
            window.scanTargetRoll = null;
        });
}

// --------------------------------------------------
// ADMIN → LOAD ALL STUDENTS (REMOVE OPTION)
// --------------------------------------------------

function loadAllStudentsForAdmin() {
    const listBox = document.getElementById('allStudentsAdminList');
    if (!listBox) return;
    listBox.innerHTML = '<p style="color:#666;">Loading students...</p>';

    firebase.database().ref('students').once('value')
        .then(snapshot => {
            if (!snapshot.exists()) {
                listBox.innerHTML = '<p style="color:#999; font-style:italic;">No students found</p>';
                return;
            }

            let html = '';
            snapshot.forEach(child => {
                const st = child.val();
                const roll = child.key;
                html += `
                    <div style="background:#f8f9fa;padding:10px;border-radius:8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <strong>${st.name}</strong> <small style='color:#666;'>(${st.roll || roll})</small><br>
                            <small style='color:#666;'>${st.email || '-'}</small>
                        </div>
                        <div>
                            <button onclick="removeStudent('${roll}')" style="background:#ff4444;color:white;border:none;padding:6px 10px;border-radius:6px;cursor:pointer;">🗑 Remove</button>
                        </div>
                    </div>
                `;
            });

            listBox.innerHTML = html;
        })
        .catch(err => {
            console.error('Error loading all students for admin:', err);
            listBox.innerHTML = '<p style="color:#c00;">Error loading students</p>';
        });
}

function removeStudent(roll) {
    if (!confirm('Are you sure you want to permanently remove this student? This will delete their record and attendance.')) return;

    const updates = {};
    updates['/students/' + roll] = null;
    updates['/attendance/' + roll] = null;

    firebase.database().ref().update(updates)
        .then(() => {
            showMessage('Student removed successfully', 'success');
            loadPendingStudents();
            loadAllStudentsForAdmin();
        })
        .catch(err => {
            console.error('Error removing student:', err);
            showMessage('Error removing student: ' + (err.message || err), 'error');
        });
}

// --------------------------------------------------
// Small Success Tick Animation
// --------------------------------------------------

function showSuccessTick(duration = 900) {
    try {
        const id = 'successTickOverlay';
        if (document.getElementById(id)) return;

        const el = document.createElement('div');
        el.id = id;
        el.style.position = 'fixed';
        el.style.left = '50%';
        el.style.top = '30%';
        el.style.transform = 'translateX(-50%) translateY(-50%)';
        el.style.zIndex = 2000;
        el.style.pointerEvents = 'none';
        el.innerHTML = `
            <div style="width:96px;height:96px;border-radius:48px;background:rgba(40,167,69,0.95);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(0,0,0,0.2);">
                <div style="font-size:48px;color:white;line-height:1;">✓</div>
            </div>
        `;

        document.body.appendChild(el);

        el.animate([
            { transform: 'translateX(-50%) translateY(-50%) scale(0.8)', opacity: 0 },
            { transform: 'translateX(-50%) translateY(-50%) scale(1)', opacity: 1 },
            { transform: 'translateX(-50%) translateY(-50%) scale(1.2)', opacity: 0 }
        ], { duration: duration, easing: 'cubic-bezier(.2,.8,.2,1)' });

        setTimeout(() => {
            if (el && el.parentNode) el.parentNode.removeChild(el);
        }, duration + 50);
    } catch (e) {}
}