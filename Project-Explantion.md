# NeatCity
## AI-Powered Smart Waste Management & Civic Operations Platform

**Tagline:** Smarter Cities. Cleaner Futures.

**Category:** CivicTech · Smart City · Waste Management · AI-Powered Operations

**Initial Focus:** Karachi, Pakistan

---

## 0. Current Status

**Stage:** Planning / Documentation (Hackathon submission)

**What exists:**
- This project explanation document
- Problem statement (Task 4 of 6: Saaf Karachi — Clean and Cool)
- Reference images from the CodeStorm Hack Day Karachi brief

**What is still to be built:**
- Mobile Application (Citizen, Field Worker, Cleaner, Admin, Department Manager, Board, Developer)
- Web Portal
- Backend API and database
- AI waste recognition (bonus feature)

---

## A. Tech Stack (Suggested)

| Layer | Suggestion |
|---|---|
| Mobile App | Flutter / React Native |
| Web Portal | React / Next.js |
| Backend | Node.js (Express) or Python (FastAPI / Django) |
| Database | PostgreSQL (with PostGIS for location / map queries) |
| File Storage | Cloud storage for photographs (e.g., AWS S3 / Cloudinary) |
| Maps | Google Maps / Mapbox / OpenStreetMap |
| AI | Google Gemini (waste recognition, urgency rating, recycling detection) |
| Authentication | Firebase Auth / Auth0 / custom JWT |
| Notifications | Firebase Cloud Messaging / email |

> Choose one stack and keep the mobile app and web portal sharing the same backend and accounts, as described in this document.

---

## 1. Project Overview

NeatCity is a centralized Smart Waste Management and Civic Operations Platform designed to improve how cities identify, report, manage, monitor, and resolve waste-related problems.

The platform connects citizens, field workers, cleaners, administrators, department managers, and organizational leadership through one unified system.

NeatCity provides a structured process for reporting waste, inspecting locations, assigning cleaning tasks, monitoring field operations, verifying completed work, and analyzing city-wide cleanliness performance.

It is not a waste collection company and does not independently perform physical cleaning. Instead, it coordinates the people and organizations responsible for maintaining cleanliness.

The platform aims to make waste management more transparent, accountable, measurable, and efficient.

## 2. Vision

To build a smarter, cleaner, and more accountable urban environment by connecting citizens, field operations, and city management through a centralized digital platform.

## 3. Mission

- Make waste reporting accessible to every citizen.
- Improve communication between citizens and operational teams.
- Organize field inspections and cleaning activities.
- Ensure accountability through photographic evidence and verification.
- Identify areas with repeated waste accumulation.
- Help management make informed operational decisions.
- Provide transparent progress updates to citizens.
- Use AI and data intelligence to improve waste management processes.

## 4. Core Concept

NeatCity operates as one centralized platform with two interfaces:

1. **Mobile Application**
2. **Web Portal**

Both interfaces use the same accounts, roles, permissions, reports, tasks, and operational data.

There are no separate mobile roles or web roles.

For example:
- A Citizen remains a Citizen whether using the mobile app or web portal.
- An Admin remains an Admin on both platforms.
- A Cleaner has the same identity and permissions on both platforms.
- Board Members access the same executive role through either interface.

The interface may adapt to the device, but the user's identity and permissions remain consistent.

## 5. Unified Role System

NeatCity has seven main roles.

| Role | Primary Responsibility |
|---|---|
| Citizen | Report waste and monitor complaints |
| Field Worker | Inspect assigned areas and submit field reports |
| Cleaner | Perform cleaning tasks and submit evidence |
| Admin | Manage reports, operations, and task verification |
| Department Manager | Manage departmental operations and teams |
| Board of Directors | Strategic oversight and organizational decisions |
| Developer / Technical Administrator | Maintain the platform and technical services |

Every account has one primary role. Access to features and information is determined by that role and its permissions.

---

# 6. Complete Role Descriptions

