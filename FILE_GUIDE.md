# File Guide: Hostel Complaint Tracker

This guide explains every file in the repository in plain language, describing its purpose, how it connects to the system, and exactly what would break if it were removed. Use this to prepare for review questions such as *"What does this part do?"*.

---

## 1. Core Application Files

### `index.html`
* **What it does in plain language:**
  This is the single web page and visual skeleton of the application. It contains the header, navigation tabs, and the three main screen sections:
  1. **Report an Issue (`#screen-report`):** The form with inputs for location, issue category (including Mess and Wi-Fi), description, privacy notice, urgent safety/security checkbox, and the post-submission confirmation card showing the reference key.
  2. **Track Complaint (`#screen-track`):** The tracking form where a student enters their reference key and views the detailed status card.
  3. **Staff Portal (`#screen-staff`):** The staff interface containing both the email/password login form and the authenticated queue view with complaints and sign-out button.
* **What would break if removed:**
  The entire application would fail to load. The browser would have no HTML structure, no form elements to capture input, and nowhere to mount or render data.
* **Review Defense:**
  > *"This file defines the entire semantic structure of the app. It holds the UI elements for submitting issues, tracking status, and managing staff complaints, all organized in one page that switches views without page reloads."*

---

### `style.css`
* **What it does in plain language:**
  This is the stylesheet responsible for the design, colors, spacing, and mobile responsiveness. It defines CSS variables, styles all forms and buttons, controls screen switching (showing `.active` screens with `display: block` and hiding inactive ones with `display: none`), and styles urgent complaints with a prominent red left border and badge so staff immediately spot safety risks.
* **What would break if removed:**
  The application would lose all styling and visual layout. All three screens (Report, Track, and Staff) would display simultaneously stacked on top of each other in unstyled raw browser default typography. Form inputs, badges, cards, and buttons would look broken, and mobile responsiveness would be lost.
* **Review Defense:**
  > *"This stylesheet controls visual presentation, card layouts, and mobile responsiveness. It also controls our tab navigation by toggling active display states and visually flags urgent complaints with red warning borders."*

---

### `app.js`
* **What it does in plain language:**
  This is the primary application controller and logic engine. It runs in the browser as an ES Module:
  * **Tab Navigation:** Toggles active classes when tabs are clicked.
  * **Complaint Submission:** Validates inputs, creates a random 20-character document ID in Firestore, saves the initial record with status `'Submitted'`, and reveals the reference key only upon save confirmation.
  * **Complaint Tracking:** Performs an on-demand single-document fetch (`getDoc`) using the student's reference key, rendering the status, assigned owner, expected time, location, and description.
  * **Staff Authentication:** Handles email/password sign-in (`signInWithEmailAndPassword`) and sign-out (`signOut`), listening to auth state (`onAuthStateChanged`).
  * **Queue Management:** Loads all complaints (`getDocs`), sorts urgent issues to the top, provides inline update forms to modify status, owner, and expected time (`updateDoc`), and handles the hallway-tested complaint deletion flow (`deleteDoc`) with confirmation dialogs.
* **What would break if removed:**
  The web page would become completely non-functional. Clicking tabs would do nothing, submitting complaints would not save to the database, tracking would not fetch records, and staff would not be able to log in or update complaints.
* **Review Defense:**
  > *"This file is the brain of the app. It handles all user interactions, validates form inputs, performs single-document lookups for students, manages staff authentication, and executes reads, writes, updates, and deletes with Cloud Firestore."*

---

### `firebase-config.js`
* **What it does in plain language:**
  This file is the bridge connecting the client-side application to Google Firebase. It imports the modular Firebase v13.3.0 SDK directly from Google's static CDN (`firebase-app.js`, `firebase-auth.js`, and `firebase-firestore.js`), initializes the app using the project's unique configuration keys (`projectId: "hostel-complaint-tracker-a1288"`, `apiKey`, etc.), and exports the initialized `auth` and `db` objects for `app.js` to use.
* **What would break if removed:**
  `app.js` would immediately crash with an import error (`Failed to resolve module specifier ./firebase-config.js`). The browser would have no connection to Firebase Authentication or Cloud Firestore, preventing all submissions, tracking, and staff logins.
* **Review Defense:**
  > *"This file initializes our Firebase backend using modular CDN imports without needing local build tools or package managers. It exports our authenticated Auth and Firestore database instances so `app.js` can communicate with Google Cloud."*

---

## 2. Project Documentation & Audit Files

### `PRODUCT_BRIEF.md`
* **What it does in plain language:**
  The foundational requirements document. It defines the problem, user journey, the five non-negotiable Must-Have features, Figma wireframe link, tech choice, and the explicit Out of Scope (Should / Could / Won't) section.
* **What would break if removed:**
  The project would lose its requirements contract and boundary specification. Evaluators would be unable to verify whether the final implementation stayed within scope.
* **Review Defense:**
  > *"This is our product requirement blueprint. It defines the student user journey, scopes out non-essential features like chat and payments, and provides the baseline against which our five Must-Have features were built."*

---

### `IMPLEMENTATION_PLAN.md`
* **What it does in plain language:**
  The step-by-step engineering plan followed during construction. It lists each task in order, details what artifacts each task produced, explains how each feature was tested, and outlines the database-level security model.
* **What would break if removed:**
  The repository would lack documented proof of planned, staged engineering and architectural decisions.
* **Review Defense:**
  > *"This document details the exact task list we followed, what each task produced, how we verified each feature, and the Firestore security rules protecting student data."*

---

### `BUILD_LOG.md`
* **What it does in plain language:**
  The historical log and audit trail of every development session. It quotes every prompt given to the AI agent, documents what worked, explains real errors encountered (such as the sandbox network timeout during `npm install` and Firestore permission errors), details how they were fixed, and records the hallway test feedback.
* **What would break if removed:**
  The development process would be opaque, and evaluators would have no record demonstrating understanding, troubleshooting, and iterative problem solving.
* **Review Defense:**
  > *"This log records our entire build journey session by session—including the real errors we hit (like npm sandbox timeouts and Firebase rules), how we solved them by pivoting to zero-dependency CDN imports, and the hallway-test change that added complaint deletion."*

---

### `FILE_GUIDE.md` (This File)
* **What it does in plain language:**
  Provides an overview of every file in the project, explaining its exact responsibility, how it connects to the system, and its failure mode if removed.
* **What would break if removed:**
  The project would lack an onboarding and code defense reference for oral reviews and evaluations.
* **Review Defense:**
  > *"This guide breaks down every file in plain language so that any reviewer or developer can understand how the frontend, styles, scripts, and documentation work together."*
