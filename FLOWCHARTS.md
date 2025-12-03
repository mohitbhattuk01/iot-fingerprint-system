# Fingerprint System - Visual Flowcharts

## User Registration Flow

```
                          ┌─────────────────────┐
                          │   Open index.html   │
                          └──────────┬──────────┘
                                     │
                          ┌──────────▼──────────┐
                          │ Click "Register"    │
                          └──────────┬──────────┘
                                     │
                   ┌─────────────────▼──────────────────┐
                   │  Fill Registration Form:           │
                   │  • Name                            │
                   │  • Email                           │
                   │  • Password                        │
                   │  • Roll Number                     │
                   │  • Department                      │
                   │  • Year                            │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │  👆 Fingerprint Capture Section     │
                   │  ┌────────────────────────────────┐ │
                   │  │ "📱 Scan Fingerprint" Button   │ │
                   │  │ Place finger on scanner...     │ │
                   │  └────────────────────────────────┘ │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │  Click Fingerprint Button           │
                   │  ⏳ Show: "Scanning..."             │
                   │     ⏰ Wait 3 seconds               │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │  Fingerprint Captured               │
                   │  ✅ "Fingerprint Captured           │
                   │      Successfully!"                 │
                   │  Button: "✓ Fingerprint Saved"      │
                   │  currentFingerprintData ← Hash      │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │  Click "Register" Button            │
                   │  ✓ Form complete                    │
                   │  ✓ Fingerprint captured             │
                   └──────────┬──────────────────────────┘
                              │
              ┌───────────────▼───────────────┐
              │ Validate All Fields           │
              └───────┬─────────────┬─────────┘
                      │             │
                  Missing?      Complete?
                      │             │
              ┌───────▼──────┐ ┌────▼──────────┐
              │ ❌ Error:    │ │ Create Firebase│
              │ Fill all     │ │ Account        │
              │ fields       │ └────┬───────────┘
              └──────────────┘      │
                                    │
                        ┌───────────▼───────────────┐
                        │ Save to Firebase:         │
                        │ students/<roll> {         │
                        │   name, email, roll,      │
                        │   dept, year,             │
                        │   approved: false,        │
                        │   fingerprint: HASH,  ◄──┼─── NEW FIELD
                        │   fingerprintEnrollAt     │
                        │ }                         │
                        └───────────┬───────────────┘
                                    │
                        ┌───────────▼───────────────┐
                        │ ✓ Registration Complete!  │
                        │ ✓ Fingerprint Saved       │
                        │ ⏳ Admin Approval Pending │
                        └───────────┬───────────────┘
                                    │
                        ┌───────────▼───────────────┐
                        │ Redirect to Login Page    │
                        └───────────────────────────┘
```

## Student Login Flow with Fingerprint