## 6.1 Citizen

**Purpose:** Allow the public to participate in improving city cleanliness.

Citizens are the public users of NeatCity. They can report waste-related problems and track the progress of their reports.

### Responsibilities and Features

- Create an account and sign in.
- Submit waste reports.
- Upload photographs of waste locations.
- Share GPS location.
- Select waste categories.
- Add descriptions and additional information.
- View reports submitted by themselves.
- Track report status.
- Receive status notifications.
- View relevant waste locations on the city map.
- Support an existing report when they notice the same problem.
- Submit feedback after a cleaning task is completed.
- Report an unresolved or recurring issue.

### Citizen Dashboard

Citizens can see:

- Total reports submitted.
- Pending reports.
- Reports under review.
- Reports currently being resolved.
- Completed and verified reports.
- Recent notifications.
- Their report history.
- Relevant nearby waste reports.

### Report Submission Example

A citizen notices garbage near a residential street.

They:
1. Open NeatCity.
2. Select Report Waste.
3. Capture or upload a photograph.
4. Confirm the location.
5. Select the waste category.
6. Add a description.
7. Submit the report.

The report enters the central management system for review.

**Access:** Mobile Application and Web Portal.

---

## 6.2 Field Worker

**Purpose:** Provide verified field information about waste conditions and operational activities.

Field Workers are responsible for inspecting assigned locations and reporting actual conditions from the field.

Unlike Citizens, Field Workers have operational responsibilities and may be assigned specific areas.

### Responsibilities and Features

- View assigned inspection areas.
- View assigned field activities.
- Inspect streets, neighborhoods, and public locations.
- Submit waste reports.
- Upload field photographs.
- Capture GPS coordinates.
- Update existing reports with new observations.
- Report recurring waste accumulation.
- Submit inspection summaries.
- Report urgent environmental or cleanliness concerns.
- Track submitted field reports.
- View inspection history.

### Field Worker Dashboard

- Assigned inspection areas.
- Today's inspection activities.
- Pending field reports.
- Submitted reports.
- Reports requiring follow-up.
- Inspection history.
- Area-wise operational information.

### Field Reporting Workflow

1. Admin or Department Manager assigns an inspection area.
2. Field Worker visits the assigned location.
3. Worker inspects the area.
4. Worker submits photographs, GPS location, and observations.
5. Report reaches the relevant administrative team.
6. Admin reviews the information.
7. Admin creates or updates an operational case.
8. Cleaning activity is assigned when required.

Field Workers provide information and operational updates. They do not independently verify the final completion of cleaning tasks.

**Access:** Mobile Application and Web Portal.

---

## 6.3 Cleaner

**Purpose:** Perform actual cleaning activities assigned through NeatCity.

Cleaners are responsible for completing physical cleaning tasks. They use the platform to receive assignments, update progress, and provide evidence of completed work.

### Responsibilities and Features

- View available cleaning tasks.
- View assigned tasks.
- Accept or claim eligible tasks.
- View task location on a map.
- View task descriptions and priority.
- Start a cleaning activity.
- Update task progress.
- Upload before-cleaning photographs.
- Upload after-cleaning photographs.
- Mark cleaning activities as completed.
- View verification results.
- Receive rework requests.
- Review cleaning history.
- View assigned work and performance records.

### Cleaner Dashboard

- Available tasks.
- Assigned tasks.
- Accepted tasks.
- Tasks in progress.
- Completed tasks awaiting verification.
- Tasks requiring rework.
- Completed work history.

### Cleaning Workflow

1. Admin assigns a task or makes an eligible task available.
2. Cleaner receives a notification.
3. Cleaner accepts the task.
4. Cleaner visits the assigned location.
5. Cleaner performs the cleaning activity.
6. Cleaner uploads completion photographs.
7. Cleaner submits the task as Completed.
8. Admin reviews the submitted evidence.
9. Admin either verifies the work or requests rework.

