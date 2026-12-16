# AcadSync: User Interface Output, System & Hardware and Software Specification, and User Acceptance Testing

> **Manuscript-ready working document**
>
> Project: **AcadSync – Collaborative Academic Workspace**
> Platform: Web-based Single-Page Application (Angular + Firebase)
> Firebase project: `acadsync-88ef7`
>
> **How to use this document:** Copy the relevant sections into the manuscript's Results / System Design / Appendices. Replace every `[Insert screenshot]` placeholder with the actual captured screen, update the figure number if your chapter uses a different numbering, and fill in the blank cells of the UAT tables after actual testing. Do not include real passwords or real student data in the final manuscript.

---

# PART I — USER INTERFACE OUTPUT

## 1.1 Overview of the User Interface

AcadSync is a web-based, role-based academic workspace composed of three user-facing areas: (1) the **Public Landing and Authentication area**, (2) the **Administrator Portal**, and (3) the **Student Portal**. The interface is built as a responsive Single-Page Application (SPA) using Angular standalone components. Navigation between modules is handled by the Angular Router without full page reloads, while data is synchronized in real time through Cloud Firestore.

The interface follows a consistent visual language:

- **Brand identity:** AcadSync logo, deep-blue-to-cyan accents, and clean white cards.
- **Layout:** A persistent sidebar on desktop for both portals, with a collapsible navigation rail and responsive layout for smaller screens.
- **Role separation:** Administrators and students see only the modules permitted to their role. Route guards redirect users who attempt to open a portal that does not belong to them.
- **Feedback patterns:** Inline validation messages, success/error toasts, confirmation dialogs for destructive actions (delete, unenroll, suspend), loading states, and empty states.
- **Accessibility:** Semantic headings, labeled form fields, `aria-label` attributes on icon-only buttons, visible focusable controls, and keyboard-operable dialogs where implemented.

**Navigation map (actual routed screens):**

| Route | Screen / Component | Access |
|---|---|---|
| `/` | Landing page + Login / Register / Forgot Password / Forgot Student ID dialogs | Public |
| `/admin` → `/admin/dashboard` | Admin Dashboard | Admin only |
| `/admin/directory` | Student Directory | Admin only |
| `/admin/students/:uid` | Admin Student Profile | Admin only |
| `/admin/courses` | Courses Management | Admin only |
| `/admin/subjects` | Subjects & Curriculum | Admin only |
| `/admin/settings` | Admin Settings | Admin only |
| `/student` → `/student/dashboard` | Student Dashboard | Student only |
| `/student/subjects` | Student Subjects (Enrollment) | Student only |
| `/student/tasks` | My Tasks | Student only |
| `/student/notes` | My Notes | Student only |
| `/student/notes/:id` | Note Detail / Editor | Student only |
| `/student/profile` (`/student/settings` redirects here) | Student Profile & Settings | Student only |

> **Scope note for the manuscript:** Only the screens listed above are presented as active user interface outputs. Components that exist in the source code but are not registered in the router are excluded from this inventory.

---

## 1.2 Public Landing and Authentication Screens

### Figure 1. AcadSync Landing Page (Public Home)
**Route:** `/` | **Access:** Public

**Description:** The landing page introduces AcadSync as a collaborative academic workspace. It contains a top navigation bar with the AcadSync brand, anchor links to **Features** and **Roles**, and buttons for **Sign In** and **Register**. The hero section presents the headline *"Your academic life, synchronized."*, a short description of the workspace, and primary calls to action. Below it are a Bento-grid feature overview, a step-by-step "From sign-up to a synchronized semester" workflow, and two role cards describing what administrators and students can do.

**Key UI elements:**
- Brand logo and name (top-left), anchor links: Features, Roles.
- Action buttons: **Sign In** (opens login dialog), **Register** (opens registration dialog).
- Hero section with product preview.
- Feature grid cards: Student Directory & Governance, Curriculum Mapping, Deadlines & Alerts, Progress Analytics.
- Workflow section: Create your account → Get your Student ID → Enroll and organize.
- Role-based portal cards for Admin and Student.

**Figure caption:**
> **Figure 1.** The AcadSync landing page showing the hero section, feature overview, and role-based entry points.

`[Insert screenshot of the landing page here]`

---

### Figure 2. Sign-In Dialog
**Access:** Public (opened from landing page or after account creation)

**Description:** The sign-in dialog allows both students and administrators to authenticate using a single form. The identifier field is labeled **Student ID or Email** with placeholder `10-digit ID or name@student.edu.ph`. Students may sign in with their **10-digit Student ID**, their system-generated **`@student.edu.ph` school email**, or their registered **Gmail** address. Administrators sign in with their administrator email. A password visibility toggle is provided. Secondary actions include **Forgot Password?**, **Forgot Student ID?**, **Continue with Google**, and a link to **Sign up**.

**Key UI elements:**
- Heading: "Login to your account" and instruction text.
- Field: **Student ID or Email** (text input, placeholder `10-digit ID or name@student.edu.ph`).
- Field: **Password** with show/hide (eye) toggle.
- Links: **Forgot Password?** • **Forgot Student ID?**.
- Primary button: **Sign in** (shows "Signing in..." while processing).
- Divider: "OR CONTINUE WITH STUDENT ID".
- Button: **Continue with Google** with Google icon.
- Link: "Don't have an account? Sign up".

**Figure caption:**
> **Figure 2.** The sign-in dialog accepting a 10-digit Student ID, generated school email, registered Gmail, or administrator email.

`[Insert screenshot of the sign-in dialog here]`

---

### Figure 3. Student Registration Form
**Access:** Public (opened via **Register** or **Sign up**)

**Description:** The registration dialog collects the student's identity, contact Gmail, password, and initial academic details. At successful registration, the system automatically generates a unique 10-digit Student ID and a unique school email in the format `firstname.lastname@student.edu.ph`, stores the school email on the student profile, and sends the Student ID to the student's Gmail through EmailJS. The Gmail address remains the connected contact and recovery address.

**Fields:**
- **First Name** and **Last Name** (side by side, required).
- **Gmail** (required; helper text: "Your Student ID is generated automatically and emailed here.").
- **Password** (required, minimum 6 characters, with show/hide toggle).
- **Course**, **Year Level**, **Section** (three-column row of dropdowns populated from system constants).
- Primary button: **Create account**; link back to **Log in**.
- Success feedback: toast/confirmation after account creation indicating the Student ID was emailed and showing the generated student email.

**Validation messages:** Required-field warnings, Gmail format validation, duplicate Gmail detection, and weak-password validation are shown inline.

**Figure caption:**
> **Figure 3.** The student registration form with Gmail contact, password, and academic details.

`[Insert screenshot of the registration form here]`

---

### Figure 4. Password Reset Dialog
**Access:** Public (opened via **Forgot Password?** on the sign-in dialog)

**Description:** Allows a user to request a password-reset email. The user may enter their Gmail, generated `@student.edu.ph` school email, or 10-digit Student ID. The system resolves the identifier to the student's real email account (the registered Gmail) and sends the password-reset link there.

**Key UI elements:**
- Heading: **Reset password**.
- Instruction text explaining that a reset link will be sent to the email account.
- **Gmail or Student ID** input (placeholder `you@gmail.com or 10-digit Student ID`).
- Button: **Send reset email** ("Sending..." while busy).
- Success/error message area (the success message states the email address that received the reset link) and a **← Back to sign in** link.

**Figure caption:**
> **Figure 4.** The password reset dialog.

`[Insert screenshot here]`

---

### Figure 5. Find Student ID Dialog
**Access:** Public (opened via **Forgot Student ID?** on the sign-in dialog)

**Description:** Allows a student who forgot their Student ID to recover it by entering either the registered Gmail or the generated `@student.edu.ph` school email. The system looks up the hashed lookup record and emails the Student ID to the student's connected Gmail address.

**Key UI elements:**
- Heading: **Find your Student ID**.
- Instruction text: "Enter your Gmail or @student.edu.ph email and we'll email your Student ID to your Gmail."
- Field: **Gmail or Student Email** (placeholder `you@gmail.com or name@student.edu.ph`).
- Button: **Email my Student ID** ("Sending..." while busy).
- Error messages for invalid format, unknown account, or email delivery failure.
- **← Back to sign in** link.

**Figure caption:**
> **Figure 5.** The Student ID recovery dialog accepting a Gmail or generated school email.

`[Insert screenshot here]`

---

### Figure 6. Account Created Confirmation (Google Sign-Up)
**Access:** Automatic after a new user completes Google registration

**Description:** After a new user signs in with Google and completes the profile requirement, the system displays a confirmation panel showing the generated Student ID and confirming that the ID was emailed to the Google/Gmail address. A **Continue to dashboard** button routes the student to the student portal.

**Key UI elements:**
- Heading: **Account created**.
- Welcome message: "Welcome to AcadSync! We generated your Student ID and linked it to your Google account."
- Highlighted ID card: "Your Student ID" + generated 10-digit ID.
- Delivery status message (successful email sent, or an error notice if delivery failed).
- Primary button: **Continue to dashboard**.

**Figure caption:**
> **Figure 6.** The account-created confirmation showing the generated Student ID for Google sign-up.

`[Insert screenshot here]`

---

### Figure 7. Connect Google Account Dialog
**Access:** Automatic when the signed-in Google Gmail is already linked to an existing Student ID/password account

**Description:** This dialog prompts the user to enter their existing account password once in order to connect the Google sign-in method to the existing student account. After linking, **Continue with Google** signs the student in directly.

**Key UI elements:**
- Heading: **Connect your Google account**.
- Message showing the Gmail address and linked Student ID.
- **Password** input.
- Button: **Connect Google & sign in**.
- **← Back to sign in** link.

**Figure caption:**
> **Figure 7.** The dialog for connecting an existing student account to Google Sign-In.

`[Insert screenshot here]`

---

### Figure 8. Complete Profile Dialog (New Google Users)
**Access:** Automatic when a new Google account signs in for the first time

