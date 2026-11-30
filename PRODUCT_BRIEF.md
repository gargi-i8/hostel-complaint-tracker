# Hostel Complaint Tracker — Product Brief

## MVP scope
My MVP lets hostel students report and track facility complaints so they can see that a complaint was received, who is handling it, and its latest status or expected repair time. It will not include chat, payments, bookings, or automatic escalation.

## User journey
1. A student notices a hostel facility problem.
2. They open Report an issue.
3. They enter the location, issue type, and description.
4. They mark it urgent if it concerns safety or security.
5. They submit and receive a complaint number.
6. They check the complaint's status, owner, and expected repair time or next update.
7. Staff update the complaint; the student sees the change.

## Must-have features and interview evidence
- Submit a complaint with its location, issue type, and description. Students described specific problems and locations, and one requested a digital complaint record with room and problem details.
- Urgent marking for safety or security issues. Students described a burning smell near a geyser switchboard and a door lock that would not secure.
- Confirmation with a complaint number. Students said they had no number or written confirmation to refer to.
- Student tracking showing status, owner, and expected time. Across interviews, students described unclear responsibility, delays, and no reliable repair update.
- Staff queue to assign an owner and update status and expected time. This is the staff-side function needed to provide the ownership and updates students asked for.

## Out of scope (Should / Could / Won't)
To maintain a strict MVP and avoid complexity, the following features were deliberately left out of scope:

### Won't (Excluded by core MVP boundaries)
- **In-app chat or messaging:** No direct messaging between students and maintenance staff.
- **Payment processing:** No repair fees, fines, or financial transactions.
- **Room or facility bookings:** No study room, sports room, or guest room booking management.
- **Automatic escalation rules:** No timer-based automatic escalation to warden/administration.
- **Personal Identifying Information (PII) collection:** No student names, roll numbers, room resident identities, or phone numbers are collected or stored.

### Could (Considered during planning but cut to preserve MVP simplicity)
- **Continuous real-time socket listeners (`onSnapshot`):** Cut in favor of single-document on-demand queries (`getDoc`) to minimize database reads, persistent connections, and costs.
- **Browser LocalStorage tracking history:** Cut to avoid stale local cache issues on shared devices and preserve a clean lookup flow.
- **Copy reference key button:** Cut to keep the confirmation card minimal and standard.
- **Multi-criteria search and filter bars in staff queue:** Cut because the hostel MVP queue is manageable with urgent prioritization sorting.
- **Push and email notifications:** Cut to avoid third-party email/SMS provider setup and complex background triggers.

### Should (Planned future enhancements after MVP review)
- **Student authenticated profiles:** Dedicated student login to view their past submitted complaints in one personal history list without needing reference keys.
- **Photo / image attachments:** Ability for students to upload an image of broken hardware (e.g., geyser, lock) using Firebase Storage.
- **Staff analytics dashboard:** Aggregated metrics for average repair resolution times and recurring facility failure reports by hostel block.

## Wireframe
Use the Hostel Complaint Tracker Figma prototype as the screen reference:
https://www.figma.com/make/Ku57vIg1m93TmPJIki23w5/Hostel-Complaint-Tracker?fullscreen=1&t=30KhHusjHTEKsRG0-1&code-node-id=0-6

## Tech choice
Responsive web app with Firebase Firestore for saved complaint records shared between student and staff views.