**Important:** A Cleaner can mark a task as Completed, but cannot mark it as Verified. Final verification belongs to authorized management.

**Access:** Mobile Application and Web Portal.

---

## 6.4 Admin

**Purpose:** Manage daily waste management operations and coordinate all operational activities.

Admin is the central operational authority responsible for managing reports, assignments, cleaning activities, and verification.

### Responsibilities and Features

- View incoming citizen reports.
- View field worker reports.
- Review submitted information.
- Approve or reject reports.
- Identify fake, incomplete, or duplicate reports.
- Merge duplicate reports where appropriate.
- Assign cleaning tasks.
- Assign workers and teams.
- Manage operational areas.
- Monitor cleaning progress.
- Verify completed cleaning tasks.
- Reject insufficient completion evidence.
- Request rework.
- Reopen unresolved reports.
- Monitor delayed tasks.
- Escalate major operational issues.
- Manage operational notifications.
- View activity and audit history.
- Generate operational reports.

### Admin Dashboard

- Total reports.
- New reports.
- Reports awaiting review.
- Approved reports.
- Available cleaning tasks.
- Assigned tasks.
- Tasks in progress.
- Completed tasks awaiting verification.
- Verified reports.
- Rejected reports.
- Overdue tasks.
- Area-wise waste hotspots.
- Field worker activity.
- Cleaner activity.
- Escalated cases.

### Admin Workflow

1. Receive reports from Citizens and Field Workers.
2. Review submitted information.
3. Check photographs, location, and description.
4. Identify duplicates and suspicious reports.
5. Approve, reject, or request clarification.
6. Create or assign cleaning tasks.
7. Monitor operational progress.
8. Review completion evidence.
9. Verify the work or request rework.
10. Escalate serious or recurring issues to the Department Manager or Board when required.

Admin handles routine operations. Strategic decisions and major organizational approvals belong to higher management.

**Access:** Mobile Application and Web Portal.

---

## 6.5 Department Manager

**Purpose:** Manage a specific department, operational team, or assigned geographical division.

Department Managers operate between daily administration and executive leadership.

They ensure that their department has sufficient resources, assignments are progressing, and operational targets are being monitored.

### Responsibilities and Features

- View department-specific reports.
- Monitor department performance.
- Manage assigned field workers.
- Manage cleaning teams.
- Review departmental workload.
- Monitor delayed tasks.
- Coordinate multiple operational areas.
- Review recurring waste problems.
- Support Admin with operational decisions.
- Escalate resource requirements.
- Prepare departmental performance reports.
- Recommend operational improvements.

### Department Manager Dashboard

- Department overview.
- Total assigned areas.
- Department reports.
- Active cleaning tasks.
- Team activity.
- Pending assignments.
- Delayed operations.
- Department performance.
- Escalations and resource requests.

### Department Workflow

1. Department Manager receives departmental information.
2. Reviews workload and operational performance.
3. Coordinates with Admin and assigned teams.
4. Identifies resource or staffing problems.
5. Resolves issues within their authority.
6. Escalates major matters to the Board of Directors.
7. Monitors implementation of approved decisions.

A Department Manager does not automatically have unrestricted access to every department or every citizen's personal information.

**Access:** Mobile Application and Web Portal.

---

## 6.6 Board of Directors

**Purpose:** Provide strategic oversight, governance, and major organizational decision-making.

The Board of Directors represents the executive leadership of the organization operating NeatCity.

Board Members focus on city-wide performance, organizational planning, major escalations, and strategic decisions rather than processing routine citizen complaints.

### Responsibilities and Features

- View city-wide operational performance.
- Monitor departmental performance.
- Review major escalations.
- Analyze recurring waste hotspots.
- Review unresolved high-priority issues.
- Monitor organizational targets.
- Review resource requirements.
- Review budget and operational proposals.
- Approve or reject matters within their authority.
- Make strategic decisions.
- Review management reports.
- Monitor implementation of approved decisions.