**Description:** New Google users must supply their full name and academic details before the system creates the student profile, generates the Student ID and `@student.edu.ph` email, and sends the ID to their Gmail.

**Key UI elements:**
- Heading: **Complete your profile**.
- **Full Name** input.
- **Course** and **Year Level** dropdowns.
- **Section** dropdown.
- Button: **Complete registration** ("Saving..." while busy).

**Figure caption:**
> **Figure 8.** The profile-completion dialog for first-time Google users.

`[Insert screenshot here]`

---

## 1.3 Administrator Portal Screens

### Figure 9. Admin Portal Dashboard
**Route:** `/admin/dashboard` | **Access:** Administrator

**Description:** The administrator's landing workspace after signing in. It summarizes student registration, course offerings, and Student ID generation through KPI cards and graphical analytics. It also provides quick actions, recent system activity, alerts, and a preview list of registered students.

**Key UI elements:**
- **KPI cards:** Total Registered Students, Active Courses, Total Student IDs Generated.
- **Analytics panels:**
  - *Students by course* — donut chart with legend and percentage share.
  - *Students by year level* — horizontal bar chart with counts and share.
  - *Monthly registration trend* — six-month column chart with "this month" count.
- **Quick actions:** Register New Student, Generate Student ID (shows number of students without an ID), Manage Courses.
- **Recent activities** feed and **System alerts** panel.
- **Registered students** preview table with Course and Year level filters, a Reset button, and rows that open the student profile.
- Sidebar navigation: Dashboard, Student Directory, Courses, Subjects & Curriculum, Admin Settings; top bar with notification bell, refresh, and account menu.

**Figure caption:**
> **Figure 9.** The Administrator Dashboard showing key statistics, analytics, quick actions, and the registered-students preview.

`[Insert screenshot here]`

---

### Figure 10. Register New Student Modal
**Access:** Admin Dashboard → Quick actions → **Register New Student**

**Description:** Lets an administrator create a student account directly. The modal collects the student's name, Gmail, course, year level, section, and a temporary password. On submission, the system creates the account, generates a unique Student ID and `@student.edu.ph` email, emails the Student ID to the Gmail address, and displays a result dialog containing the generated credentials to share with the student.

**Key UI elements:**
- Modal heading: **Register new student** and explanatory subtitle.
- Fields: **First name**, **Last name**, **Gmail address**, **Course**, **Year level**, **Section**, **Temporary password** with **Regenerate** button.
- Informational note about automatic Student ID generation and email delivery.
- Buttons: **Cancel**, **Register student**.
- Result dialog after creation with generated Student ID and temporary password, plus copy buttons.

**Figure caption:**
> **Figure 10.** The Register New Student modal and generated-credentials result dialog.

`[Insert screenshot here]`

---

### Figure 11. Generate Student ID Modal and Result Dialog
**Access:** Admin Dashboard → Quick actions → **Generate Student ID**

**Description:** Displays students who do not yet have a Student ID and lets the administrator generate one. The generated ID is shown in a result dialog with a copy button.

**Key UI elements:**
- Modal heading: **Generate Student ID**.
- List/count of students without a Student ID.
- Generate action per student.
- Result dialog with generated Student ID and copy control.

**Figure caption:**
> **Figure 11.** The Generate Student ID modal and result dialog.

`[Insert screenshot here]`

---

### Figure 12. Student Directory
**Route:** `/admin/directory` | **Access:** Administrator

**Description:** A searchable, filterable directory of all registered student accounts. Rows are organized by the last three digits of the Student ID and clicking a row opens a student detail modal.

**Key UI elements:**
- **Search student** field (placeholder: "Search by name, Student ID, email, course, year or section...").
- Filters: **Course**, **Year Level**, **Section**, **Status** (All Accounts, Suspended Accounts, Not Suspended).
- Refresh button; result count ("X of Y shown").
- Table columns: **Student** (avatar/photo, name, ID tail, full Student ID, Gmail), **Program** (course, year level, section), **Account** status pill (Suspended / Not suspended), **Details** chevron.
- Empty state when no rows match.
- Student detail modal showing Student ID, Gmail, Course, Year Level, Section, Joined date, suspension reason (if suspended), and actions: **Open full profile**, **Suspend** / **Lift suspension**, **Delete account**.

**Figure caption:**
> **Figure 12.** The Student Directory with search, course/year/section/status filters, and the student detail modal.

`[Insert screenshot here]`

---

### Figure 13. Suspend, Lift Suspension, and Delete Account Dialogs
**Access:** Student Directory row → detail modal, or Admin Student Profile → action buttons

**Description:** These confirmation dialogs support account governance. Suspension requires a written reason (minimum 10 characters) that becomes visible to the student at login. Lifting suspension restores the student's active status. Deleting an account requires explicit confirmation.

**Key UI elements:**
- **Suspend Student** dialog: suspension reason textarea (minimum 10 characters), **Cancel**, **Suspend Student**.
- **Lift Suspension** dialog: confirmation text, **Cancel**, **Lift Suspension**.
- **Delete Student Account** dialog: warning text, **Cancel**, **Delete Account**.

**Figure caption:**
> **Figure 13.** The account-governance dialogs for suspending, lifting suspension, and deleting a student account.

`[Insert screenshot here]`

---

### Figure 14. Admin Student Profile and Edit Academic Details Modal
**Route:** `/admin/students/:uid` | **Access:** Administrator

**Description:** Displays a complete view of one student's account. The header shows avatar/photo, name, Student ID, course, year level, section, Gmail, account status, and join date. The main content is divided into **Personal Information**, **Progress Overview**, **Tasks**, and **Notes**. Administrators can edit the student's academic details through a dedicated modal, and can suspend, lift suspension, or delete the account.

**Key UI elements:**
- Profile header with status chip (e.g., Approved / Suspended) and member-since label.
- **Personal Information** panel: Student ID, Course, Year Level, Section, Role, Student Email (if generated), Joined date; suspension reason block if applicable.
- Action buttons: **Edit academic details**, **Suspend** or **Lift Suspension**, **Delete account**.
- **Progress Overview** panel.
- **Tasks** list with count pill.
- **Notes** list with count pill.
- **Edit Academic Details** modal: **Course**, **Year Level**, **Section** dropdowns; **Cancel** and **Save Changes**.
- Success dialog after saving changes.

**Figure caption:**
> **Figure 14.** The Admin Student Profile, showing student information and the Edit Academic Details modal.

`[Insert screenshot here]`

---

### Figure 15. Admin Courses Management
**Route:** `/admin/courses` | **Access:** Administrator

**Description:** Allows the administrator to maintain the list of course offerings. The left panel contains the **Add New Course** form; the right panel contains the searchable course list rendered as cards. Each card has an options menu for editing or deleting, and clicking the card header opens a course detail modal listing enrolled students.

**Key UI elements:**
- **Add New Course** form: **Course Name**, **Description** (optional), **Theme Color** swatches, **Add Course** button; error message area.
- **Course list**: result count, search field ("Search courses..."), refresh button.
- Course cards: icon, course name, description, per-year-level count pills, options menu (**Edit**, **Delete**).
- Empty states: "No courses yet." with **Add starter courses** button; "No courses match your search."
- Course detail modal: course name, enrolled student count, student list.
- Edit Course modal and Delete Course confirmation dialog.

**Figure caption:**
> **Figure 15.** The Courses Management screen with the Add New Course form, searchable course cards, and course detail modal.

`[Insert screenshot here]`

---

### Figure 16. Admin Subjects & Curriculum
**Route:** `/admin/subjects` | **Access:** Administrator

**Description:** Lets the administrator build and maintain the curriculum. A left rail lists courses with subject counts. The main panel shows the selected course, filter controls (year level and semester), subject groupings, search, and actions to add, edit, or delete subjects. Subjects can be added individually or in bulk by semester.

**Key UI elements:**
- Left rail: **Courses** with subject-count badges and a course picker dropdown.
- Header: selected course name, total subjects, counts for 1st Semester and 2nd Semester, **+ Add Subject** button.
- Toolbar filters: **Year level** picker (All, 1st Year, etc.), **Semester** picker (All, 1st Semester, 2nd Semester), and **Search code or name…** field.
- Grouped subject list with subject code, name, description, year/semester metadata, and an actions menu (**Edit**, **Delete**).
- **Add Subjects by Semester** section (course, year level, semester, row entries for subject code/name and optional description).
- **Edit Subject** modal: Subject Code, Subject Name, Year Level, Semester, Description.
- **Delete subject?** confirmation dialog.

**Figure caption:**
> **Figure 16.** The Subjects & Curriculum screen with course rail, year/semester filters, and subject management.

`[Insert screenshot here]`

---

### Figure 17. Admin Settings
**Route:** `/admin/settings` | **Access:** Administrator

**Description:** Allows the administrator to manage the administrator profile and account security. It contains a profile header with photo upload, a **Profile** form (display name and title), **Account Info**, and a **Change Password** form with show/hide toggles. A "Profile saved" confirmation dialog appears after saving.

**Key UI elements:**
- Profile photo upload button with file picker.
- Administrator name heading.
- **Profile** panel: **Display Name**, **Title** (placeholder "Platform Administrator"), **Save Settings**.
- **Account Info** panel.
- **Change Password** panel: **Current Password**, **New Password**, **Confirm New Password**, show/hide buttons, **Update Password**.
- **Profile saved** confirmation dialog with **Done** button.

**Figure caption:**
> **Figure 17.** The Admin Settings screen showing profile details, account information, and password change controls.

`[Insert screenshot here]`

---

## 1.4 Student Portal Screens

### Figure 18. Student Dashboard
**Route:** `/student/dashboard` | **Access:** Student

**Description:** The student's personalized academic overview. It greets the student by first name and summarizes enrolled subjects, task completion, pending work, and overdue work. It also displays progress analytics, an interactive calendar, deadline alerts, and recent notes.

