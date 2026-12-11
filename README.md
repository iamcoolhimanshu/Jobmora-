# Jobmora — Full-Stack Job Application Portal

**Jobmora** is a production-quality, full-stack job portal inspired by Naukri, LinkedIn, and Indeed. It features skill-based job matching, role-based dashboards for **Job Seekers**, **Recruiters**, and **Admins**, stateless **JWT Security**, real-time in-app notifications, and a responsive SaaS UI with **dark mode**.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java 17, Spring Boot 3.3.5, Spring Data JPA (Hibernate), Spring Security + JWT (JJWT 0.12.6), Bean Validation, MySQL 8, Maven, Lombok |
| **Frontend** | React 18 + Vite 5, React Router v6, Axios, Tailwind CSS 3 (Dark Mode), `lucide-react` icons, `react-hot-toast` |

---

## Folder Structure

```text
D:\job-application
├── README.md                 # Full project setup, credentials & API reference
├── backend/                  # Spring Boot 3.3 REST API (Port 8080)
│   ├── pom.xml
│   ├── README.md
│   └── src/main/java/com/jobapp
│       ├── config/           # SecurityConfig, JwtUtil, JwtFilter, DataSeeder
│       ├── controller/       # Auth, User, Job, Application, Recruiter, Notification, Admin
│       ├── service/          # Clean business logic layer
│       ├── repository/       # Spring Data JPA derived queries + JobSpecification
│       ├── entity/           # User, Company, Job, Application, SavedJob, Notification
│       ├── dto/              # Request & Response DTOs (entities are never exposed)
│       └── exception/        # ApiException, GlobalExceptionHandler
└── frontend/                 # React 18 + Vite + Tailwind CSS SPA (Port 5173)
    ├── package.json
    └── src/
        ├── api/              # Axios instance with JWT & 401 interceptors + API modules
        ├── components/       # Button, Input, Select, Badge, Modal, Card, Skeleton, Pagination, EmptyState, JobCard, NotificationBell, Navbar, Footer
        ├── context/          # AuthContext, ThemeContext
        ├── hooks/            # useDebounce
        ├── pages/            # Home, Jobs, JobDetail, Login, Register, Profile, Applications, Saved, Recommended, RecruiterDashboard, PostEditJob, JobApplicants, AdminDashboard, NotFound
        └── utils/            # Salary (₹ LPA), relative time, skill & completeness helpers
```

---

## Prerequisites

1. **Java 17+** (`java -version`)
2. **Apache Maven 3.9+** (`mvn -version`)
3. **MySQL 8.0+** running on `localhost:3306`
4. **Node.js 18+** & **npm** (`node -v`)

---

## 1. MySQL 8 Setup

The backend is configured with `createDatabaseIfNotExist=true` and `spring.jpa.hibernate.ddl-auto=update`, so **`job_application` and all tables are created automatically on startup**.

If you prefer creating the database manually in MySQL:

```sql
CREATE DATABASE IF NOT EXISTS job_application CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Default database settings in `backend/src/main/resources/application.properties` (all overridable via environment variables):

- `DB_URL`: `jdbc:mysql://localhost:3306/job_application?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC`
- `DB_USERNAME`: `root`
- `DB_PASSWORD`: `root`

---

## 2. How to Run the Backend

Open a terminal in `D:\job-application\backend`:

```powershell
cd D:\job-application\backend

# Set your MySQL password if different from "root"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"

mvn spring-boot:run
```

- The API starts at **`http://localhost:8080`**.
- On first startup, `DataSeeder` automatically populates **Admin**, **2 Recruiters**, **1 Job Seeker**, **4 Companies**, **8 realistic sample jobs**, a sample application, and starter notifications.
- To run the automated end-to-end verification test suite:
  ```powershell
  mvn test
  ```

---

## 3. How to Run the Frontend

Open a second terminal in `D:\job-application\frontend`:

```powershell
cd D:\job-application\frontend

npm install
npm run dev
```