### Board Dashboard

- City-wide cleanliness overview.
- Total submitted reports.
- Total verified reports.
- Department performance.
- Area-wise waste hotspots.
- Repeated waste accumulation.
- Critical unresolved cases.
- Departmental escalations.
- Resource requests.
- Organizational performance trends.
- Strategic decision history.

### Board Workflow

1. Admin or Department Manager escalates a major issue.
2. Board receives the escalation.
3. Board reviews the available evidence and operational summary.
4. Board evaluates the matter.
5. Board makes a decision or requests additional information.
6. Approved decisions are sent to the responsible management team.
7. Admin or Department Manager implements the decision.
8. Board can monitor its progress.

### Important Separation

The Board does not need to review every ordinary citizen report.

Its main responsibility is strategic oversight, major approvals, governance, and organizational performance.

Personal citizen information should be restricted unless access is necessary and authorized.

**Access:** Mobile Application and Web Portal.

---

## 6.7 Developer / Technical Administrator

**Purpose:** Maintain the technical health, reliability, and configuration of NeatCity.

This role is responsible for technical operations rather than waste management activities.

### Responsibilities and Features

- Monitor platform health.
- Manage technical configurations.
- Monitor external service integrations.
- Review system errors and logs.
- Monitor background processes.
- Manage technical maintenance.
- Support account and access administration.
- Monitor system availability.
- Manage backups and recovery procedures.
- Investigate technical issues.
- Maintain notification and integration services.
- Support authorized system-level changes.

### Technical Dashboard

- Platform health.
- Service availability.
- Integration status.
- System errors.
- Technical alerts.
- Background process status.
- Backup status.
- Maintenance history.
- Technical activity logs.

### Important Security Separation

The Developer role is not automatically an operational Admin.

A Developer should not automatically be able to:
- Approve citizen reports.
- Verify cleaning work.
- Assign operational cleaning tasks.
- Make Board-level decisions.
- Access unnecessary private citizen information.

Technical permissions and operational permissions must remain separate.

**Access:** Mobile Application and Web Portal where supported, with the full technical management interface primarily provided through the Web Portal.

---

# 7. Role Hierarchy and Organizational Structure

NeatCity uses a unified role system with separate public, operational, management, executive, and technical responsibilities.

### Organizational Role Structure

**Executive Governance**
- Board of Directors

**Management**
- Department Manager
- Admin

**Field Operations**
- Field Worker
- Cleaner

**Public Participation**
- Citizen

**Technical Operations**
- Developer / Technical Administrator

### Operational Relationship

- Board of Directors provides strategic oversight.
- Department Managers coordinate departmental operations.
- Admin manages daily reports, assignments, and verification.
- Field Workers provide field inspection information.
- Cleaners perform assigned physical cleaning tasks.
- Citizens report problems and monitor progress.
- Developers maintain the platform and technical services.

The technical role operates independently from the operational reporting hierarchy.

**Note:** This is a responsibility structure, not an assumption that every role directly manages the role below it. Exact reporting lines can be configured according to the organization.

---

# 8. Mobile Application and Web Portal

NeatCity is one platform available through two interfaces.

Both interfaces share the same identity, roles, permissions, and operational information.

## 8.1 Mobile Application

The mobile application is designed for convenient access, especially for people working in the field.

### Citizen Experience
- Submit waste reports.
- Capture photographs.
- Share GPS location.
- View report status.
- Receive notifications.
- View relevant map locations.

### Field Worker Experience
- View assigned inspection areas.
- Submit field reports.
- Capture photographs and GPS.
- Update existing cases.
- Submit inspection summaries.

### Cleaner Experience
- View available tasks.
- Accept assignments.
- Navigate to task locations.
- Upload before-and-after evidence.
- Update cleaning progress.

### Admin Experience
- Review important reports.
- Monitor ongoing tasks.
- Manage assignments.
- Review verification requests.
- Receive operational alerts.