```
                          ┌─────────────────────┐
                          │   Open index.html   │
                          └──────────┬──────────┘
                                     │
                   ┌─────────────────▼──────────────────┐
                   │ Login Form                         │
                   │ • Role: [Student ▼]                │
                   │ • Email: [________]                │
                   │ • Password: [________]             │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │ Click "Login" Button                │
                   └──────────┬──────────────────────────┘
                              │
                   ┌──────────▼──────────────────────────┐
                   │ Verify Email & Password             │
                   │ with Firebase Auth                  │
                   └───────┬──────────────┬──────────────┘
                           │              │
                      Success?         Fail?
                           │              │
                   ┌───────▼──────┐ ┌──────▼──────────┐
                   │ Continue...  │ │ ❌ Error:      │
                   └───────┬──────┘ │ Invalid Email  │
                           │        │ or Password    │
                           │        └────────────────┘
                           │
              ┌────────────▼─────────────────┐
              │ Check Student in Database    │
              │ students/<roll>              │
              └──────┬──────────────┬────────┘
                     │              │
                 Exists?        Missing?
                     │              │
              ┌──────▼────┐ ┌───────▼──────┐
              │ Continue..│ │ ❌ Not Found  │
              └──────┬────┘ │ Student Error│
                     │      └──────────────┘
                     │
         ┌──────────▼──────────────────┐
         │ Check: approved = true?      │
         └──────┬──────────────┬────────┘
                │              │
            Approved?       Pending?
                │              │
         ┌──────▼─────┐  ┌──────▼──────────┐
         │ Continue...│  │ ❌ Error:       │
         └──────┬─────┘  │ Admin Approval  │
                │        │ Pending         │
                │        └─────────────────┘
                │
         ┌──────▼──────────────────────┐
         │ Check: fingerprint = true?   │
         │ (Enrolled?)                  │
         └──────┬──────────────┬────────┘
                │              │
           Enrolled?        Not Enrolled?
                │              │
         ┌──────▼─────┐  ┌──────▼──────────┐
         │ Continue...│  │ ❌ Error:       │
         │            │  │ No Fingerprint  │
         └──────┬─────┘  │ Contact Admin   │
                │        └─────────────────┘
                │
  ┌─────────────▼─────────────────────────┐
  │ 🔐 FINGERPRINT VERIFICATION MODAL     │
  │ ┌─────────────────────────────────┐   │
  │ │ "🔐 Verify Fingerprint"         │   │
  │ │ "Place your registered finger   │   │
  │ │  on the scanner"                │   │
  │ │ ┌────────────────────────────┐  │   │
  │ │ │📱 Scan Fingerprint         │  │   │
  │ │ └────────────────────────────┘  │   │
  │ │  Attempt: [1/3]                 │   │
  │ │ [Cancel Button]                 │   │
  │ └─────────────────────────────────┘   │
  └─────────────────────────────────────┘
                │
         ┌──────▼──────────────────────┐
         │ Click "📱 Scan Fingerprint"  │
         │ ⏳ "Scanning..."             │
         │ ⏰ Wait 3 seconds            │
         └──────┬──────────────────────┘
                │
       ┌────────▼────────────────────┐
       │ generateFingerprintHash()    │
       │ (Pseudo-random for demo)     │
       └────────┬────────────────────┘
                │
       ┌────────▼───────────────────────────┐
       │ verifyFingerprintMatch()            │
       │ Compare:                            │
       │ • Scanned fingerprint               │
       │ • Stored fingerprint from DB        │
       │ Match threshold: 85% in demo        │
       └────────┬─────────────┬──────────────┘
                │             │
            MATCH?       NO MATCH?
                │             │
         ┌──────▼─────┐  ┌────▼─────────┐
         │ ✅ SUCCESS │  │ ❌ FAILURE    │
         │            │  │              │
         │ Show:      │  │ Show:        │
         │ "✅ FP     │  │ "❌ FP mismatch
         │ Verified!" │  │  (1/3)"      │
         │            │  │              │
         │ Button:    │  │ Check:       │
         │ DISABLED   │  │ Attempts < 3?
         └──────┬─────┘  └─────┬────────┘
                │              │
                │              ├─ YES → "Try Again"
                │              │
                │              └─ NO → "Max attempts"
                │                      Modal closes
                │
       ┌────────▼───────────────────────────┐
       │ ⏰ Wait 1 second                     │
       │ completeFingerprintLogin()          │
       └────────┬───────────────────────────┘
                │
       ┌────────▼────────────────────────┐
       │ 🎯 REDIRECT TO DASHBOARD         │
       │ dashboard.html?role=student&     │
       │  roll=<roll_number>              │
       └────────────────────────────────┘
```

## Admin Approval Workflow

```
┌─────────────────────────────────────┐
│ Admin Dashboard                     │
│ ┌─────────────────────────────────┐ │
│ │ Pending Students Count: 3        │ │
│ │ ┌───────────────────────────────┤ │
│ │ │ Student 1: Roll 1234           │ │
│ │ │ Email: test1@college.com       │ │
│ │ │ Fingerprint: ✓ Enrolled        │ │
│ │ │ [Approve] [Reject]             │ │
│ │ ├───────────────────────────────┤ │
│ │ │ Student 2: Roll 5678           │ │
│ │ │ Email: test2@college.com       │ │
│ │ │ Fingerprint: ✓ Enrolled        │ │
│ │ │ [Approve] [Reject]             │ │
│ │ ├───────────────────────────────┤ │
│ │ │ Student 3: Roll 9012           │ │
│ │ │ Email: test3@college.com       │ │
│ │ │ Fingerprint: ✓ Enrolled        │ │
│ │ │ [Approve] [Reject]             │ │
│ │ └───────────────────────────────┘ │
│ │                                    │
│ │ [Approve All] [Refresh]            │
│ └─────────────────────────────────┘ │
└─────────────────────────────────────┘
        │
    Click "Approve All"
        │
┌───────▼───────────────────────────────┐
│ Update Firebase:                      │
│                                       │
│ students/1234/approved = true         │
│ students/5678/approved = true         │
│ students/9012/approved = true         │
│                                       │
│ ✓ All students now approved           │
│ ✓ Ready for fingerprint login         │
└───────────────────────────────────────┘
```

## Attendance Marking Workflow

```
OPTION A: MANUAL (WEB BUTTON)
────────────────────────────────

Student Login (with FP verified)
         │
         ▼
Student Dashboard
    │
    ├─ Tab: Overview
    ├─ Tab: Attendance Records
    │
    ├─ [Mark Attendance] Button
    │
    ▼
Click "Mark Attendance"
    │
    ▼
Check: Already marked today?
    │
    ├─ YES → "Already marked" message
    │
    └─ NO → Write to Firebase
            attendance/<roll>/<date> = "present"
            │
            ▼
            ✓ Marked successfully!


OPTION B: HARDWARE (ESP32 R307)
──────────────────────────────────

Student walks to attendance device
    │
    ▼
Place finger on R307/R308 sensor
    │
    ▼
ESP32 reads fingerprint
    │
    ▼
Match against enrolled list
    │
    ├─ MATCH → Get roll number
    │          │
    │          ▼
    │          Write to Firebase:
    │          attendance/<roll>/<date> = "present"
    │          │
    │          ▼
    │          LED blinks ✓
    │          Buzzer beeps ✓
    │
    └─ NO MATCH → Show "Unknown"
                  Buzzer error sound
```

