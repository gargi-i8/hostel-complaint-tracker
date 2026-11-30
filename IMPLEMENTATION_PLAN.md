# Implementation Plan: Hostel Complaint Tracker

This document details the sequential implementation plan and task list followed during development. It covers strictly the five Must-Have features defined in [PRODUCT_BRIEF.md](PRODUCT_BRIEF.md), what each task produced, how each task was tested, and what was left out of scope.

---

## 1. Out of Scope Summary

To guarantee a focused, working MVP and prevent scope creep, the following capabilities were strictly excluded:
* **No PII collection:** Forms and database documents do not collect student names, roll numbers, or contact details.
* **No continuous real-time listeners:** Subscriptions (`onSnapshot`) were removed in favor of single-document on-demand reads (`getDoc`) to minimize read overhead and persistent socket connections.
* **No search filters or local storage caching:** Features like browser `localStorage` complaint histories, copy buttons, and complex multi-column queue filters were excluded.
* **No chat, payments, bookings, or auto-escalations:** Explicitly barred by the product brief.

---

## 2. Sequential Task List

### Task 1: Environment Setup & Zero-Dependency Architecture
* **Objective:** Establish the application foundation using plain HTML, CSS, and modern JavaScript (ES Modules) connected to Firebase via Google's static CDN, eliminating complex Node.js build dependencies.
* **What it produced:**
  * `index.html`: Base layout with responsive viewport, header, and navigation tabs switching between three screens (`Report an Issue`, `Track Complaint`, and `Staff Portal`).
  * `style.css`: Clean responsive CSS styles utilizing CSS variables, responsive containers, and `.active` tab toggles.
  * `firebase-config.js`: Modular CDN imports for Firebase App, Auth, and Firestore from `https://www.gstatic.com/firebasejs/13.3.0/` initialized with project credentials.
  * `app.js`: Tab navigation controller switching screen visibility without full page reloads.
* **How it was tested:**
  * Served locally using Python's static HTTP server (`python3 -m http.server 8000`).
  * Verified in browser that clicking navigation tabs switched views without console errors or page reloads.

---

### Task 2: Must-Have Feature 1 & 2 — Student Complaint Submission & Urgency Flag
* **Objective:** Allow students to report facility issues (specifying location, category, and description) and flag safety or security concerns as urgent without requiring an account or collecting personal data.
* **What it produced:**
  * Form in `index.html` with:
    * `Location` (required, 3–100 characters; e.g., "Block B, Room 204").
    * `Issue Type` dropdown with 7 categories: `Electrical`, `Plumbing`, `Furniture`, `Door/Lock`, `Mess`, `Wi-Fi`, and `Other`.
    * `Description` textarea (required, 5–1000 characters).
    * `Urgent` checkbox (`Mark as urgent (Safety or security issue)`).
    * Prominent privacy notice warning students not to enter personal names or roll numbers.
  * Submission logic in `app.js`:
    * Client-side validation for character bounds and allowed categories.
    * Generates a cryptographically strong, random 20-character Firestore Auto-ID via `doc(collection(db, 'complaints'))`.
    * Enforces initial record schema: `location`, `issueType`, `description`, `isUrgent`, `status: "Submitted"`, `assignedOwner: ""`, `expectedTime: ""`, and `createdAt: serverTimestamp()`.
* **How it was tested:**
  * Tested client-side validation by attempting to submit empty fields and boundary character lengths.
  * Submitted standard and urgent complaints, verifying they wrote to Cloud Firestore with status `"Submitted"`.
  * Tested error handling for Firestore Production mode security rules (`permission-denied`).

---

### Task 3: Must-Have Feature 3 — Reference Key Confirmation
* **Objective:** Provide the student with a unique, unguessable complaint reference number immediately upon successful creation.
* **What it produced:**
  * Success confirmation card in `index.html` (`#submission-success`), hidden by default.
  * Post-submission flow in `app.js`:
    * Hides the submission form and displays the random 20-character document ID only after the Firestore `setDoc` promise resolves.
    * Explains that this key functions as a private capability key needed for tracking.
    * "Submit Another Complaint" button that resets the form and returns to the report screen.
* **How it was tested:**
  * Verified that the reference key is never shown prematurely if the network or Firestore write fails.
  * Verified that clicking "Submit Another Complaint" cleanly resets form inputs and clears previous messages.

---

### Task 4: Must-Have Feature 4 — Student Tracking Flow
* **Objective:** Enable students to look up their specific complaint by entering the exact reference key to see its status, assigned owner, and expected resolution time.
* **What it produced:**
  * Lookup interface in `index.html` with a reference key input and a structured status card (`#track-result`).
  * On-demand lookup logic in `app.js`:
    * Fetches the single document using `getDoc(doc(db, 'complaints', referenceKey))`.
    * Renders status, assigned owner (defaulting to "Unassigned"), expected repair time (defaulting to "Pending review"), location, category, urgency, and description.
    * Error handling for blank inputs, non-existent references (`!docSnapshot.exists()`), and Firestore permission errors.
* **How it was tested:**
  * Looked up known reference keys generated in Task 3; verified all fields rendered accurately.
  * Entered random/invalid strings; verified the UI displays a clear "No complaint found" warning.
  * Verified that collection listing (`allow list: if false;`) prevented students from querying other complaints.

---

### Task 5: Must-Have Feature 5 — Staff Portal, Queue & Updates
* **Objective:** Provide a secure interface for authorized hostel maintenance staff to log in, view the active complaint queue with urgent issues prioritized, assign staff owners, and update status and repair estimates.
* **What it produced:**
  * Staff authentication interface in `index.html` with an email/password form and an authenticated dashboard view with sign-out capability.
  * Staff controller logic in `app.js`:
    * Session management via `signInWithEmailAndPassword`, `signOut`, and `onAuthStateChanged`.
    * Queue retrieval via `getDocs(collection(db, 'complaints'))`.
    * Automatic queue sorting placing urgent safety complaints (`isUrgent: true`) at the top with red borders and badges.
    * Inline update form on each complaint card allowing staff to edit only `assignedOwner`, `status` (`Submitted`, `Assigned`, `In Progress`, `Resolved`), and `expectedTime`, calling `updateDoc` with `updatedAt: serverTimestamp()`.
  * Staff-only complaint deletion control with confirmation dialog (`window.confirm`) and `deleteDoc` (added in response to hallway testing).
* **How it was tested:**
  * Authenticated with staff credentials; verified non-staff accounts or bad passwords trigger clear error notices.
  * Verified that urgent complaints appear pinned to the top of the queue.
  * Changed the owner, status, and expected time from the staff card, saved changes, and verified the student tracking view reflected the updates on the next lookup.
  * Tested deletion confirmation dialog: clicking Cancel preserved the record; clicking OK permanently removed the document from Firestore and updated the visible queue.

---

## 3. Security Rules Summary

The plan enforced authorization at the database level rather than relying on hidden URLs:
* `allow get: if true;` allows single-document student lookups using the capability key.
* `allow list: if isStaff();` restricts viewing the queue exclusively to users whose UID exists in `/staff/{uid}`.
* `allow create: if ...;` enforces initial field types, limits, and defaults for unauthenticated submissions.
* `allow update: if isStaff() && ...;` permits only authorized staff to modify `assignedOwner`, `status`, `expectedTime`, and `updatedAt`.