### Department Manager Experience
- Monitor teams.
- Review departmental progress.
- Handle important escalations.
- Review workload.

### Board Experience
- View executive summaries.
- Monitor city-wide performance.
- Review escalations.
- Follow major decisions.

### Developer Experience
- Receive technical alerts.
- Monitor supported system information.
- Perform authorized technical actions.

## 8.2 Web Portal

The Web Portal provides the same role-based platform through a larger interface, suitable for detailed management and analysis.

### Citizen Portal
- Submit and track reports.
- View personal report history.
- View relevant public map information.
- Submit feedback.

### Field Worker Portal
- Review inspection assignments.
- Submit field updates.
- View inspection history.

### Cleaner Portal
- View assigned tasks.
- Update cleaning progress.
- Upload evidence.
- Review task history.

### Admin Portal
- Central operational dashboard.
- Report management.
- Task assignment.
- Worker and cleaner coordination.
- Completion verification.
- Map monitoring.
- Operational reports.

### Department Manager Portal
- Department dashboard.
- Team management.
- Workload monitoring.
- Department performance.
- Resource requests.

### Board Portal
- Executive dashboard.
- City-wide analytics.
- Department comparisons.
- Major escalations.
- Strategic decisions.

### Developer Portal
- System health.
- Technical logs.
- Integration monitoring.
- Authorized configuration and maintenance.

## 8.3 One Identity Across Both Platforms

The same account works across both platforms.

For example:

A Cleaner signs in through the mobile application and accepts a task. Later, the same Cleaner signs in through the web portal and sees the same task status and work history.

Similarly, an Admin can review a report through the web portal and then monitor its progress through the mobile application.

No duplicate accounts or separate role definitions are required.

---

# 9. Complete Waste Reporting and Resolution Workflow

NeatCity uses a structured lifecycle to ensure every report has a clear status and responsible party.

### Step 1 — Report Submission

A Citizen or Field Worker submits a report containing:
- Photograph.
- Location.
- Waste category.
- Description.
- Submission date and time.

### Step 2 — Under Review

The report enters the Admin review queue.

Admin checks:
- Is the report relevant?
- Is the location valid?
- Is the photograph useful?
- Is this an existing or duplicate report?
- Does the report require additional information?

### Step 3 — Approval or Rejection

Admin can:
- Approve the report.
- Reject an invalid report with a reason.
- Request additional information.
- Merge a duplicate report into an existing case.

### Step 4 — Task Creation and Assignment

Once approved, Admin creates or assigns a cleaning task.

The task includes:
- Location.
- Waste category.
- Priority.
- Description.
- Assigned Cleaner or team.
- Expected completion information, where applicable.

### Step 5 — Cleaner Acceptance

The Cleaner receives the assignment.

Depending on the task policy, the Cleaner can accept an assigned task or claim an available task.

The platform must prevent two Cleaners from simultaneously claiming the same task.

### Step 6 — Cleaning in Progress

The Cleaner starts the activity and updates its status.

Authorized management can monitor progress.

### Step 7 — Completion Submission

The Cleaner completes the physical cleaning work and uploads after-cleaning evidence.

The status becomes Completed or Verification Pending.

### Step 8 — Admin Verification

Admin reviews:
- Before-cleaning evidence.
- After-cleaning evidence.
- Task location.
- Completion information.

Admin can:

**Verify:** The cleaning work is accepted.

**Request Rework:** The evidence or result is insufficient, and the task returns to the Cleaner.

### Step 9 — Final Resolution

After successful verification:
- The task becomes Verified.
- The report is marked resolved.
- The Citizen receives an update.
- The report history is preserved.

### Step 10 — Feedback and Monitoring

The Citizen can provide feedback.

The system retains the activity history for operational reporting and future analysis.

---

# 10. Report and Task Status System

Reports and cleaning tasks should have clearly defined statuses.