**Key UI elements:**
- Greeting: "Welcome back, [First Name]" with hero-completion summary ("% completed", pending task count).
- **Statistic cards:** Subjects ("Enrolled this semester"), Completed tasks, Pending tasks, Overdue (highlighted when overdue count is greater than zero).
- **Progress Analytics** panel with overall donut chart and per-subject progress bars.
- **Calendar** panel with previous/next month buttons, "Back to today" month button, day grid, and highlight-category legend.
- **Recent notes** panel.
- Sidebar navigation: Dashboard, Subjects, My Tasks, My Notes, Profile & Settings; top bar with deadline/notification bell, refresh, and account menu.

**Figure caption:**
> **Figure 18.** The Student Dashboard showing academic statistics, progress analytics, calendar, and recent notes.

`[Insert screenshot here]`

---

### Figure 19. Student Subjects (Enrollment)
**Route:** `/student/subjects` | **Access:** Student

**Description:** Lists the subjects mapped to the student's course and year level for the selected semester. Each subject card shows its code, name, description, year/semester, and an enrollment status badge. Students can enroll in or unenroll from a subject directly. Clicking an enrolled subject opens its tasks in **My Tasks**.

**Key UI elements:**
- Header: **Subjects**, short description, enrollment count ("X of Y enrolled"), **Semester** selector (1st Semester / 2nd Semester).
- Subject cards: subject code, **Enrolled** / **Not enrolled** badge, subject name, description, metadata, and **Enroll** / **Unenroll** button.
- **Unenroll from [CODE]?** confirmation dialog with **Cancel** and **Unenroll**.
- **Something went wrong** error dialog when an operation fails.
- Empty/loading states.

**Figure caption:**
> **Figure 19.** The Student Subjects screen with semester selector, enrollment status badges, and enroll/unenroll controls.

`[Insert screenshot here]`

---

### Figure 20. Student My Tasks
**Route:** `/student/tasks` | **Access:** Student

**Description:** A task manager for coursework. Tasks are grouped by urgency and status, and can be filtered by subject or searched by title. Students can add, edit, complete, and delete tasks.

**Key UI elements:**
- Page header **My Tasks** with add button (**+ Add Task**).
- Subject filter dropdown (all subjects or a specific subject) and task search field ("Search tasks...").
- Grouped sections: **Overdue**, **Next 48 hours**, **Later**, **Completed**.
- Task rows: completion checkbox, title, subject badge, due date, and overflow menu (**Edit**, **Delete**).
- **Add a task / Edit task** modal: **Task title** (required), **Subject** (required), **Due date** (required), **Notes** (optional), **Cancel**, **Add Task / Save changes**.
- **Delete this task?** confirmation dialog with **Cancel** and **Delete task**.
- Empty states for no tasks / no matching tasks.

**Figure caption:**
> **Figure 20.** The My Tasks screen showing grouped deadlines, subject filtering, and the Add Task modal.

`[Insert screenshot here]`

---

### Figure 21. Student My Notes
**Route:** `/student/notes` | **Access:** Student

**Description:** A personal note library where students can capture and organize review notes by subject and module. Notes are searchable and filterable, and open in a dedicated note detail page for reading and editing.

**Key UI elements:**
- Header: **My Notes** with a **+ New note** (hero-add) button.
- Search field ("Search notes by title, content, or module...").
- Subject filter dropdown (All subjects or a specific subject).
- Note cards showing note title, module tag, subject, and a content preview.
- **Capture a thought** add-note modal: **Subject**, **Module tag** (placeholder "Module 1"), **Title**, **Content**, **Cancel**, **Add note**.
- Validation alert dialog: **Complete the note details** with **Got it**.
- Empty states: "No matching notes" and "Your library is empty" with **Create your first note**.

**Figure caption:**
> **Figure 21.** The My Notes library with search, subject filter, note cards, and the add-note modal.

`[Insert screenshot here]`

---

### Figure 22. Note Detail / Editor
**Route:** `/student/notes/:id` | **Access:** Student (own notes)

**Description:** Displays the full content of a selected note along with its subject, module tag, and timestamps. From this page, the student can edit or delete the note. A "More in [Subject]" panel lists other notes from the same subject.

**Key UI elements:**
- Note header: note title, subject, module tag, and metadata.
- Action buttons: **Edit note**, **Delete**.
- Note content area.
- **Note details** side panel and **More in [Subject Code]** related notes panel.
- **Edit note** modal: **Subject**, **Module tag**, **Title**, **Content**, **Cancel**, **Save changes**.
- **Delete note?** confirmation dialog with **Cancel** and **Delete note**.
- **Note not found** empty state if the note does not exist or is inaccessible.

**Figure caption:**
> **Figure 22.** The Note Detail page with edit and delete actions and the Edit Note modal.

`[Insert screenshot here]`

---

### Figure 23. Student Profile & Settings
**Route:** `/student/profile` (`/student/settings` redirects here) | **Access:** Student

**Description:** Lets the student update personal and account settings. The student may edit the display name and upload a profile photo. Course, Year Level, and Section are displayed as **read-only/disabled** fields because only administrators may change academic details. Account Info displays the Student ID, generated Student Email, and connected Gmail, along with course, year/section, semester, and any suspension reason. A Change Password panel is also provided.

**Key UI elements:**
- Profile photo upload button and current photo/initials.
- Student name heading.
- **Personal Information** panel: Display Name (editable), Course (disabled), Year Level (disabled), Section (disabled), **Save Changes**.
- **Account Info** panel: **Student ID**, **Student Email** (`name@student.edu.ph`), **Gmail**, Course, Year / Section, Semester, and suspension reason (if suspended).
- **Change Password** panel: Current Password, New Password, Confirm New Password, show/hide toggles, **Update Password**.
- **Profile saved** confirmation dialog with **Done**.

**Figure caption:**
> **Figure 23.** The Student Profile & Settings screen showing read-only academic fields and account information with Student ID, Student Email, and Gmail.

`[Insert screenshot here]`

---

### Figure 24. Responsive / Mobile View
**Access:** All screens on smaller viewports

**Description:** On tablet and mobile widths, the sidebar collapses and the content stacks vertically. Authentication dialogs become full-screen or single-column, tables scroll horizontally, and cards reflow into a single column. The interface remains usable for the core student and administrator tasks.

**Figure caption:**
> **Figure 24.** Responsive display of the AcadSync interface on a mobile viewport.

`[Insert screenshot of mobile view here]`

---

## 1.5 Summary of User Interface Outputs

| # | Screen | Route / Trigger | Role | Primary Function |
|---|---|---|---|---|
| 1 | Landing Page | `/` | Public | Product introduction and entry to Sign In / Register |
| 2 | Sign-In Dialog | Landing → Sign In | Public | Authenticate via Student ID, school email, Gmail, or admin email; Google sign-in |
| 3 | Registration Form | Landing → Register | Public | Create student account; generate Student ID and `@student.edu.ph` email |
| 4 | Password Reset | Sign-In → Forgot Password? | Public | Send password reset email |
| 5 | Find Student ID | Sign-In → Forgot Student ID? | Public | Email Student ID using Gmail or school email lookup |
| 6 | Account Created | After Google registration | Student | Show generated Student ID and email-sent status |
| 7 | Connect Google Account | Google sign-in with existing linked account | Student | Link Google sign-in to an existing student account |
| 8 | Complete Profile | First Google sign-in | Student | Collect name and academic details for Google registration |
| 9 | Admin Dashboard | `/admin/dashboard` | Admin | Statistics, analytics, quick actions, activities, alerts, student preview |
| 10 | Register New Student | Admin Dashboard quick action | Admin | Create student account and generate credentials |
| 11 | Generate Student ID | Admin Dashboard quick action | Admin | Assign a Student ID to students without one |
| 12 | Student Directory | `/admin/directory` | Admin | Search/filter accounts; open student detail |
| 13 | Suspend / Lift / Delete Dialogs | Directory / Student Profile | Admin | Account governance and confirmation |
| 14 | Admin Student Profile | `/admin/students/:uid` | Admin | View student information, progress, tasks, notes; edit academic details |
| 15 | Courses | `/admin/courses` | Admin | Add, search, edit, delete, and view courses |
| 16 | Subjects & Curriculum | `/admin/subjects` | Admin | Manage subjects by course, year level, and semester |
| 17 | Admin Settings | `/admin/settings` | Admin | Update admin profile and password |
| 18 | Student Dashboard | `/student/dashboard` | Student | Academic overview, analytics, calendar, notes, alerts |
| 19 | Subjects | `/student/subjects` | Student | View subjects per semester; enroll/unenroll |
| 20 | My Tasks | `/student/tasks` | Student | Manage tasks by urgency and subject |
| 21 | My Notes | `/student/notes` | Student | Search/filter notes; create notes |
| 22 | Note Detail / Editor | `/student/notes/:id` | Student | Read, edit, and delete a note |
| 23 | Profile & Settings | `/student/profile` | Student | Update display name/photo/password; view account info; read-only academic details |
| 24 | Responsive View | Various | All | Usability on tablet/mobile viewports |

---

# PART II — SYSTEM & HARDWARE AND SOFTWARE SPECIFICATION

## 2.1 System Overview and Architecture

AcadSync is a cloud-hosted, web-based client–server application. The **presentation layer** is an Angular single-page application running in the user's browser. The **application services layer** consists of Firebase managed services: Firebase Authentication for identity, Cloud Firestore for real-time document data, Cloud Storage for profile images, and Cloud Functions for privileged server-side operations. **EmailJS** is used from the browser to deliver the generated Student ID and account notification emails to the student's Gmail address. No dedicated physical server is required; all backend services are hosted in Google's Firebase cloud and accessed over HTTPS.

**Architectural flow:**