> **Note (Windows Corepack tip):** If your global `npm` installation has a corrupted cache, you can run `corepack npm install` and `corepack npm run dev` instead.

- Open **`http://localhost:5173`** in your browser.
- Optional: copy `.env.example` to `.env` if your backend runs on a custom URL (`VITE_API_URL=http://localhost:8080/api`).

---

## Demo Login Credentials (Seeded on Startup)

You can also click the **1-click quick-fill buttons** directly on the `/login` page!

| Role | Email | Password | Highlights |
|---|---|---|---|
| **Admin** | `admin@jobapp.com` | `Admin@123` | Full platform KPIs, all users table, job moderation & deletion |
| **Recruiter 1** | `recruiter1@jobapp.com` | `Recruiter@123` | Owns **RazorScale Technologies** & **SwigSwift Logistics** jobs |
| **Recruiter 2** | `recruiter2@jobapp.com` | `Recruiter@123` | Owns **CloudPulse AI** & **FinNest Digital** jobs |
| **Job Seeker** | `seeker@jobapp.com` | `Seeker@123` | Pre-filled Java/Spring/React skills, resume URL & sample application |

---

## Complete REST API List

### Authentication (Public)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a `JOB_SEEKER` or `RECRUITER` (creates Company for recruiter) |
| `POST` | `/api/auth/login` | Public | Authenticate with email & password -> returns `{ token, user }` |

### User Profile & Resume Documents
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/users/me` | Authenticated | Get logged-in user's profile |
| `PUT` | `/api/users/me` | Authenticated | Update name, headline, phone, location, skills, resume |
| `POST` | `/api/files/resume` | Authenticated | Upload real PDF, DOC, or DOCX resume (`multipart/form-data`, max 10 MB) |
| `GET` | `/api/files/resumes/{fileName}` | Public | Preview or download uploaded candidate resume document |

### Jobs & Recommendations
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/jobs` | Public | Paginated filter (`keyword`, `location`, `jobType`, `minSalary`, `maxExperience`, `page`, `size`) |
| `GET` | `/api/jobs/{id}` | Public | Full job details + company info + `saved`/`applied` flags |
| `GET` | `/api/jobs/stats` | Public | Homepage counts (`activeJobs`, `totalCompanies`, `totalCandidates`) |
| `GET` | `/api/jobs/recommended` | `JOB_SEEKER` | Active jobs ranked by `matchPercent = matchedSkills / jobSkills * 100` |

### Job Seeker Actions (Applications & Bookmarks)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/jobs/{id}/apply` | `JOB_SEEKER` | Submit application (`coverLetter`, `resumeUrl`); blocks closed jobs (400) & duplicates (409); notifies recruiter |
| `GET` | `/api/applications/me` | `JOB_SEEKER` | List logged-in candidate's applications with current status |
| `POST` | `/api/jobs/{id}/save` | `JOB_SEEKER` | Bookmark a job |
| `DELETE` | `/api/jobs/{id}/save` | `JOB_SEEKER` | Remove a job bookmark |
| `GET` | `/api/saved-jobs` | `JOB_SEEKER` | List all bookmarked jobs |

### Recruiter Console
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/recruiter/jobs` | `RECRUITER` | Publish a new job opening |
| `PUT` | `/api/recruiter/jobs/{id}` | `RECRUITER` | Edit job details or reopen/close posting (owner only) |
| `DELETE` | `/api/recruiter/jobs/{id}` | `RECRUITER` | Close job (`active = false`, owner only) |
| `GET` | `/api/recruiter/jobs` | `RECRUITER` | List recruiter's posted jobs with `applicationCount` |
| `GET` | `/api/recruiter/jobs/{id}/applications` | `RECRUITER` | List candidate applications for a job (owner only) |
| `PATCH` | `/api/recruiter/applications/{id}/status` | `RECRUITER` | Change status (`APPLIED`, `SHORTLISTED`, `REJECTED`, `HIRED`); notifies applicant |
| `GET` | `/api/recruiter/stats` | `RECRUITER` | Dashboard KPIs (`totalJobs`, `activeJobs`, `totalApplications`, `shortlisted`, `hired`) |

### Notifications
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/notifications` | Authenticated | List user's notifications (newest first) |
| `PATCH` | `/api/notifications/{id}/read` | Authenticated | Mark a notification as read |