| Status | Meaning |
|---|---|
| Draft | Report is not submitted |
| Submitted | Report has been received |
| Under Review | Admin is reviewing the report |
| More Information Required | Additional details are needed |
| Approved | Report is accepted |
| Rejected | Report is not accepted |
| Available | Cleaning task is available |
| Assigned | Task has been assigned |
| Claimed | Cleaner has accepted the task |
| In Progress | Cleaning activity has started |
| Completed | Cleaner has submitted completion evidence |
| Verification Pending | Waiting for Admin verification |
| Rework Required | Cleaning work needs further action |
| Verified | Admin has accepted the completed work |
| Escalated | Issue has been sent to higher management |
| Closed | Case has been formally closed |

A report and its associated cleaning task may have separate statuses. This prevents the system from confusing report approval with physical cleaning completion.

---

# 11. Centralized City Map

NeatCity includes a central map that displays relevant waste reports, cleaning tasks, and operational areas.

### Map Features

- Waste report locations.
- Cleaning task locations.
- Inspection areas.
- Active operational hotspots.
- Repeated waste accumulation.
- Relevant area-level activity.
- Status-based map filters.

### Suggested Map Colors

| Color | Status |
|---|---|
| Red | Submitted |
| Orange | Under Review |
| Yellow | Available or Claimed |
| Blue | In Progress |
| Green | Verified |
| Grey | Rejected or Closed |

### Role-Based Map Visibility

Different roles see different levels of information.

**Citizen:** Relevant public reports and their own report details.

**Field Worker:** Assigned inspection areas and relevant field reports.

**Cleaner:** Available and assigned cleaning tasks.

**Admin:** Full operational report and task map within authorized areas.

**Department Manager:** Department-specific map and operational hotspots.

**Board of Directors:** City-wide performance and aggregated hotspot information.

**Developer:** Technical location information only when required for authorized maintenance.

The map is centralized, but access to private information and operational details is controlled by permissions.

---

# 12. Duplicate Report Detection

NeatCity aims to reduce duplicate reports.

If a Citizen submits a report near an existing unresolved report, the system can check:

- Geographic proximity.
- Existing report status.
- Waste category.
- Submission time.
- Description and photographs.

For example, if an existing report is within a configurable distance, such as 50 meters, the Citizen can be offered an option:

**"This issue may already have been reported. Would you like to support the existing report?"**

The Citizen can support the existing report rather than submitting another duplicate.

Duplicate detection is a recommendation. Admin retains the authority to review and merge reports.

Location accuracy and the configurable distance threshold must be considered.

---

# 13. AI-Powered Intelligence

AI can support NeatCity by helping users and administrators understand reports more efficiently.

AI suggestions must not replace human verification or operational accountability.

### 13.1 AI Waste Recognition

- Identify possible waste in submitted photographs.
- Suggest waste categories.
- Identify potentially recyclable materials.
- Help organize image-based reports.

### 13.2 AI Report Intelligence

- Suggest report categories.
- Identify possible duplicate reports.
- Summarize long descriptions.
- Suggest priority levels.
- Highlight repeated problems.

### 13.3 AI Operational Intelligence

- Identify recurring waste hotspots.
- Analyze report patterns.
- Highlight delayed operations.
- Summarize departmental performance.
- Suggest areas requiring additional attention.

### 13.4 Environmental Intelligence

Possible future features include:
- Weather information.
- Temperature alerts.
- Heat-related operational warnings.
- Nearby public water or shade locations.
- Environmental condition summaries.

### 13.5 Human Verification

AI-generated information is advisory.

Final decisions about report approval, task assignment, cleaning completion, and organizational actions remain with authorized human roles.

---

# 14. Notifications and Communication

NeatCity provides role-based notifications so users know when action is required.

### Citizen Notifications
- Report submitted.
- Report approved.
- Report rejected.
- Cleaning task assigned.
- Cleaning in progress.
- Cleaning completed.
- Report verified.
- Additional information required.