1. The Angular SPA loads in the browser and initializes Firebase (Auth, Firestore with persistent local cache, Storage, Functions in `us-central1`).
2. Users register or sign in through Firebase Authentication. Student logins accept a 10-digit Student ID, generated `@student.edu.ph` school email, or registered Gmail; administrator logins use the administrator email.
3. Hashed lookup documents in `studentLookups` map Student ID / Gmail / school email to the corresponding Firebase Authentication email and profile.
4. Student records are stored in Cloud Firestore (`users` collection). Academic fields (`course`, `yearLevel`, `section`) are writable only by administrators, enforced both in the UI and in Firestore security rules.
5. Students enroll in subjects, manage tasks, and write notes; these records are tied to the student's UID and protected by security rules.
6. A callable Cloud Function (`adminSetStudentPassword`, region `us-central1`) permits an administrator to set a student's password using the Firebase Admin SDK after verifying the caller's admin role.
7. EmailJS sends the Student ID email to the student's Gmail address.

## 2.2 Core Functional Modules

| Module | Main Capabilities | Technology / Data Store |
|---|---|---|
| Public Landing & Authentication | Landing page, registration, login (Student ID / school email / Gmail / admin email), Google Sign-In, password reset, Student ID recovery | Angular, Firebase Authentication, Firestore (`users`, `studentLookups`) |
| Student ID & School Email Generation | Generates unique 10-digit Student ID and `firstname.lastname@student.edu.ph`; emails ID to Gmail | Angular services, Firestore lookups, EmailJS |
| Admin Dashboard | KPI cards, course/year analytics, monthly registration trend, quick actions, recent activities, alerts, student preview | Angular, Firestore real-time reads |
| Student Directory & Governance | Search/filter students, view details, suspend with reason, lift suspension, delete account | Angular, Firestore security rules |
| Student Profile Management (Admin) | View student info, progress, tasks, notes; edit course/year/section; account actions | Angular, Firestore |
| Courses Management | Add/edit/delete/search courses, theme colors, course detail with student counts | Firestore (`courses`) |
| Subjects & Curriculum | Add/edit/delete/search subjects by course, year level, and semester; bulk add by semester | Firestore (`subjects`) |
| Student Dashboard | Subject/task statistics, progress analytics, calendar, deadline alerts, recent notes | Angular, Firestore (`tasks`, `enrollments`, `calendarHighlights`, `notes`) |
| Student Subjects | View subjects per semester, enroll/unenroll, open subject tasks | Firestore (`subjects`, `enrollments`) |
| My Tasks | Add, edit, complete, delete, search, filter tasks grouped by urgency | Firestore (`tasks`) |
| My Notes & Note Editor | Create, view, edit, delete, search, and filter notes; related notes | Firestore (`notes`) |
| Profile & Settings | Edit display name/photo; view Student ID, school email, Gmail; read-only academic fields; change password | Firebase Auth, Firestore, Storage |
| Account Notifications & Email | Student ID email delivery via EmailJS, Firebase password-reset email delivery to the student's registered Gmail, in-app notifications | EmailJS, Firebase Auth, Firestore |
| Server-side Administration | Admin-only password setting for student accounts | Cloud Functions (Node.js 22, `us-central1`), Firebase Admin SDK |

## 2.3 Hardware Specifications

### 2.3.1 Development and Deployment Hardware

| Component | Minimum | Recommended |
|---|---|---|
| Processor | Dual-core Intel Core i3 / AMD Ryzen 3 or equivalent, 2.0 GHz | Quad-core Intel Core i5 / AMD Ryzen 5 or higher, 2.5 GHz+ |
| Memory (RAM) | 4 GB | 8 GB or higher |
| Storage | 5 GB free disk space (project, Node modules, build output) | 20 GB free SSD space |
| Display | 1366 × 768 resolution | 1920 × 1080 resolution or higher |
| Network | Stable broadband internet connection (for npm, Firebase CLI, deployment, cloud services) | 10 Mbps or faster dedicated connection |
| Input Devices | Keyboard and mouse/trackpad | Keyboard, mouse, optional second monitor |
| Operating System | Windows 10/11 (64-bit), macOS 12+, or Linux | Windows 11 (64-bit) or macOS/Linux equivalent |

### 2.3.2 Client / End-User Hardware

| Component | Minimum | Recommended |
|---|---|---|
| Device | Desktop, laptop, tablet, or smartphone with a modern web browser | Laptop or desktop with 1080p display |
| Processor | Dual-core 1.5 GHz or better | Quad-core 2.0 GHz or better |
| Memory (RAM) | 4 GB | 8 GB or higher |
| Storage | No dedicated disk requirement (browser cache/storage for offline Firestore cache) | At least 200 MB available browser storage |
| Display | 1024 × 768 or responsive mobile viewport (≥ 360 px width) | 1366 × 768 or higher |
| Network | 3 Mbps stable internet connection | 10 Mbps or faster |
| Audio/Video | Not required | Webcam only if profile photo capture is done via camera (photo upload from file is used) |

### 2.3.3 Server / Cloud Infrastructure

AcadSync does not maintain a dedicated on-premise server. Backend compute and data are provided by Firebase/Google Cloud:

| Environment | Specification |
|---|---|
| Hosting / Cloud Platform | Firebase (Google Cloud project `acadsync-88ef7`) |
| Authentication | Firebase Authentication (email/password and Google sign-in providers) |
| Database | Cloud Firestore (document database; client uses persistent local cache with multi-tab manager) |
| File Storage | Firebase Cloud Storage (profile images) |
| Serverless Compute | Firebase Cloud Functions (2nd generation), region `us-central1`, Node.js 22 runtime |
| Email Delivery | EmailJS cloud service (browser-based sending with service ID, template ID, and public key) |
| Transport Security | HTTPS/TLS for all client–cloud communication |
| Client Offline Capability | Firestore persistent local cache allows queued writes/read replay after temporary disconnection |

> **Note on deployment:** The Angular application can be served locally during development (`ng serve`, `http://localhost:4200`) or deployed to any static HTTPS host / Firebase Hosting. The deployed environment must have its domain authorized in Firebase Authentication settings and the production environment configuration.

## 2.4 Software Specifications

### 2.4.1 Frontend Stack and Dependencies

| Software / Library | Version / Configuration | Purpose |
|---|---|---|
| Angular (core, common, compiler, forms, platform-browser, router) | `^22.3.0` | SPA framework, routing, forms, components |
| TypeScript | `~6.0.2` | Application programming language |
| RxJS | `~7.8.0` | Reactive programming / async handling |
| Angular CLI / Angular Build | `22.3.0` (`^22.3.0`) | Build, serve, and project tooling |
| Node.js | v24.20.0 in the development environment; Node.js 22 LTS or later recommended for Angular 22 build | Runtime for Angular CLI and build tooling |
| npm | `11.19.0` (package manager declared in `package.json`) | Dependency management |
| HTML5 / CSS3 / SCSS | Global styles in `src/styles.scss` plus component styles | Structure, styling, responsive design |
| Prettier | `^3.8.1` (dev dependency) | Code formatting |

### 2.4.2 Backend and Cloud Services

| Software / Service | Version | Purpose |
|---|---|---|
| Firebase JavaScript SDK | `^13.4.0` | Client integration with Auth, Firestore, Storage, Functions |
| Firebase Admin SDK | `^14.5.1` (Cloud Functions) | Server-side privileged account operations |
| Firebase Functions SDK | `^7.4.0` | Defining callable Cloud Functions (2nd gen) |
| Cloud Functions runtime | Node.js 22 | Serverless execution (`adminSetStudentPassword`, `us-central1`) |
| Firebase CLI / tools | Latest available via `npx firebase` | Rules deployment, functions deployment, project management |
| EmailJS | Cloud service (service ID, template ID, public key configured in environment) | Sends generated Student ID emails to Gmail |
| Firebase Authentication | Managed service | Email/password, Google Sign-In, password reset |
| Cloud Firestore | Managed service | Real-time database with security rules |
| Firebase Cloud Storage | Managed service | Profile photo storage |
| Firebase Security Rules | `firestore.rules`, `storage.rules` | Role-based and record-level access control |

### 2.4.3 Client Software / Browser Requirements

| Requirement | Specification |
|---|---|
| Operating System | Windows 10/11, macOS 12+, Linux, Android 10+, iOS 15+ (any OS with a supported modern browser) |
| Web Browser | Latest or previous major version of Google Chrome, Microsoft Edge, Mozilla Firefox, or Apple Safari |
| Browser Features | JavaScript enabled, cookies/localStorage and IndexedDB enabled, TLS 1.2+ support |
| Internet Connection | Required for authentication and cloud sync; Firestore persistent cache supports intermittent connectivity |
| Screen Resolution | Minimum 1024 × 768; mobile-responsive from 360 px width |
| Additional Software | None required for end users (PDF reader/email client needed only to view/send email externally) |

### 2.4.4 Development and Testing Tools

| Tool | Purpose |
|---|---|
| Visual Studio Code or equivalent code editor | Source code development |
| Git | Version control |
| Firebase CLI | Deploying Firestore rules, Storage rules, and Cloud Functions |
| Angular CLI (`ng serve`, `ng build`) | Local development server and build verification |
| Google Chrome / Edge DevTools | UI testing, responsive viewport checks, console/network inspection |
| EmailJS dashboard | Email template and service configuration |
| Firebase Console | Authentication users, Firestore data, Storage, Functions logs, and project settings |

### 2.4.5 Network and Security Requirements

- HTTPS is required for production use (Firebase Auth authorized domains, secure cookies/redirects, Google Sign-In).
- Admin and student routes are protected by Angular route guards (`adminGuard`, `studentGuard`); unauthenticated users are redirected to the public landing page.
- Firestore security rules enforce role-based access:
  - Only administrators can modify `course`, `yearLevel`, and `section` on student profiles; students can update only permitted fields of their own profile.
  - Students can read/update/delete only their own tasks, notes, enrollments, and calendar highlights; administrators can read and manage these records.
  - Students cannot enumerate the `studentLookups` or `adminLookups` collections; lookups use hashed document keys.
  - Only administrators can create/update courses, subjects, and lookup records (with signed-in lookup creation as configured).