### Admin Console
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/stats` | `ADMIN` | Platform-wide totals (users, seekers, recruiters, companies, jobs, applications) |
| `GET` | `/api/admin/users` | `ADMIN` | List all registered users |
| `GET` | `/api/admin/jobs` | `ADMIN` | List all jobs (open & closed) |
| `DELETE` | `/api/admin/jobs/{id}` | `ADMIN` | Permanently delete a job and its dependent records |

---

## Enterprise AI, Assessment, Video, Chat, Kanban & Analytics Suite (Phases 1–4)

### New Environment Variables
All new variables have safe defaults in `backend/src/main/resources/application.properties` and work offline automatically when `AI_API_KEY` is omitted:

| Variable | Default | Description |
|---|---|---|
| `AI_API_KEY` | *(empty — offline fallback active)* | API key for Google Gemini (or OpenAI-compatible LLM) |
| `AI_MODEL` | `gemini-2.0-flash` | LLM model identifier |
| `AI_API_URL` | `https://generativelanguage.googleapis.com/v1beta/models` | LLM HTTP endpoint base URL |
| `UPLOAD_ROOT` | `uploads` | Root local storage folder for resumes (`uploads/resumes`) and recorded videos (`uploads/videos`) |

### New Dependencies Added
- **Backend (`backend/pom.xml`)**:
  - `org.springframework.boot:spring-boot-starter-websocket` (STOMP over WebSocket at `/ws` for Real-Time Chat & WebRTC Live Signaling)
  - `org.apache.pdfbox:pdfbox:3.0.3` (Server-side PDF text extraction for ATS Resume Analyzer)
  - `org.springdoc:springdoc-openapi-starter-webmvc-ui:2.6.0` (Swagger UI at `/swagger-ui.html`)
- **Frontend (`frontend/package.json`)**:
  - `@stomp/stompjs` (Authenticated browser STOMP WebSocket client with auto-reconnect)
  - `@hello-pangea/dnd` (Drag-and-drop 6-column Recruiter ATS Kanban Board)
  - `recharts` (Interactive charts for Seeker, Recruiter, and Admin analytics)

### New Frontend Routes
| Route | Role | Feature |
|---|---|---|
| `/skills` | `JOB_SEEKER` | Skill Assessments catalog grouped by profile skills + Earned Badges + Attempt History |
| `/skills/test/:attemptId` | `JOB_SEEKER` | Timed 10-question MCQ runner (countdown, auto-submit, navigator, tab-switch warning counter) |
| `/skills/result/:attemptId` | `JOB_SEEKER` | Score ring, Pass/Fail status, weak focus areas, per-question answer explanations |
| `/resume` | `JOB_SEEKER` | Drag-and-drop PDFBox ATS Resume Analyzer (0–100 score ring, keyword gaps, 6-section checklist, 5 AI tips, history) |
| `/interview/mock` | `JOB_SEEKER` | Private AI Mock Interview setup & past sessions |
| `/interview/mock/:id` | `JOB_SEEKER` | Chat-style AI interviewer (voice dictation via `SpeechRecognition`, read-aloud via `speechSynthesis`, 0–10 per-answer feedback) |
| `/interview/mock/:id/result` | `JOB_SEEKER` | Overall readiness ring, strengths, weaknesses, tips, and transcript |
| `/interviews` | `JOB_SEEKER`, `RECRUITER` | Recorded Video Interviews & Scheduled Live WebRTC Interview Rooms hub |
| `/video-interviews/:id` | `JOB_SEEKER`, `RECRUITER` | Candidate `MediaRecorder` studio (preview, 3-2-1 countdown, 2-min max, retake once) & Recruiter 1–5 star rating review |
| `/live/:roomCode` | `JOB_SEEKER`, `RECRUITER` | Two-participant WebRTC Live Video Room (STOMP signaling + public STUN, mute, cam toggle, side chat) |
| `/chat` | `JOB_SEEKER`, `RECRUITER` | Two-pane real-time STOMP chat with unread badges, typing indicators, read receipts, and optimistic send |
| `/recruiter/jobs/:id/board` | `RECRUITER` | 6-column Drag-and-Drop Kanban (`APPLIED`, `VIEWED`, `SHORTLISTED`, `INTERVIEW`, `HIRED`, `REJECTED`), bulk actions, filters & candidate screening drawer |
| `/analytics` | `JOB_SEEKER` | Personal career analytics (Recharts stage breakdown, skill test curve, mock readiness trend) |