### Field Worker Notifications
- New inspection assignment.
- Area inspection reminder.
- Report update.
- Follow-up request.

### Cleaner Notifications
- New task assignment.
- Task accepted.
- Task status update.
- Verification result.
- Rework request.

### Admin Notifications
- New citizen reports.
- New field reports.
- Urgent issues.
- Delayed tasks.
- Completion verification requests.
- Escalations.

### Department Manager Notifications
- Departmental operational alerts.
- Delayed assignments.
- Resource requests.
- Escalated issues.

### Board Notifications
- Major escalations.
- Strategic approval requests.
- Critical performance alerts.
- Important organizational reports.

### Developer Notifications
- System errors.
- Integration failures.
- Service availability alerts.
- Technical maintenance alerts.

---

# 15. Accountability and Audit History

Every important action should be recorded.

The system should maintain:
- Who submitted a report.
- Who reviewed it.
- Who approved or rejected it.
- Who assigned the cleaning task.
- Which Cleaner accepted the task.
- When cleaning started.
- When completion evidence was submitted.
- Who verified the work.
- Whether rework was requested.
- Whether the case was escalated.
- What decisions were made.

This creates an accountability record and helps management understand how each case was handled.

Sensitive information must be accessible only to authorized roles.

---

# 16. Permissions and Access Control

NeatCity follows a role-based permission model.

Each role receives access according to its responsibilities.

Examples:

- Citizens cannot approve reports.
- Field Workers cannot verify cleaning completion.
- Cleaners cannot mark their own work as officially verified.
- Admins manage daily operations within their assigned authority.
- Department Managers access their authorized departments.
- Board Members focus on strategic and escalated matters.
- Developers manage technical operations without automatically receiving operational authority.

A role does not automatically have access to all platform information.

Permissions should be enforced by the central system, not just by hiding buttons in the interface.

---

# 17. Future Expansion

NeatCity is designed to support additional features and organizational requirements over time.

Possible future capabilities include:

- Multiple cities and districts.
- Multiple waste management organizations.
- More departments and operational divisions.
- Advanced city cleanliness analytics.
- Smart waste hotspot prediction.
- Recycling center information.
- Public awareness campaigns.
- Citizen participation programs.
- Environmental monitoring.
- Operational resource planning.
- Departmental performance reports.
- More advanced AI-assisted reporting.

These are future possibilities, not claims that the features are already implemented.

---

# 18. Expected Impact

### For Citizens
- Easier waste reporting.
- Better visibility into report progress.
- More transparency.
- Greater public participation.

### For Field Workers
- Organized inspection assignments.
- Better reporting procedures.
- Clear communication with management.

### For Cleaners
- Structured cleaning assignments.
- Clear task locations.
- Documented work history.
- Fairer accountability through evidence.

### For Admins
- Centralized report management.
- Better task coordination.
- Easier verification.
- Improved operational visibility.

### For Department Managers
- Better team coordination.
- Department-level performance monitoring.
- Improved workload management.

### For Board Members
- City-wide operational insights.
- Better strategic planning.
- Evidence-based decisions.
- Improved organizational accountability.

### For the Organization
- Centralized operations.
- Structured workflows.
- Measurable performance.
- Better transparency and coordination.

---

# 19. Project Principles

NeatCity is built around the following principles:

1. **One Unified Platform:** Mobile and web interfaces share the same role and permission system.
2. **Clear Responsibilities:** Every role has a defined purpose.
3. **Transparency:** Citizens can follow their reports.
4. **Accountability:** Important actions are recorded.
5. **Evidence-Based Verification:** Completion requires evidence and authorized review.
6. **Operational Separation:** Reporting, cleaning, verification, governance, and technical maintenance remain distinct responsibilities.
7. **Privacy:** Users only access information necessary for their role.
8. **Human Oversight:** AI supports decisions but does not independently finalize operational actions.
9. **Scalability:** The product can expand to additional departments and cities.
10. **Honest Representation:** NeatCity coordinates and monitors waste management operations; it does not claim to physically clean locations or represent a government authority without an actual partnership.