- The callable Cloud Function verifies that the caller is an administrator and the target account is a student before setting a password.
- Password rules: minimum 6 characters for client-side registration/change-password flows (the Cloud Function enforces 8–128 characters for admin-set passwords).
- Profile images are stored in Cloud Storage subject to `storage.rules`: signed-in users may read profile images, while only the owner may upload/delete an image under `profiles/{uid}/`, limited to image files smaller than 2 MB.

## 2.5 Minimum System Configuration Summary

| Category | Minimum Requirement | Recommended Requirement |
|---|---|---|
| Device | Dual-core CPU, 4 GB RAM | Quad-core CPU, 8 GB RAM |
| Storage | 5 GB free (development); browser cache for clients | 20 GB free SSD (development); modern browser storage |
| Display | 1366 × 768 (development) / responsive 360 px+ (client) | 1920 × 1080 |
| OS | Windows 10/11 64-bit, macOS 12+, Linux, Android 10+, iOS 15+ | Windows 11 64-bit or latest macOS/Linux |
| Runtime (dev/build) | Node.js 22 LTS or later, npm | Node.js 24.x and npm 11.x (as tested) |
| Framework / Libraries | Angular 22.3, TypeScript 6.0, RxJS 7.8, Firebase 13.4 | Versions pinned in `package.json` |
| Database / Backend | Firebase project (Auth, Firestore, Storage, Functions) | Production Firebase project with deployed rules and functions |
| Network | 3 Mbps stable connection | 10 Mbps or faster |
| Browser | Latest Chrome, Edge, Firefox, or Safari | Latest Google Chrome / Microsoft Edge |

---

# PART III — USER ACCEPTANCE TESTING (UAT)

## 3.1 Purpose and Objectives

User Acceptance Testing (UAT) validates that AcadSync meets the functional requirements and is acceptable for use by its intended users (administrators and students). Specifically, UAT aims to determine whether:

1. Public pages, registration, login, Student ID recovery, and password reset work as expected.
2. Administrators can effectively manage student accounts, academic details, courses, subjects, and settings.
3. Students can manage subjects, tasks, notes, and their profile/settings, including signing in with a Student ID or generated `@student.edu.ph` email.
4. Role-based access control and security rules prevent unauthorized access or modification of academic details and student records.
5. The interface is usable, responsive, reliable, and acceptable to end users.

## 3.2 Scope of UAT

**In scope (active routed features):**
- Public landing page and authentication dialogs (login, registration, Google sign-in, complete profile, connect Google, password reset, find Student ID).
- Admin Portal: Dashboard, Student Directory, Admin Student Profile (including edit academic details, suspend, lift, delete), Courses, Subjects & Curriculum, Admin Settings.
- Student Portal: Dashboard, Subjects (enroll/unenroll), My Tasks, My Notes, Note Detail/Editor, Profile & Settings.
- Security: route guards, Firestore rule behavior for ownership and admin-only academic fields.
- Non-functional checks: responsiveness, browser compatibility, basic performance, and error handling.

**Out of scope:**
- Components defined in the source code but not registered in the application router (not presented as active UI).
- External Gmail/Google/EmailJS service outages or third-party account recovery policy.
- Native mobile applications (AcadSync is a responsive web application).
- Hardware or network provisioning outside the specified environment.

## 3.3 UAT Participants

| Role in UAT | Description / Responsibilities |
|---|---|
| Student Researcher / QA Facilitator | Prepares test environment and accounts, briefs testers, facilitates test sessions, records results, consolidates defects and evaluation ratings. |
| Student Testers (at least 5–10 recommended) | Execute student-side test cases, evaluate usability and functionality of the Student Portal and public authentication flows. |
| Administrator / Faculty Tester (at least 1–2) | Executes administrator-side test cases, evaluates admin modules, verifies governance and academic-detail controls. |
| IT / Technical Evaluator (optional) | Reviews security-rule tests, browser compatibility, responsiveness, and technical quality. |
| Research Adviser / Instructor | Reviews UAT results and signs the acceptance certificate. |

## 3.4 UAT Environment and Test Data

| Item | Specification |
|---|---|
| Application under test | AcadSync SPA (development build or deployed build) |
| Access URL | Local development: `http://localhost:4200`; deployed URL: `[insert deployed URL]` |
| Firebase project | `acadsync-88ef7` (Authentication, Firestore, Storage, Functions in `us-central1`) |
| Test devices | At least one desktop/laptop (1366 × 768 or 1920 × 1080) and one mobile viewport or smartphone |
| Browsers | Latest Google Chrome and Microsoft Edge (plus Firefox/Safari compatibility check where available) |
| Network | Stable internet connection; email account accessible for verification |
| Test accounts | Dedicated administrator account, dedicated Gmail test accounts for students, a dedicated Google account for Google sign-in tests, and separate student accounts for ownership/access-control tests. **Use researcher-provided test credentials; keep passwords in a separate secured sheet and do not print them in the manuscript.** |
| Email verification | Gmail inbox or a dedicated test inbox accessible during testing to verify Student ID delivery |
| Test data | Sample courses (e.g., BS Information Technology, BS Computer Science), sample subjects, tasks, and notes created solely for testing; no real student records |

**Recommended test data setup before execution:**
1. Confirm at least one administrator account can sign in and open `/admin/dashboard`.
2. Confirm sample courses exist (or add them through Courses).
3. Confirm each course has sample subjects mapped to year levels and both semesters.
4. Prepare two student test accounts (Student A and Student B) and one suspended student account.
5. Confirm `[insert test admin email]` is configured as the administrator login for the environment under test.

## 3.5 UAT Procedure

1. **Planning and briefing:** Explain the test objectives, test cases, and evaluation form to the participants. Emphasize that they are evaluating the system, not being graded.
2. **Environment verification:** Verify internet access, browser versions, test accounts, and that the Angular app and Firebase services are running.
3. **Execution:** Each tester executes the assigned test cases in the given order. For each case, the tester follows the steps, compares the actual result with the expected result, records the actual result, and marks the status as **Pass** or **Fail**.
4. **Defect reporting:** For every failed case, record a defect in the Defect Report Log with steps to reproduce, screen/module, and severity. Retest after fixes and update the status.
5. **Questionnaire administration:** After executing the assigned test cases, each participant completes the UAT Evaluation Questionnaire (Section 3.10).
6. **Data consolidation:** Compute the weighted mean per item and per area, interpret the results using Section 3.11, and tally test-case results.
7. **Debrief and sign-off:** Present findings to the adviser/panel and obtain signatures on the User Acceptance Sign-Off Form (Section 3.14).

**Status definitions for test cases:**

| Status | Definition |
|---|---|
| Pass | The actual result matches the expected result completely. |
| Fail | The actual result does not match the expected result, or an error prevents completion. |
| Blocked | The test cannot be executed due to a dependency, environment issue, or missing precondition (must be documented). |
| Not Tested | The case was not executed (should be justified in remarks). |

**Severity definitions for defects:**

| Severity | Definition |
|---|---|
| Critical | Prevents system use, data loss, or exposes unauthorized access/privileged data. |
| High | Major function cannot be completed or produces incorrect result; no reasonable workaround. |
| Medium | Function partially works or a workaround exists; noticeable usability issue. |
| Low | Cosmetic or minor wording/layout issue with minimal impact. |

## 3.6 UAT Test Cases

> **Instructions:** Record the Actual Result and status for each case during testing. `☐ Pass ☐ Fail` cells should be checked (or replaced with Pass/Fail). Add remarks for any failure or blocked case.

### A. Public Pages, Registration, and Authentication

