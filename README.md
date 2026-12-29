# Nalanda Vidya Mandir — School Management ERP

[![Angular 19](https://img.shields.io/badge/Angular-19.2-DD0031?style=flat-square&logo=angular&logoColor=white)](https://angular.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Chart.js](https://img.shields.io/badge/Chart.js-4.5-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)
[![GitHub Pages](https://img.shields.io/badge/Live_Demo-GitHub_Pages-1a3365?style=flat-square&logo=github)](https://ihimanshuparihar.github.io/nalanda-vidya-mandir/)

A full-featured, frontend-only **CBSE School Management ERP** styled in an editorial **Midnight Sapphire & Burnished Brass** theme (`Fraunces` · `Plus Jakarta Sans` · `Inter`). Everything runs locally with persistent `localStorage` state — zero backend setup required.

**Live Demo:** https://ihimanshuparihar.github.io/nalanda-vidya-mandir/

---

## Demo Accounts

One-click demo buttons are built into the login page (or enter credentials manually):

| Role | Email | Password | Scope |
| --- | --- | --- | --- |
| **Admin** | `admin@school.com` | `password` | Full campus ERP access |
| **Class Teacher (Class 10A · English)** | `teacher@school.com` | `password` | Homeroom register, exams, timetable, notices |
| **Class Teacher (Class 10B · Maths)** | `arvind.smith@northstar.edu` | `password` | Homeroom register, exams, timetable, notices |
| **Class Teacher (Class 9B · Physics)** | `rajesh.patel@northstar.edu` | `password` | Homeroom register, exams, timetable, notices |

---

## Key Features

### Attendance & Holiday Management
- **Whole-Day Attendance Register (`/attendance`)**: Authentic ruled monthly school register taken strictly by the **Class Teacher** (or Admin) with **Present (`P`)**, **Late (`L`)**, **Half Day (`H` = 0.5)**, and **Absent (`A`)** tracking, sticky Roll No. & Name columns, click-to-cycle cells, Daily Sheet roll call, daily present totals, `<80%` watchlist flags, and CSV export.
- **Faculty Monthly Calendar & Register (`/teachers`)**: Admin marks daily staff attendance, views individual Sun–Sat teacher calendars (Sat/Sun auto-marked as weekly holidays), edits check-in times & remarks, and manages the full faculty monthly register.
- **Admin Holiday Calendar (`/holidays`)**: Admin declares or removes whole-day school holidays (Sat/Sun automatic). Changes immediately sync across both Student Attendance Registers and Faculty Calendars and exclude holidays from attendance `%`.

### Academics & Scheduling
- **Timetable with Conflict Detection (`/timetable`)**: Mon–Sat weekly schedule with real-time teacher & room conflict alerts, **FREE / BUSY** live availability tags, and 1-click free-teacher switching.
- **Borrow / Cover & Free-Period Broadcast**: Teachers can request coverage or borrow a colleague's slot by **Class · Date · Period** with automatic teacher detection and `FREE` indicators for absent/unscheduled slots. When a teacher is absent, Admin can broadcast a **Free-Period Notice** to free teachers who teach that class (first to accept gets the period; otherwise it stays `FREE`).
- **Exams, Gradebook & Annual Promotions (`/exams`)**: Grade-level exam scheduling, automatic grading (`A+`–`F`), marks lock requiring **Admin unlock approval**, printable A4 report cards, and post-final batch student promotion with optional Fisher–Yates shuffle & automatic section creation.

### Operations & Administration
- **Students & Official Certificates (`/students`)**: Student directory, live attendance `%` and pending fee dues, CRUD, bulk delete, CSV export, and 1-click printable **Bonafide Certificate** and **Transfer Certificate (TC)** generator.
- **Fees & Billing (`/fees`)**: Class-wise fee ledger with Collected / Pending / Overdue summaries, UPI/Card/Bank/Cash payment recording, invoice issuance, and isolated A5 landscape fee receipts.
- **Transport & Bus Routes (`/transport`)**: 4 Pune school bus routes with stops timeline, driver contact, seat occupancy bars, live status toggle (`On Route`, `At Campus`, `Delayed`, `Parked`), Admin CRUD, and CSV export.
- **Library Desk (`/library`)**: Book catalog (NCERT, R.D. Sharma, H.C. Verma, Indian classics), **Issue to Student** modal with due date, **Return**, automatic **Overdue** detection, and CSV export.
- **Notices & Events (`/notices`)**, **Reports & Analytics (`/reports`)** (live Chart.js charts + 4 CSV exports), and **Settings (`/settings`)** (school profile, reset demo data).

### Isolated Print Templates
Every printable document opens in a clean, hidden-iframe layout free of app buttons and navigation chrome:
- Monthly Attendance Register (A4 landscape) & Daily Sheet (A4 portrait)
- Official CBSE Report Card, Exam Schedule & Weekly Timetable
- Bonafide Certificate & Transfer Certificate (TC)
- Fee Receipt (A5 landscape)

---

## Tech Stack

- **Framework:** Angular 19 (lazy-loaded feature modules, hash routing for GitHub Pages)
- **Styling:** Tailwind CSS v4 + custom SCSS design tokens
- **Charts:** Chart.js 4 (`ng2-charts` v7)
- **Typography:** Fraunces · Plus Jakarta Sans · Inter
- **State & Storage:** RxJS `BehaviorSubject` store with persistent `localStorage` (`nalanda_vidya_state_v12`)
- **Deployment:** GitHub Actions → GitHub Pages

---

## Local Development

```bash
npm install
npm start
# Open http://localhost:4200/
```

### Production Build

```bash
npm run build
# For GitHub Pages subpath:
npx ng build --configuration production --base-href /nalanda-vidya-mandir/
```

---

## Project Structure

```text
src/app/
├── guards/          # AuthGuard & RoleGuard
├── pages/
│   ├── attendance/  # Whole-day Monthly Register & Daily Sheet (with Half Day)
│   ├── classes/     # Class & section management
│   ├── dashboard/   # KPIs, Chart.js analytics, activity & quick dock
│   ├── exams/       # Grade-level exams, lock/approval, promotions & report cards
│   ├── fees/        # Class-wise fee ledger & receipts
│   ├── holidays/    # Admin-only School Holiday Calendar
│   ├── library/     # Book catalog, issue & return desk
│   ├── login/       # Branded split login with 1-click demo access
│   ├── notices/     # Role-scoped announcements
│   ├── reports/     # Chart.js analytics & CSV exports
│   ├── settings/    # School profile & demo reset
│   ├── students/    # Student CRUD + Bonafide / TC certificates
│   ├── teachers/    # Faculty directory, daily attendance, calendar & register
│   ├── timetable/   # Weekly grid, conflict check, borrow/cover & broadcasts
│   └── transport/   # Bus routes, stops & live status
├── services/        # SchoolStoreService, AuthService, PrintService, FeedbackService
└── shared/          # Reusable SVG icon component & SharedModule
```

---

## License

Built as a portfolio showcase project by **Himanshu Parihar** ([@iHimanshuParihar](https://github.com/iHimanshuParihar)).





<img width="1680" height="927" alt="Screenshot 2026-12-30 at 1 28 50 AM" src="https://github.com/user-attachments/assets/180dd638-0eb0-4e42-839d-5ee706012f80" />
<img width="1680" height="927" alt="Screenshot 2026-12-30 at 1 29 00 AM" src="https://github.com/user-attachments/assets/59815214-5474-40c5-b416-a7173d7eefb9" />
<img width="1680" height="929" alt="Screenshot 2026-12-30 at 1 29 28 AM" src="https://github.com/user-attachments/assets/5acaabd9-f75d-4d6e-bf30-a1526285578d" />
<img width="1680" height="928" alt="Screenshot 2026-12-30 at 1 29 20 AM" src="https://github.com/user-attachments/assets/56cee543-2873-40b0-bb32-12a9c07c0933" />
<img width="1680" height="924" alt="Screenshot 2026-12-30 at 1 29 39 AM" src="https://github.com/user-attachments/assets/5efb2aa5-8f1d-4bf2-b418-a3c38e86f201" />

## Admin Access
<img width="1680" height="940" alt="Screenshot 2026-12-30 at 1 29 51 AM" src="https://github.com/user-attachments/assets/bbfeb6d7-0695-4bc9-90a9-e20b474cebad" />
<img width="1680" height="932" alt="Screenshot 2026-12-30 at 1 30 10 AM" src="https://github.com/user-attachments/assets/fe5b342e-c696-4255-9e08-7551c5fbed99" />
<img width="1680" height="924" alt="Screenshot 2026-12-30 at 1 30 18 AM" src="https://github.com/user-attachments/assets/2cb0355f-13f6-4103-8045-036c4f8d56e2" />
<img width="1680" height="928" alt="Screenshot 2026-12-30 at 1 30 38 AM" src="https://github.com/user-attachments/assets/fbb2d729-3f9d-491e-892e-5ca2c576410f" />
<img width="1680" height="932" alt="Screenshot 2026-12-30 at 1 30 25 AM" src="https://github.com/user-attachments/assets/13d420fc-dc71-4213-9492-4cf712fa72d3" />


