---

# 20. Final Product Definition

**NeatCity is an AI-powered Smart Waste Management and Civic Operations Platform that connects citizens, field workers, cleaners, administrators, department managers, and executive leadership through one centralized system.**

It transforms waste reporting into a structured operational process, from initial reporting and field inspection to task assignment, physical cleaning, evidence submission, verification, and strategic monitoring.

With a unified role system, mobile application, web portal, centralized city map, accountability records, and AI-assisted intelligence, NeatCity aims to make urban waste management more organized, transparent, and measurable.

**NeatCity — Smarter Cities. Cleaner Futures.**

---

## 21. Getting Started (Setup Guide)

### Prerequisites
- Node.js (or Python) installed
- PostgreSQL database created
- Google Gemini API key (for AI features)
- Map provider API key (Google Maps / Mapbox)

### Steps
1. Clone the repository.
2. Copy `.env.example` to `.env` and fill in:
   - Database connection string
   - Gemini API key
   - Map API key
   - JWT secret
3. Run database migrations to create tables (users, reports, tasks, evidence, audit logs).
4. Start the backend API server.
5. Start the mobile app and web portal, pointing both at the same API.

> Both the mobile app and web portal must connect to the **same backend** so accounts, roles, and data stay unified.

---

## 22. Database Schema (Overview)

| Table | Purpose |
|---|---|
| users | Accounts, roles, permissions |
| roles | Role definitions (Citizen, Cleaner, Admin, etc.) |
| reports | Waste reports submitted by citizens / field workers |
| report_evidence | Photographs attached to reports |
| cleaning_tasks | Assigned cleaning work |
| task_evidence | Before / after cleaning photographs |
| audit_log | Who did what and when (accountability) |
| notifications | Role-based notifications |
| areas | Operational / inspection areas |
| hotspots | Repeated waste accumulation areas |

Key relationships:
- One user has one primary role.
- One report can have one cleaning task.
- One cleaning task is handled by one cleaner/team at a time.
- Every important action writes to the audit log.

---

## 23. API Overview (Suggested Endpoints)

| Endpoint | Method | Purpose |
|---|---|---|
| /auth/register | POST | Create account |
| /auth/login | POST | Sign in |
| /reports | GET/POST | List / submit waste reports |
| /reports/:id | GET/PUT | View / update a report |
| /tasks | GET/POST | List / create cleaning tasks |
| /tasks/:id | PUT | Update task status / submit evidence |
| /verify/:id | POST | Admin verify / request rework |
| /map/reports | GET | Map markers for reports |
| /notifications | GET | Role-based notifications |
| /audit-log | GET | Accountability history |

> Secure every endpoint with role-based access control enforced on the server, not only in the UI.

---

## 24. Current vs Planned (AI) Features

| Feature | Status |
|---|---|
| Report waste with photo + location | Planned |
| Map view of reports (new / in progress / fixed) | Planned |
| Cleaning task assignment & verification | Planned |
| Unified mobile + web identity | Planned |
| AI: Gemini reads photo & rates urgency | Bonus / Future |
| AI: Gemini spots recyclables from photo | Bonus / Future |
| AI: hotspot prediction & operational insights | Future |

---

## 25. Conclusion

NeatCity turns waste reporting into a structured, accountable process — from citizen report and field inspection to task assignment, physical cleaning, photo evidence, admin verification, and strategic monitoring. With a unified role system across mobile and web, a centralized city map, audit history, and optional AI intelligence, it gives Karachi (and later other cities) a transparent way to stay clean.

Keep the scope realistic for the hackathon: build the core reporting → assignment → cleaning → verification flow first, then add AI and map features as time allows.

**NeatCity — Smarter Cities. Cleaner Futures.**