| TC ID | Feature / Objective | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-01 | Landing page loads and navigation works | 1. Open the application root URL.<br>2. Observe the hero, Features, workflow, and Roles sections.<br>3. Click **Features** and **Roles** anchor links. | Landing page loads with all sections visible; anchor links scroll to the correct sections; **Sign In** and **Register** buttons are visible. | | ☐ Pass ☐ Fail |
| TC-02 | Open sign-in dialog | 1. Click **Sign In** on the landing page. | Sign-in dialog opens with **Student ID or Email**, **Password**, **Sign in**, **Continue with Google**, Forgot links, and Sign up link. | | ☐ Pass ☐ Fail |
| TC-03 | Student registration with valid details | 1. Open **Register** / **Sign up**.<br>2. Enter first name, last name, a valid unused Gmail, password (≥6 chars), course, year level, section.<br>3. Submit. | Account is created; a 10-digit Student ID and unique `firstname.lastname@student.edu.ph` school email are generated; Student ID email is sent to the Gmail; success message is displayed indicating the student email and email delivery. | | ☐ Pass ☐ Fail |
| TC-04 | Registration validation | 1. Open registration.<br>2. Submit empty form.<br>3. Enter invalid Gmail format.<br>4. Enter a password shorter than 6 characters.<br>5. Enter an already registered Gmail. | Inline validation messages appear for required fields and invalid Gmail; short password is rejected; duplicate Gmail is rejected with an appropriate message; no account is created. | | ☐ Pass ☐ Fail |
| TC-05 | Student login using 10-digit Student ID | 1. Open sign-in.<br>2. Enter the Student ID of a registered test student and the correct password.<br>3. Click **Sign in**. | Student is routed to `/student/dashboard`; student name and dashboard data load. | | ☐ Pass ☐ Fail |
| TC-06 | Student login using generated `@student.edu.ph` email | 1. Open sign-in.<br>2. Enter the student's generated school email and password.<br>3. Click **Sign in**. | Student is routed to `/student/dashboard`. | | ☐ Pass ☐ Fail |
| TC-07 | Student login using registered Gmail | 1. Open sign-in.<br>2. Enter the Gmail used during registration and the correct password.<br>3. Click **Sign in**. | Student is routed to `/student/dashboard`. | | ☐ Pass ☐ Fail |
| TC-08 | Invalid login handling | 1. Enter a wrong password for a valid account.<br>2. Enter a numeric Student ID that is not 10 digits (e.g., 12345).<br>3. Enter an unregistered email.<br>4. Submit each. | Wrong password/unknown account shows a clear invalid credentials message; numeric ID that is not 10 digits is rejected with "Student ID must be 10 digits."; user remains on the login form. | | ☐ Pass ☐ Fail |
| TC-09 | Show/hide password toggle | 1. Type a password in the sign-in password field.<br>2. Click the eye icon twice. | Password is temporarily shown as plain text and then hidden again; icon/aria-label state updates. | | ☐ Pass ☐ Fail |
| TC-10 | Forgot password | 1. Click **Forgot Password?**.<br>2. Enter the email of a test account (Gmail, `@student.edu.ph`, or Student ID).<br>3. Click **Send reset email**. | Success message states the real email address to which the reset link was sent (e.g., the student's Gmail); the Gmail inbox receives a Firebase password-reset link; following the link allows the password to be changed and the new password works for sign-in. | | ☐ Pass ☐ Fail |
| TC-11 | Find Student ID via Gmail | 1. Click **Forgot Student ID?**.<br>2. Enter the registered Gmail of a test student.<br>3. Submit. | Success message states the Student ID was emailed to the Gmail; the email contains the correct Student ID; the dialog returns to sign-in. | | ☐ Pass ☐ Fail |
| TC-12 | Find Student ID via `@student.edu.ph` email | 1. Click **Forgot Student ID?**.<br>2. Enter the student's generated school email.<br>3. Submit. | The Student ID is emailed to the student's connected Gmail; success message shows the delivery address. | | ☐ Pass ☐ Fail |
| TC-13 | Find Student ID with invalid/unknown email | 1. Open **Forgot Student ID?**.<br>2. Enter an invalid format (e.g., not an email).<br>3. Submit.<br>4. Enter an unregistered valid Gmail and submit. | Invalid format shows a format error; unregistered email shows "No Student ID was found for that email..." and no email is sent. | | ☐ Pass ☐ Fail |
| TC-14 | Administrator login | 1. Open sign-in.<br>2. Enter the configured administrator email and password.<br>3. Click **Sign in**. | Administrator is routed to `/admin/dashboard`; admin sidebar and dashboard modules are visible. | | ☐ Pass ☐ Fail |
| TC-15 | Google Sign-In for existing user | 1. Click **Continue with Google**.<br>2. Choose a Google account already used/registered in AcadSync.<br>3. Approve sign-in. | User is signed in and routed to the correct portal; if the Gmail is linked to an existing account without Google linked, the Connect Google dialog appears and linking succeeds with the account password. | | ☐ Pass ☐ Fail |
| TC-16 | Google registration for a new user | 1. Click **Continue with Google** and use a new Google account.<br>2. Complete the **Complete your profile** form (full name, course, year level, section). | Account is created; Student ID and `@student.edu.ph` email are generated; confirmation screen shows Student ID and email status; **Continue to dashboard** opens the student portal. | | ☐ Pass ☐ Fail |
| TC-17 | Logout and protected-route redirect after logout | 1. From either portal, open the account menu and sign out.<br>2. Attempt to open `/admin/dashboard` or `/student/dashboard` directly in the address bar. | User is signed out and returned to the public landing/auth screen; protected routes are not accessible after logout. | | ☐ Pass ☐ Fail |

### B. Administrator Portal

| TC ID | Feature / Objective | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-18 | Admin Dashboard statistics and analytics | 1. Sign in as administrator.<br>2. Observe KPI cards and analytics panels. | KPI cards show Total Registered Students, Active Courses, and Total Student IDs Generated; Students by course donut, Students by year level bars, and Monthly registration trend render with data or proper empty states. | | ☐ Pass ☐ Fail |
| TC-19 | Admin Dashboard student preview filters | 1. In **Registered students**, choose a Course filter and a Year level filter.<br>2. Click a student row.<br>3. Return and click **Reset**. | List filters correctly; clicking a row opens `/admin/students/:uid`; Reset restores the full preview list. | | ☐ Pass ☐ Fail |
| TC-20 | Admin registers a new student | 1. Click **Register New Student**.<br>2. Fill in first name, last name, unused Gmail, course, year level, section, and temporary password (or use Regenerate).<br>3. Click **Register student**. | Account is created; Student ID and `@student.edu.ph` email are generated; Student ID email is sent to the Gmail; result dialog shows generated Student ID and temporary password with copy buttons; new student can sign in using these credentials. | | ☐ Pass ☐ Fail |
| TC-21 | Generate Student ID for a student without an ID | 1. Click **Generate Student ID**.<br>2. Select a student without an ID using the radio button.<br>3. Click **Generate ID** and copy the ID from the result dialog. | A unique 10-digit Student ID is generated and saved to the student record; the result dialog displays the ID with a copy button; the "without an ID" count decreases. | | ☐ Pass ☐ Fail |
| TC-22 | Student Directory search | 1. Open **Student Directory**.<br>2. Search by name, Student ID, Gmail, course, year, and section in turn. | Table filters to matching students; count updates ("X of Y shown"); no-match state appears when nothing matches. | | ☐ Pass ☐ Fail |
| TC-23 | Student Directory filters and detail modal | 1. Apply Course, Year Level, Section, and Status filters.<br>2. Click a student row. | Table updates correctly; detail modal opens showing Student ID, Gmail, Course, Year Level, Section, Joined date, status, and actions (Open full profile, Suspend/Lift, Delete account). | | ☐ Pass ☐ Fail |
| TC-24 | Suspend a student with a valid reason | 1. Open a student's detail or profile.<br>2. Click **Suspend**.<br>3. Enter a reason of at least 10 characters.<br>4. Confirm **Suspend Student**. | Student status becomes **Suspended**; the reason is stored and displayed in the student's record; when the student attempts to log in, the account is blocked and the suspension reason is shown. | | ☐ Pass ☐ Fail |
| TC-25 | Suspend validation | 1. Open the Suspend Student dialog.<br>2. Leave the reason empty and try to submit.<br>3. Enter fewer than 10 characters and try to submit. | Suspension is not allowed; a validation message requires a reason of at least 10 characters. | | ☐ Pass ☐ Fail |
| TC-26 | Lift suspension | 1. Open a suspended student's record.<br>2. Click **Lift Suspension** and confirm. | Status returns to active/approved; the student is no longer blocked and can sign in again; suspension reason is cleared from active status display. | | ☐ Pass ☐ Fail |
| TC-27 | Delete student account | 1. Open a test student's record.<br>2. Click **Delete account**.<br>3. Confirm deletion. | Student account is removed from the directory and Firestore; confirmation message/dialog appears; the deleted account can no longer sign in. | | ☐ Pass ☐ Fail |
| TC-28 | Admin views student profile | 1. Open a student's full profile from the directory or dashboard preview.<br>2. Observe all panels. | Profile displays Personal Information (Student ID, Course, Year Level, Section, Role, Student Email, Joined), Progress Overview, Tasks, and Notes; action buttons are available. | | ☐ Pass ☐ Fail |
| TC-29 | Admin edits academic details | 1. Open Admin Student Profile → **Edit academic details**.<br>2. Change Course, Year Level, and/or Section.<br>3. Click **Save Changes**. | Changes are saved; success dialog appears; updated academic details are reflected on the admin profile and on the student's own Profile page (where they remain read-only). | | ☐ Pass ☐ Fail |
| TC-30 | Admin adds a new course | 1. Open **Courses**.<br>2. Enter course name, optional description, and choose a theme color.<br>3. Click **Add Course**. | New course appears in the course list with the selected theme and a success notification; validation prevents empty course names. | | ☐ Pass ☐ Fail |
| TC-31 | Admin searches, edits, and deletes a course | 1. Search for a course using the search field.<br>2. Open the card options → **Edit**, change details, and save.<br>3. Open options → **Delete** and confirm. | Search filters the cards; edited details are reflected; deletion requires confirmation and removes the course from the list; empty/error states display correctly. | | ☐ Pass ☐ Fail |
| TC-32 | Admin views course detail | 1. Click a course card header. | Course detail modal opens showing course name, enrolled-student count, and the associated student list; closing returns to the courses list. | | ☐ Pass ☐ Fail |
| TC-33 | Admin adds subjects to the curriculum | 1. Open **Subjects & Curriculum**.<br>2. Select a course.<br>3. Click **+ Add Subject** or use the bulk **Add Subjects by Semester** form.<br>4. Fill in subject code, name, year level, semester, optional description; save. | Subject appears under the selected course grouped by year level/semester; subject counts update; validation prevents incomplete required fields. | | ☐ Pass ☐ Fail |
| TC-34 | Admin filters, edits, and deletes subjects | 1. Filter by Year level and Semester; search by code or name.<br>2. Open a subject's menu → **Edit**, modify details, save.<br>3. Open menu → **Delete**, confirm. | Filters and search narrow the list correctly; edits are saved and reflected; deletion shows a confirmation dialog and removes the subject; confirm/cancel work. | | ☐ Pass ☐ Fail |
| TC-35 | Admin updates profile settings | 1. Open **Admin Settings**.<br>2. Change Display Name and Title; optionally upload a new profile photo.<br>3. Click **Save Settings**. | Profile saves successfully; "Profile saved" dialog appears; updated name/photo/title are reflected in the portal header/account menu. | | ☐ Pass ☐ Fail |
| TC-36 | Admin changes password | 1. In **Admin Settings → Change Password**, enter current password, a new valid password, and matching confirmation.<br>2. Click **Update Password**.<br>3. Sign out and sign back in with the new password. | Password updates successfully; old password no longer works; new password signs in. Validation rejects incorrect current password, short password, and mismatched confirmation. | | ☐ Pass ☐ Fail |
| TC-37 | Admin portal navigation and layout controls | 1. Navigate through Dashboard, Student Directory, Courses, Subjects & Curriculum, and Admin Settings using the sidebar.<br>2. Collapse/expand the sidebar and use the account menu/notification controls. | Each route loads its module without full page reload; active navigation state updates; sidebar collapse/expand and account menu work; refresh returns up-to-date data. | | ☐ Pass ☐ Fail |

### C. Student Portal

| TC ID | Feature / Objective | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-38 | Student Dashboard overview | 1. Sign in as a student.<br>2. Observe greeting and all dashboard panels. | "Welcome back, [First Name]" appears; cards show Subjects enrolled this semester, Completed tasks, Pending tasks, and Overdue; Progress Analytics, Calendar, recent notes, and deadline indicators load with data or proper empty states. | | ☐ Pass ☐ Fail |
| TC-39 | Calendar navigation and highlights | 1. Use previous/next month arrows and the month label to return to today.<br>2. Toggle or observe calendar categories/legend. | Calendar changes months correctly; month label returns to the current month on "today"; color legend/highlights are displayed according to the legend. | | ☐ Pass ☐ Fail |
| TC-40 | View subjects by semester | 1. Open **Subjects**.<br>2. Switch between 1st Semester and 2nd Semester. | Subjects mapped to the student's course/year and selected semester are listed; enrollment count ("X of Y enrolled") updates; empty state message appears when no subjects are mapped. | | ☐ Pass ☐ Fail |
| TC-41 | Enroll in a subject | 1. On a **Not enrolled** subject card, click **Enroll**. | Button shows saving state; card changes to **Enrolled**; enrolled count increments; enrollment is reflected in the student dashboard/subject tasks. | | ☐ Pass ☐ Fail |
| TC-42 | Unenroll from a subject | 1. Click **Unenroll** on an enrolled subject.<br>2. Click **Cancel** in the dialog.<br>3. Click **Unenroll** again and confirm. | Cancel keeps enrollment unchanged; confirm shows saving state, removes enrollment, changes badge to **Not enrolled**, and decrements the count. | | ☐ Pass ☐ Fail |
| TC-43 | Open tasks for an enrolled subject | 1. Click an enrolled subject card (or press Enter while focused). | Student is routed to **My Tasks** with the subject filter set to that subject. Clicking a non-enrolled subject does not navigate. | | ☐ Pass ☐ Fail |
| TC-44 | View and filter My Tasks | 1. Open **My Tasks**.<br>2. Observe task groups.<br>3. Select a subject in the subject picker.<br>4. Search for a task title. | Tasks are grouped into Overdue, Next 48 hours, Later, and Completed; subject filter and search narrow the list correctly; empty states appear when no tasks match. | | ☐ Pass ☐ Fail |
| TC-45 | Add a task | 1. Click **+ Add Task**.<br>2. Enter title, select subject, choose due date, optionally add notes.<br>3. Click **Add Task**. | Task is saved and appears in the correct urgency/completion group; task count/dashboard statistics update. | | ☐ Pass ☐ Fail |
| TC-46 | Task validation | 1. Open the Add Task modal.<br>2. Submit without title, subject, or due date. | Inline validation prevents submission and highlights the required fields; no task is created. | | ☐ Pass ☐ Fail |
| TC-47 | Edit and delete a task | 1. Use a task's overflow menu → **Edit**, change details, save.<br>2. Use the overflow menu → **Delete**, then **Cancel**.<br>3. Delete again and confirm. | Edits are reflected in the task list; Cancel keeps the task; confirm shows deleting state and removes the task; dashboard statistics update. | | ☐ Pass ☐ Fail |
| TC-48 | Complete and reopen a task | 1. Check the completion checkbox of an active task.<br>2. Observe its group and dashboard stats.<br>3. Uncheck the same task. | Completed task moves to **Completed**; completed/pending counts update. Unchecking returns it to the appropriate active group. | | ☐ Pass ☐ Fail |
| TC-49 | Create a note | 1. Open **My Notes**.<br>2. Click **+ New note**.<br>3. Select subject, enter module tag, title, and content.<br>4. Click **Add note**. | Note is saved and appears in the notes library; note count/list updates; validation alert appears if required details are missing. | | ☐ Pass ☐ Fail |
| TC-50 | Search and filter notes | 1. On **My Notes**, search by title, content, and module tag.<br>2. Filter by subject. | Library filters correctly; "No matching notes" state appears when applicable; clearing search/filter restores the full list. | | ☐ Pass ☐ Fail |
| TC-51 | View, edit, and delete a note | 1. Open a note card.<br>2. Observe full content and related notes panel.<br>3. Click **Edit note**, modify title/content/module, and save.<br>4. Click **Delete**, test Cancel, then confirm deletion. | Note detail opens with correct content and metadata; edits save and display; Cancel keeps the note; confirmed deletion removes it and returns to the notes library. | | ☐ Pass ☐ Fail |
| TC-52 | Student updates profile details and photo | 1. Open **Profile & Settings**.<br>2. Edit Display Name.<br>3. Upload a new profile photo.<br>4. Click **Save Changes**. | Display name and photo update; "Profile saved" confirmation appears; changes are reflected in the portal header/sidebar. | | ☐ Pass ☐ Fail |
| TC-53 | Academic fields are read-only for students | 1. Open **Profile & Settings**.<br>2. Inspect Course, Year Level, and Section fields.<br>3. Attempt to edit them using mouse and keyboard. | Course, Year Level, and Section are disabled/read-only and cannot be changed by the student; no student-facing control exists to modify them. | | ☐ Pass ☐ Fail |
| TC-54 | Student account information display | 1. Inspect the **Account Info** panel on Profile & Settings. | Student ID, Student Email (`name@student.edu.ph`), Gmail, Course, Year/Section, and Semester are displayed correctly; suspension reason appears if applicable. | | ☐ Pass ☐ Fail |
| TC-55 | Student changes password | 1. Enter current password, a valid new password, and matching confirmation.<br>2. Click **Update Password**.<br>3. Sign out and sign in using the new password. | Password updates successfully; sign-in works with the new password. Invalid current password, short new password, and mismatched confirmation are rejected with clear messages. | | ☐ Pass ☐ Fail |
| TC-56 | Student notes empty state | 1. Using a new student account with no notes, open **My Notes**. | "Your library is empty" state is shown with a **Create your first note** button that opens the note form. | | ☐ Pass ☐ Fail |

### D. Security, Access Control, and Non-Functional Tests

| TC ID | Feature / Objective | Test Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-57 | Student cannot access Admin Portal routes | 1. Sign in as a student.<br>2. Manually enter `/admin/dashboard`, `/admin/directory`, `/admin/courses`, `/admin/subjects`, and `/admin/settings` in the address bar. | Each attempt is redirected to the student portal (`/student`) or otherwise denied; no admin screen or admin data is displayed. | | ☐ Pass ☐ Fail |
| TC-58 | Admin cannot access Student Portal routes | 1. Sign in as administrator.<br>2. Manually enter `/student/dashboard`, `/student/subjects`, `/student/tasks`, `/student/notes`, and `/student/profile`. | Each attempt is redirected to `/admin`; no student workspace is shown. | | ☐ Pass ☐ Fail |
| TC-59 | Unauthenticated access blocked | 1. While signed out, enter `/admin/dashboard` and `/student/dashboard` in the address bar. | User is redirected to the public landing page (`/`) and not shown protected content. | | ☐ Pass ☐ Fail |
| TC-60 | Students cannot modify academic fields at data layer | 1. Sign in as a student and open the browser developer console/Firestore test harness.<br>2. Attempt to update the signed-in student's own `course`, `yearLevel`, or `section` in `users/{uid}`.<br>3. Attempt to update another student's record. | Own academic-field update is rejected by Firestore security rules; updating another student's profile is denied entirely; no unauthorized data change occurs. | | ☐ Pass ☐ Fail |
| TC-61 | Student data isolation | 1. Sign in as Student A.<br>2. Attempt to read or write Student B's tasks, notes, enrollments, or calendar highlights (via direct document access or UI manipulation).<br>3. Attempt to create/modify/delete a course or subject as a student. | Access to Student B's records is denied; students cannot create/update/delete courses, subjects, or other admin-only records; legitimate own-record operations still work. | | ☐ Pass ☐ Fail |
| TC-62 | Suspended account restriction | 1. Suspend Student A with a documented reason.<br>2. Attempt to sign in as Student A using Student ID, school email, and Gmail (if applicable). | All sign-in attempts are blocked and the suspension reason is displayed; signing in as an administrator still works. | | ☐ Pass ☐ Fail |
| TC-63 | Responsive layout — desktop and mobile | 1. View the landing page, authentication dialogs, Admin Dashboard/Directory, and Student Dashboard/Subjects/Tasks/Notes at 1366 × 768.<br>2. Repeat at a mobile viewport (e.g., 375 × 812) or on a smartphone. | Layout reflows cleanly; navigation remains usable (collapsible sidebar); dialogs fit the viewport; tables are scrollable; text and controls are not cut off or overlapping. | | ☐ Pass ☐ Fail |
| TC-64 | Browser compatibility | 1. Execute representative flows (landing, login, registration validation, admin login, student task creation) in Google Chrome and Microsoft Edge.<br>2. Where available, repeat in Firefox and Safari. | Core flows work consistently across tested browsers; no browser-specific blocking errors occur. | | ☐ Pass ☐ Fail |
| TC-65 | Error handling, loading, and empty states | 1. Trigger loading states on slow network (browser DevTools throttling).<br>2. Search for a non-existent student/course/subject/note.<br>3. Review console and network logs for uncaught errors during normal flows. | Loading indicators appear while data loads; empty states display clear messages; validation and permission errors are shown in user-friendly dialogs/toasts; no uncaught console errors during normal operation. | | ☐ Pass ☐ Fail |
| TC-66 | Performance and offline resilience | 1. Measure initial page load and route transitions on a normal broadband connection.<br>2. Briefly simulate offline/online transition while viewing cached pages after initial load.<br>3. Observe responsiveness of filters, search, and dialogs. | Pages load within an acceptable time for a web SPA; navigation feels responsive; cached data allows the workspace to remain viewable briefly when offline and writes replay after reconnection (where Firestore cache applies). | | ☐ Pass ☐ Fail |

**Test execution summary (to be filled after testing):**

| Metric | Value |
|---|---|
| Total test cases | 66 |
| Executed | |
| Passed | |
| Failed | |
| Blocked | |
| Not tested | |
| Pass rate (%) = (Passed ÷ Executed) × 100 | |

## 3.7 UAT Evaluation Questionnaire

**Instructions to respondents:** Please rate each statement based on your actual experience using AcadSync. Use the following 5-point Likert scale:

| Scale | Interpretation |
|---|---|
| 5 | Strongly Agree (Very Satisfied) |
| 4 | Agree (Satisfied) |
| 3 | Neutral |
| 2 | Disagree (Dissatisfied) |
| 1 | Strongly Disagree (Very Dissatisfied) |

**Respondent Profile (optional; check or fill in):**

- Role: ☐ Student ☐ Administrator ☐ Faculty/IT Evaluator
- Device used: ☐ Desktop/Laptop ☐ Tablet ☐ Smartphone
- Browser used: ☐ Chrome ☐ Edge ☐ Firefox ☐ Safari ☐ Other: ______
- Date of testing: ______________

| No. | Statement | 5 | 4 | 3 | 2 | 1 |
|---|---|---|---|---|---|---|
| **A. Functionality** | | | | | | |
| 1 | The registration and sign-in processes work correctly for both students and administrators. | | | | | |
| 2 | Students can sign in using their Student ID or their generated `@student.edu.ph` email. | | | | | |
| 3 | The Student ID and school email are generated correctly and the Student ID email is delivered to Gmail. | | | | | |
| 4 | The administrator can manage students, courses, subjects, and academic details as expected. | | | | | |
| 5 | The student can manage subjects, tasks, notes, and profile settings as expected. | | | | | |
| 6 | The Forgot Password and Forgot Student ID features function correctly. | | | | | |
| **B. Usability and Interface** | | | | | | |
| 7 | The interface is clean, organized, and easy to understand. | | | | | |
| 8 | Navigation between modules is clear and intuitive. | | | | | |
| 9 | Labels, buttons, placeholders, and messages are clear and helpful. | | | | | |
| 10 | Forms provide useful validation messages and prevent errors. | | | | | |
| 11 | The interface is responsive and usable on smaller screens. | | | | | |
| 12 | Destructive actions (delete, unenroll, suspend) are properly confirmed before execution. | | | | | |
| **C. Reliability and Performance** | | | | | | |
| 13 | Pages and data load within an acceptable time. | | | | | |
| 14 | Updates (tasks, notes, enrollments, profiles) are saved correctly and reflected immediately. | | | | | |
| 15 | The system behaves consistently without unexpected errors during normal use. | | | | | |
| 16 | Loading, empty, and error states are handled properly. | | | | | |
| **D. Security and Access Control** | | | | | | |
| 17 | Students cannot access administrator pages or functions. | | | | | |
| 18 | Only administrators can change a student's course, year level, and section. | | | | | |
| 19 | Suspended accounts are prevented from signing in and the reason is shown. | | | | | |
| 20 | The system protects student records from unauthorized access by other students. | | | | | |
| **E. Overall Satisfaction** | | | | | | |
| 21 | I am satisfied with the overall performance of AcadSync. | | | | | |
| 22 | I would recommend AcadSync to other students and administrators. | | | | | |

## 3.8 Computation and Interpretation of Results

The weighted mean for each questionnaire item shall be computed as:

**Weighted Mean (WM) = Σ(f × w) ÷ N**

where:
- `f` = frequency of respondents who selected a given rating,
- `w` = weight of the rating (5, 4, 3, 2, or 1),
- `N` = total number of respondents.

The overall weighted mean per area is the average of the weighted means of the items in that area. Results are interpreted using the following scale:

| Weighted Mean Range | Verbal Interpretation (Agreement) | Verbal Interpretation (Satisfaction) |
|---|---|---|
| 4.21 – 5.00 | Strongly Agree | Very Satisfied |
| 3.41 – 4.20 | Agree | Satisfied |
| 2.61 – 3.40 | Neutral | Neutral |
| 1.81 – 2.60 | Disagree | Dissatisfied |
| 1.00 – 1.80 | Strongly Disagree | Very Dissatisfied |

**Summary of Evaluation Results (template):**

| Area | No. of Items | Weighted Mean | Verbal Interpretation | Rank |
|---|---|---|---|---|
| A. Functionality | 6 | | | |
| B. Usability and Interface | 6 | | | |
| C. Reliability and Performance | 4 | | | |
| D. Security and Access Control | 4 | | | |
| E. Overall Satisfaction | 2 | | | |
| **Grand Weighted Mean** | **22** | | | |

## 3.9 Defect Report Log

| Defect ID | Date Found | Module / Screen | Defect Description | Steps to Reproduce | Severity (Critical/High/Medium/Low) | Status (Open/In Progress/Fixed/Retest/Closed) | Assigned To | Remarks / Retest Result |
|---|---|---|---|---|---|---|---|---|
| DEF-001 | | | | | | | | |
| DEF-002 | | | | | | | | |
| DEF-003 | | | | | | | | |
| DEF-004 | | | | | | | | |
| DEF-005 | | | | | | | | |

## 3.10 UAT Findings and Discussion Guide

Use the following guide when writing the narrative discussion of UAT results in the manuscript:

1. **Test case results:** State the total number of test cases, how many passed/failed/blocked, and the computed pass rate. Summarize passed areas and enumerate failed cases with defect IDs and resolutions.
2. **Functional acceptance:** Discuss whether registration, login via Student ID and `@student.edu.ph` email, Gmail delivery, admin management, student modules, and profile restrictions worked as expected.
3. **Evaluation ratings:** Present the weighted means per area and the grand weighted mean. Identify the highest- and lowest-rated areas and explain them using tester observations or remarks.
4. **Usability observations:** Summarize feedback on layout, navigation, validation messages, confirmations, and responsiveness.
5. **Security verification:** Report the outcome of route-guard tests and Firestore rule tests, especially the admin-only restriction on `course`, `yearLevel`, and `section` and student data isolation.
6. **Defects and improvements:** List defects found, actions taken, retest results, and any recommendations for future enhancement.
7. **Conclusion:** State whether the system was accepted by the users based on the test results and evaluation ratings.

## 3.11 User Acceptance Sign-Off / Certification Form

**Project:** AcadSync – Collaborative Academic Workspace
**UAT Period:** ______________________
**Environment / URL tested:** ______________________

**Acceptance statement:**
> We, the undersigned, have participated in the User Acceptance Testing of AcadSync. Based on the executed test cases and evaluation results, we certify that the system has met the specified functional requirements and is acceptable for use, subject to the defects and recommendations documented in the UAT report.

| Role | Name | Signature | Date |
|---|---|---|---|
| Student Researcher / QA Facilitator | | | |
| Student Tester 1 | | | |
| Student Tester 2 | | | |
| Student Tester 3 | | | |
| Administrator Tester | | | |
| Faculty / IT Evaluator | | | |
| Research Adviser / Instructor | | | |

---

## Appendix A — Figure Screenshot Checklist

Capture the following screenshots for the manuscript. Use clean test data only (no real student information), and use a consistent browser window size (e.g., 1440 × 900) for desktop screenshots and 390 × 844 for mobile.

- [ ] Fig. 1 — Landing page (full hero + features)
- [ ] Fig. 2 — Sign-in dialog
- [ ] Fig. 3 — Registration form (with sample but non-real data)
- [ ] Fig. 4 — Forgot Password dialog
- [ ] Fig. 5 — Find Student ID dialog
- [ ] Fig. 6 — Account created confirmation (Google sign-up)
- [ ] Fig. 7 — Connect Google account dialog
- [ ] Fig. 8 — Complete profile dialog
- [ ] Fig. 9 — Admin Dashboard
- [ ] Fig. 10 — Register New Student modal and result dialog
- [ ] Fig. 11 — Generate Student ID modal and result dialog
- [ ] Fig. 12 — Student Directory and student detail modal
- [ ] Fig. 13 — Suspend / Lift / Delete dialogs
- [ ] Fig. 14 — Admin Student Profile and Edit Academic Details modal
- [ ] Fig. 15 — Admin Courses
- [ ] Fig. 16 — Admin Subjects & Curriculum
- [ ] Fig. 17 — Admin Settings
- [ ] Fig. 18 — Student Dashboard
- [ ] Fig. 19 — Student Subjects
- [ ] Fig. 20 — Student My Tasks and Add Task modal
- [ ] Fig. 21 — Student My Notes and Add Note modal
- [ ] Fig. 22 — Note Detail / Editor and Edit Note modal
- [ ] Fig. 23 — Student Profile & Settings
- [ ] Fig. 24 — Mobile/responsive view

## Appendix B — Quick Reference for Test Accounts and Data

| Account / Data | Purpose | Notes |
|---|---|---|
| Administrator test account | Admin portal tests | Use the admin email/password configured for the environment under test; obtain from the researcher. |
| Student A test account | Student portal positive tests | Register via the public form using a dedicated test Gmail; record the generated Student ID and `@student.edu.ph` email. |
| Student B test account | Data isolation and directory tests | Second dedicated test Gmail account; never share records with Student A. |
| Suspended test student | Suspension tests | Create/choose a disposable test student and suspend with a clear test reason. |
| Google test account | Google sign-in/registration tests | Dedicated Google account; verify Gmail inbox access. |
| Sample course and subjects | Curriculum and enrollment tests | Create sample courses (e.g., BS Information Technology) and subjects across 1st/2nd Semester and year levels. |

> **Data privacy reminder:** Use dummy or consenting test accounts only. Clear test records (courses, subjects, tasks, notes) or use a separate Firebase project/emulator before final deployment if the test data should not appear in the live system. Keep test credentials out of the manuscript and appendices.

---

*End of document.*
