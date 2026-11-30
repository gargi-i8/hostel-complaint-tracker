# Hostel Complaint Tracker

Students report hostel facility problems and track repair status with a private reference key; staff manage the queue.

## Live Demo
- **Live link:** [https://gargi-i8.github.io/hostel-complaint-tracker/](https://gargi-i8.github.io/hostel-complaint-tracker/)

## Features
1. **Submit a complaint:** Report an issue with its location, category (Electrical, Plumbing, Furniture, Door/Lock, Mess, Wi-Fi, Other), and description.
2. **Urgent marking:** Flag critical safety or security issues for immediate attention.
3. **Complaint reference confirmation:** Receive an unguessable 20-character reference key upon submission.
4. **Student tracking:** Look up repair status, assigned staff owner, and expected completion time using the private reference key.
5. **Staff queue & management:** Authorized staff log in to view the queue (with urgent issues prioritized), assign technicians, update repair statuses, and manage records.

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (ES Modules, zero package manager dependencies)
- **Backend & Database:** Firebase Auth and Cloud Firestore (via Google Browser CDN)
- **Hosting:** GitHub Pages

## Project Documentation
- [PRODUCT_BRIEF.md](PRODUCT_BRIEF.md): Problem brief, user journey, scope, and interview evidence.
- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md): Ordered implementation tasks, outputs, testing methods, and out-of-scope boundaries.
- [BUILD_LOG.md](BUILD_LOG.md): Full session-by-session build history, prompts, errors encountered, and resolutions.
- [FILE_GUIDE.md](FILE_GUIDE.md): Plain-language guide explaining each file and what would break if removed.

## Security Rules
The Cloud Firestore security rules enforcing single-document read access and staff authorization are located in [firestore.rules](firestore.rules).