## Database State Changes

```
BEFORE REGISTRATION:
────────────────────
Firebase is empty
students: {}

AFTER REGISTRATION WITH FINGERPRINT:
─────────────────────────────────────
students/
  └─ 1234/
      ├─ name: "Test Student"
      ├─ email: "test@college.com"
      ├─ roll: "1234"
      ├─ department: "cse"
      ├─ year: "2"
      ├─ approved: false            ◄── Waiting
      ├─ fingerprint: "a7b9c2d..."  ◄── NEW: Stored
      └─ fingerprintEnrolledAt: "11/17/2025, 10:30:45 AM" ◄── NEW


AFTER ADMIN APPROVAL:
────────────────────
students/
  └─ 1234/
      ├─ name: "Test Student"
      ├─ email: "test@college.com"
      ├─ roll: "1234"
      ├─ department: "cse"
      ├─ year: "2"
      ├─ approved: true             ◄── CHANGED: Ready to login
      ├─ fingerprint: "a7b9c2d..."
      └─ fingerprintEnrolledAt: "11/17/2025, 10:30:45 AM"


AFTER FIRST LOGIN & ATTENDANCE:
───────────────────────────────
students/
  └─ 1234/
      ├─ approved: true
      ├─ fingerprint: "a7b9c2d..."
      └─ fingerprintEnrolledAt: "11/17/2025, 10:30:45 AM"

attendance/
  └─ 1234/
      ├─ 2025-11-17: "present"     ◄── NEW: First attendance
      └─ 2025-11-18: "present"     ◄── NEW: Second attendance
```

## State Machine Diagram

```
┌──────────────────────────────────────────────────────────┐
│         STUDENT LOGIN STATE MACHINE                      │
└──────────────────────────────────────────────────────────┘

START
  │
  ▼
[NOT_AUTHENTICATED]
  │
  ├─ Enter Email/Password
  │
  ▼
[CREDENTIALS_VALIDATING]
  │
  ├─ Credentials Invalid ──┐
  │                        │
  │ Credentials Valid      │
  │ & Account Approved     │
  │                        │
  ▼                        │
[FP_VERIFICATION_NEEDED]   │
  │                        │
  ├─ User Scans FP         │
  │                        │
  ▼                        │
[FP_VERIFYING]             │
  │                        │
  ├─ Match (85%)           │
  │  │                     │
  │  └─► [AUTHENTICATED]   │
  │        │               │
  │        └─► Dashboard   │
  │                        │
  ├─ No Match (15%)        │
  │  │                     │
  │  ├─ Attempt < 3        │
  │  │  │                  │
  │  │  └─► [FP_VERIFYING] │ (retry loop)
  │  │                     │
  │  ├─ Attempt = 3        │
  │  │  │                  │
  │  │  └──────────────────┘
  │
  └──────────────────────────────┘
         (back to start)
```

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                  DATA FLOW                                  │
└─────────────────────────────────────────────────────────────┘

REGISTRATION:
──────────────
[Student]
   │ Fills form + scans finger
   ▼
[Browser JS]
   │ generateFingerprintHash()
   │ currentFingerprintData = hash
   ▼
[registerStudent() function]
   │ Create Firebase Auth
   │ Save to students node
   │ Include: fingerprint field
   ▼
[Firebase Realtime Database]
   │ students/<roll>/fingerprint = "hash"
   │ students/<roll>/fingerprintEnrolledAt = timestamp
   ▼
[Admin Dashboard]
   │ Shows pending student
   │ Admin clicks "Approve"
   ▼
[Firebase Update]
   │ students/<roll>/approved = true


LOGIN:
───────
[Student]
   │ Enters email/password
   ▼
[loginUser() function]
   │ Firebase Auth.signIn()
   │ Check approved & fingerprint
   ▼
[Show FP Modal]
   │ Student places finger
   ▼
[startFingerprintVerification()]
   │ generateFingerprintHash() → scanned
   │ Retrieve from DB → registered
   │ verifyFingerprintMatch(scanned, registered)
   │
   ├─ MATCH (85%) ──┐
   │                │
   │ NO MATCH (15%) │
   │                │
   ├─ Attempt < 3 ──┤
   │                │
   ▼                │
[MAX ATTEMPTS]      │
   │ Close modal     │
   │                │
   │                │ completeFingerprintLogin()
   │                │  │
   │                │  ▼
   │                │ [Firebase Redirect]
   │                │  │
   │                ▼  ▼
   │            [Student Dashboard]
   │
   └─ Back to login
```

---

**Visual Guide Version**: 1.0  
**Date**: November 17, 2025  
**System**: IoT Finger Attendance - Fingerprint Auth Module