### New REST & WebSocket Endpoints
- **Skill Tests & Verified Badges**:
  - `GET /api/skill-tests/my-skills` (`JOB_SEEKER`)
  - `POST /api/skill-tests/start` (`JOB_SEEKER`)
  - `POST /api/skill-tests/attempts/{id}/submit` (`JOB_SEEKER`)
  - `GET /api/skill-tests/attempts/me` & `GET /api/skill-tests/attempts/{id}` (`JOB_SEEKER`)
  - `GET /api/badges/me` (`JOB_SEEKER`) & `GET /api/users/{id}/badges` (Authenticated)
- **Job Match Breakdown & ATS Resume Analyzer**:
  - `GET /api/jobs/{id}/match` (`JOB_SEEKER`)
  - `POST /api/resume/analyze` (multipart PDF, max 5 MB, `JOB_SEEKER`) & `GET /api/resume/history` (`JOB_SEEKER`)
- **AI Mock Interviews**:
  - `POST /api/mock-interviews`, `POST /api/mock-interviews/{id}/answer`, `POST /api/mock-interviews/{id}/finish`, `GET /api/mock-interviews`, `GET /api/mock-interviews/{id}` (`JOB_SEEKER`)
- **Recorded & Live WebRTC Video Interviews**:
  - `POST /api/recruiter/applications/{id}/video-interview` & `PATCH /api/recruiter/video-interviews/{id}/review` (`RECRUITER`)
  - `GET /api/video-interviews/me`, `GET /api/video-interviews/{id}`, `POST /api/video-interviews/{id}/answers` (multipart WebM/MP4, max 50 MB / 120s)
  - `GET /api/files/videos/{fileName}` (HTML5 `<video>` stream)
  - `POST /api/recruiter/applications/{id}/live-interview` (`RECRUITER`)
  - `GET /api/live-interviews/me`, `GET /api/live-interviews/room/{roomCode}`, `PATCH /api/live-interviews/room/{roomCode}/end`
- **Real-Time Chat & STOMP WebSocket (`/ws`)**:
  - STOMP Endpoint: `ws://localhost:8080/ws` (validates `Authorization: Bearer <JWT>` on `CONNECT`)
  - Chat Send: `/app/chat.send`, Typing: `/app/chat.typing`, User Queue: `/user/queue/messages`
  - WebRTC Signaling: `/app/live/{roomCode}/signal` -> `/topic/live/{roomCode}` (verified 2-participant ownership)
  - REST: `GET /api/chat/conversations`, `POST /api/chat/conversations` (`RECRUITER` starts), `GET /api/chat/conversations/{id}/messages`, `POST /api/chat/conversations/{id}/messages`, `PATCH /api/chat/conversations/{id}/read`
- **Analytics**:
  - `GET /api/analytics/me?days=30` (`JOB_SEEKER`)
  - `GET /api/recruiter/analytics?days=30` & `GET /api/recruiter/candidates/{id}/screening` (`RECRUITER`)
  - `GET /api/admin/analytics?days=30` (`ADMIN`)

