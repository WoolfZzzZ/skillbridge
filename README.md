# SkillBridge — Freelance Project Marketplace

SkillBridge is an enterprise-grade full-stack freelance project marketplace connecting **clients** who post technical projects with **freelancers** who discover projects, submit bids, deliver work, and track their careers in real time.

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js (Vite) | Single-page application, interactive UI, state management |
| **Styling** | Tailwind CSS + Lucide Icons | Responsive, modern utility-first marketplace styling |
| **Backend** | Node.js + Express.js | Modular REST API engine, controller-service-model pattern |
| **Database** | MongoDB + Mongoose | Scalable document store with compound indexing & constraints |
| **Real-Time** | Socket.IO | Bi-directional WebSocket notification & event dispatch pipeline |
| **Authentication** | JWT (JSON Web Tokens) + Bcrypt | Secure role-based auth, password hashing, and route protection |

---

## Core Capabilities

- **Role-Based Authorization**: Strict boundary enforcement between `CLIENT` and `FREELANCER` roles at both API and UI levels.
- **Client Project Management**: Create, edit, cancel, and monitor project statuses (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
- **Debounced Marketplace Discovery**: Multi-parameter search (title, description, skills) with ~400ms debouncing, category/budget filters, deterministic sorting, and server-side pagination.
- **Proposal & Contract System**: Freelancers submit proposals with bid amounts, estimated delivery times, and cover letters. Duplicate submissions are strictly prevented.
- **Real-Time Socket.IO Synchronization**: Instant alerts for `new_proposal`, `proposal_accepted`, `proposal_rejected`, `project_status_changed`, and `work_submitted`.
- **Workflow & Deliverable Handover**: Assigned freelancers submit work URLs and notes; clients review deliverables and grant final completion sign-off with full audit event logging.
- **Executive Dashboards**: Dedicated metrics and activity streams tailored for both clients and freelancers.
- **Security & OWASP Hardening**: HTTP security headers (`nosniff`, `DENY`, `XSS`, `HSTS`), password hash exclusion, ReDoS-safe regex escaping, and brute-force rate limiting.

---

## Directory Structure

```text
Projects/
├── ARCHITECTURE.md                  # Comprehensive architectural blueprint
├── README.md                        # Documentation & setup guide
├── package.json                     # Root orchestration scripts
│
├── client/                          # React Frontend (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── components/              # Common UI, Marketplace, Proposals, Dashboard
│   │   ├── context/                 # AuthContext, SocketContext, ToastContext
│   │   ├── hooks/                   # useDebounce, etc.
│   │   ├── pages/                   # Home, Login, Register, Marketplace, Details, Dashboards
│   │   ├── routes/                  # ProtectedRoute
│   │   ├── services/                # Axios API services (auth, project, proposal, notification)
│   │   ├── App.jsx                  # Master router and context provider tree
│   │   └── main.jsx                 # Client entry point
│   ├── package.json
│   └── vite.config.js
│
└── server/                          # Node.js + Express Backend API
    ├── config/                      # Environment variables & MongoDB connection
    ├── controllers/                 # auth, project, proposal, notification, dashboard
    ├── middleware/                  # auth, role, error, validation, security
    ├── models/                      # User, Project, Proposal, Notification, ProjectEvent
    ├── routes/                      # REST endpoint route declarations
    ├── services/                    # Business logic, query engine, lifecycle transitions
    ├── sockets/                     # Socket.IO connection handler & user/project rooms
    ├── utils/                       # apiResponse, generateToken
    ├── validators/                  # express-validator rule definitions
    ├── app.js                       # Express app configuration
    ├── server.js                    # HTTP + WebSocket listener bootstrap
    ├── test-master.js               # End-to-end master test suite (npm test)
    └── package.json
```

---

## Prerequisites

- **Node.js**: v18.0.0 or later (Tested on Node.js v24.19.0 LTS)
- **MongoDB**: Community Server v6.0 or later (Running locally on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)
- **NPM**: v9.0.0 or later

---

## Quick Start & Installation

### 1. Clone or Open Workspace

```bash
cd C:\Users\Ashutosh\OneDrive\Desktop\Projects
```

### 2. Configure Environment Variables

**Backend (`server/.env`):**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/skillbridge
JWT_SECRET=skillbridge_jwt_super_secret_production_key_2026
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Install Dependencies

Install backend dependencies:
```bash
cd server
npm install
```

Install frontend dependencies:
```bash
cd ../client
npm install
```

---

## Running the Application

### Start Backend API Server

```bash
cd server
npm run dev
```
*Server starts on `http://localhost:5000` with MongoDB and Socket.IO active.*

### Start Frontend Client

In a separate terminal:
```bash
cd client
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

---

## Running the Automated Test Suite

SkillBridge includes an end-to-end integration and regression test runner verifying all 9 lifecycle phases:

```bash
cd server
npm test
```

### Verification Scope:
- **Phase 1**: Database connectivity & health checks
- **Phase 2**: User registration, password hashing & JWT generation
- **Phase 3**: Authenticated Socket.IO connection & ping/pong diagnostics
- **Phase 4**: Project creation & debounced multi-parameter search
- **Phase 5**: Freelancer proposal submission & real-time client alert
- **Phase 6**: Proposal acceptance, project status transition to `IN_PROGRESS`
- **Phase 7**: Deliverables handover & client completion sign-off (`COMPLETED`)
- **Phase 8**: Client & Freelancer dashboard synchronization & cross-role security guards
- **Phase 9**: Notification reading & automatic test entity cleanup

---

## Pre-Seeded Demo Test Accounts

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Client** | `client@example.com` | `Password123!` | Create projects, review proposals, hire talent, mark completion |
| **Freelancer** | `freelancer@example.com` | `Password123!` | Discover projects, submit proposals, track status, submit work |

---

## API Reference Summary

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a new `CLIENT` or `FREELANCER`
- `POST /api/auth/login` — Authenticate and obtain JWT
- `GET /api/auth/me` — Inspect active user profile (Protected)

### Projects (`/api/projects`)
- `GET /api/projects` — Search, filter, and paginate marketplace projects
- `POST /api/projects` — Create project (Client)
- `GET /api/projects/my-projects` — View client's created projects (Client)
- `GET /api/projects/:id` — Retrieve project details & audit event timeline
- `PUT /api/projects/:id` — Update project terms (Client owner)
- `DELETE /api/projects/:id` — Delete / cancel project (Client owner)
- `PATCH /api/projects/:id/status` — Transition project status (Client owner)
- `POST /api/projects/:id/submit-work` — Submit work deliverables (Assigned Freelancer)

### Proposals (`/api/proposals` & `/api/projects/:id/proposals`)
- `POST /api/projects/:id/proposals` — Submit proposal bid (Freelancer)
- `GET /api/projects/:id/proposals` — View received proposals (Client owner)
- `GET /api/proposals/my` — View submitted proposals (Freelancer)
- `GET /api/proposals/:id` — Proposal detail view (Author or Client owner)
- `PATCH /api/proposals/:id/status` — Accept or reject proposal (Client owner)
- `DELETE /api/proposals/:id` — Withdraw pending proposal (Freelancer author)

### Dashboards (`/api/dashboard`)
- `GET /api/dashboard/client` — Executive metrics, recent proposals, and activity (Client)
- `GET /api/dashboard/freelancer` — Career metrics, active contracts, and recommendations (Freelancer)

### Notifications (`/api/notifications`)
- `GET /api/notifications` — Paginated notification history (Protected)
- `GET /api/notifications/unread-count` — Count unread notifications (Protected)
- `PATCH /api/notifications/:id/read` — Mark notification as read (Protected)
- `PATCH /api/notifications/read-all` — Mark all notifications as read (Protected)

---

## Production Build

To bundle the frontend for production:

```bash
cd client
npm run build
```

Production assets are generated in `client/dist/` with gzip compression and code splitting.

---

## License

MIT License &copy; 2026 SkillBridge. All rights reserved.
