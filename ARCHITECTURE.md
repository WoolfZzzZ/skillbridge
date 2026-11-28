# SkillBridge — System Architecture & Technical Specifications

SkillBridge is a scalable, real-time freelance project marketplace built on the MERN stack (MongoDB, Express.js, React.js, Node.js) with Tailwind CSS and Socket.IO.

---

## 1. Overall System Architecture

SkillBridge follows a decoupled client-server architecture with dual communication channels:
1. **Synchronous HTTP/REST API:** For CRUD operations, authentication, queries, pagination, and persistent state mutations.
2. **Asynchronous WebSockets (Socket.IO):** For bi-directional, real-time event streaming (instant proposal alerts, project status changes, and notification counter updates).

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (React + Tailwind CSS)"]
        UI["React SPA (Vite / React Router)"]
        AuthContext["Auth Context (JWT In-Memory + LocalStorage Backup)"]
        SocketClient["Socket.IO Client Service"]
        QueryState["Marketplace State (Debounce, Filters, Pagination)"]
    end

    subgraph GatewayLayer ["Network & Security Layer"]
        CORS["CORS Policy Middleware"]
        AuthMid["JWT Auth Middleware (Bearer Token)"]
        RoleMid["Role-Based Guard Middleware (CLIENT / FREELANCER)"]
        SocketAuth["Socket.IO Handshake Auth Middleware"]
    end

    subgraph ServerLayer ["Backend Layer (Node.js + Express.js)"]
        RestRouter["Express REST Routers"]
        Controllers["Controllers (HTTP Request/Response handling)"]
        Services["Business Services Layer"]
        SocketHandler["Socket.IO Event Handlers & Room Manager"]
    end

    subgraph DataLayer ["Data Layer (MongoDB)"]
        UserCol[("users")]
        ProjectCol[("projects")]
        ProposalCol[("proposals")]
        NotifCol[("notifications")]
        EventCol[("projectEvents")]
    end

    UI -->|REST Requests + JWT| CORS
    CORS --> AuthMid
    AuthMid --> RoleMid
    RoleMid --> RestRouter
    RestRouter --> Controllers
    Controllers --> Services
    Services --> UserCol
    Services --> ProjectCol
    Services --> ProposalCol
    Services --> NotifCol
    Services --> EventCol

    SocketClient -->|WebSocket Connect + Handshake JWT| SocketAuth
    SocketAuth --> SocketHandler
    Services -->|Trigger Real-time Events| SocketHandler
    SocketHandler -->|Emit to User Room `user:<userId>`| SocketClient
```

---

## 2. Frontend / Backend Interaction Architecture

1. **Authentication Flow:**
   - Frontend sends credentials to `POST /api/auth/login` or `POST /api/auth/register`.
   - Backend validates with `bcryptjs`, issues signed JWT containing `{ id, email, role }`.
   - Frontend stores token in `localStorage` and memory (`AuthContext`), setting default Axios authorization header `Authorization: Bearer <token>`.
   - Socket client immediately establishes connection with auth payload: `{ auth: { token } }`.

2. **Marketplace Discovery Flow:**
   - User types search keywords or adjusts filters (category, min/max budget, skills, sort, page).
   - Custom hook `useDebounce(searchQuery, 400)` delays query execution until 400ms after last keystroke.
   - Axios queries `GET /api/projects?search=...&category=...&minBudget=...&maxBudget=...&skills=...&status=OPEN&sort=newest&page=1&limit=10`.
   - Backend executes indexed MongoDB query with `$text` / regex and projection, returning paginated payload.

3. **Proposal Submission & Real-time Flow:**
   - Freelancer submits proposal via `POST /api/projects/:id/proposals`.
   - Server validates project is `OPEN`, verifies freelancer has no existing active proposal, and persists proposal.
   - Server creates notification in DB and dispatches `new_proposal` event to client's socket room (`user:<clientId>`).
   - Client's UI receives instant notification toast and updates proposals counter without refreshing.

---

## 3. Directory & Folder Structure

### Backend (`server/`)
```text
server/
├── config/
│   ├── db.js                 # Mongoose connection & error logging
│   └── environment.js        # Environment variables validation & defaults
├── controllers/
│   ├── authController.js     # Register, Login, Current User (me)
│   ├── projectController.js  # Create, Get, Update, Delete, Status
│   ├── proposalController.js # Submit, List, Accept, Reject, Withdraw
│   ├── notificationController.js # Fetch, Mark read, Mark all read
│   └── userController.js     # User profile retrieval and stats
├── middleware/
│   ├── authMiddleware.js     # JWT verification middleware
│   ├── roleMiddleware.js     # Strict role verification (CLIENT / FREELANCER)
│   ├── errorMiddleware.js    # Global centralized error handler
│   └── validationMiddleware.js # Input schema validation middleware
├── models/
│   ├── User.js               # User schema, bcrypt hash hook, methods
│   ├── Project.js            # Project schema, search indexes, status enums
│   ├── Proposal.js           # Proposal schema, compound unique indexes
│   ├── Notification.js       # Real-time and persistent notification schema
│   └── ProjectEvent.js       # Audit timeline log schema for projects
├── routes/
│   ├── authRoutes.js         # /api/auth routes
│   ├── projectRoutes.js      # /api/projects routes
│   ├── proposalRoutes.js     # /api/proposals routes
│   ├── notificationRoutes.js # /api/notifications routes
│   └── userRoutes.js         # /api/users routes
├── services/
│   ├── projectService.js     # Filtering, pagination, and projection logic
│   ├── proposalService.js    # Proposal state transitions and constraints
│   └── notificationService.js# DB persistence + Socket.IO dispatch
├── sockets/
│   ├── socketAuth.js         # Socket.IO JWT authentication middleware
│   └── socketHandler.js      # Room join (`user:<id>`), disconnect, event registry
├── utils/
│   ├── apiResponse.js        # Standardized API response builder { success, data, message }
│   └── generateToken.js      # JWT token signer with expiration
├── validators/
│   ├── authValidators.js     # Input validators for registration & login
│   ├── projectValidators.js  # Input validators for project creation/update
│   └── proposalValidators.js # Input validators for proposals
├── app.js                    # Express application setup, middlewares, routes
└── server.js                 # HTTP server + Socket.IO initialization & port listening
```

### Frontend (`client/`)
```text
client/
├── public/
│   └── favicon.svg           # Application branding icon
├── src/
│   ├── assets/               # Static images, svg illustrations
│   ├── components/
│   │   ├── common/           # Navbar, Footer, Sidebar, Modal, StatusBadge, Button, Input
│   │   ├── marketplace/      # SearchBar, ProjectFilters, ProjectCard, Pagination
│   │   ├── proposals/        # ProposalCard, ProposalFormModal, ProposalList
│   │   ├── dashboard/        # StatCard, RecentActivity, QuickActions
│   │   └── notifications/    # NotificationDropdown, NotificationItem
│   ├── context/
│   │   ├── AuthContext.jsx   # Global user state, login/logout handlers
│   │   └── SocketContext.jsx # Socket instance, connection state, real-time listeners
│   ├── hooks/
│   │   ├── useDebounce.js    # Generic debounce hook for search inputs
│   │   ├── useProjects.js    # Project marketplace fetching & filter state
│   │   └── useNotifications.js # Notification polling & real-time update sync
│   ├── layouts/
│   │   ├── MainLayout.jsx    # Public & standard navbar/footer layout
│   │   └── DashboardLayout.jsx # Authenticated sidebar + topbar dashboard layout
│   ├── pages/
│   │   ├── HomePage.jsx      # Landing hero, platform value prop, feature showcase
│   │   ├── LoginPage.jsx     # Client & Freelancer authentication
│   │   ├── RegisterPage.jsx  # Role-selectable onboarding
│   │   ├── MarketplacePage.jsx # Project search, filters, pagination
│   │   ├── ProjectDetailsPage.jsx # Details, proposal submission, proposal reviews
│   │   ├── CreateProjectPage.jsx # Client project creator form
│   │   ├── EditProjectPage.jsx   # Client project editor form
│   │   ├── ClientDashboard.jsx   # Client metrics, active projects, received proposals
│   │   ├── FreelancerDashboard.jsx # Freelancer metrics, submitted bids, active gigs
│   │   ├── MyProjectsPage.jsx    # Client project management table
│   │   ├── MyProposalsPage.jsx   # Freelancer application tracking table
│   │   ├── NotificationsPage.jsx # Full notifications view
│   │   └── NotFoundPage.jsx      # 404 error page
│   ├── routes/
│   │   ├── AppRoutes.jsx     # Route definition & lazy loading
│   │   └── ProtectedRoute.jsx# Role-gated route wrapper
│   ├── services/
│   │   ├── api.js            # Axios client with base URL & JWT request interceptor
│   │   ├── authService.js    # Auth HTTP endpoints
│   │   ├── projectService.js # Projects HTTP endpoints
│   │   ├── proposalService.js# Proposals HTTP endpoints
│   │   └── notificationService.js # Notifications HTTP endpoints
│   ├── utils/
│   │   ├── formatters.js     # Currency ($), relative dates, string truncators
│   │   └── constants.js      # Enums for statuses, categories, default limits
│   ├── App.jsx               # Root application component with Context Providers
│   ├── index.css             # Tailwind base, components, and utilities
│   └── main.jsx              # React 18 DOM root rendering
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## 4. MongoDB Collections & Schemas

### 1. `users` Collection
Stores user profiles, roles, and credentials.
```javascript
{
  _id: ObjectId,
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  password: { type: String, required: true, minlength: 6 }, // bcrypt hashed
  role: { type: String, enum: ['CLIENT', 'FREELANCER'], required: true },
  bio: { type: String, default: '' },
  skills: [{ type: String }], // Primarily used by freelancers
  hourlyRate: { type: Number, default: 0 },
  companyName: { type: String, default: '' }, // Primarily used by clients
  avatar: { type: String, default: '' },
  createdAt: ISODate,
  updatedAt: ISODate
}
```

### 2. `projects` Collection
Stores freelance opportunities posted by clients.
```javascript
{
  _id: ObjectId,
  title: { type: String, required: true, trim: true, index: 'text' },
  description: { type: String, required: true, index: 'text' },
  category: { 
    type: String, 
    required: true, 
    enum: ['Web Development', 'Mobile Apps', 'UI/UX Design', 'Backend & API', 'DevOps & Cloud', 'AI & Machine Learning', 'Writing & Translation'],
    index: true 
  },
  skillsRequired: [{ type: String, index: true }],
  budget: { type: Number, required: true, min: 1, index: true },
  deadline: { type: Date, required: true, index: true },
  status: { 
    type: String, 
    enum: ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], 
    default: 'OPEN',
    index: true 
  },
  client: { type: ObjectId, ref: 'User', required: true, index: true },
  assignedFreelancer: { type: ObjectId, ref: 'User', default: null, index: true },
  acceptedProposal: { type: ObjectId, ref: 'Proposal', default: null },
  proposalsCount: { type: Number, default: 0 },
  createdAt: ISODate,
  updatedAt: ISODate
}
```
**Indexes:**
- Compound text index on `{ title: "text", description: "text" }`
- Compound filter index on `{ status: 1, category: 1, budget: 1, createdAt: -1 }`

### 3. `proposals` Collection
Stores applications submitted by freelancers.
```javascript
{
  _id: ObjectId,
  project: { type: ObjectId, ref: 'Project', required: true, index: true },
  freelancer: { type: ObjectId, ref: 'User', required: true, index: true },
  bidAmount: { type: Number, required: true, min: 1 },
  estimatedDays: { type: Number, required: true, min: 1 },
  coverLetter: { type: String, required: true, minlength: 20 },
  status: { 
    type: String, 
    enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'], 
    default: 'PENDING',
    index: true 
  },
  createdAt: ISODate,
  updatedAt: ISODate
}
```
**Constraints:**
- Compound Unique Index: `{ project: 1, freelancer: 1 }` (Prevents duplicate proposals per freelancer on a single project).

### 4. `notifications` Collection
Stores direct alerts for clients and freelancers.
```javascript
{
  _id: ObjectId,
  recipient: { type: ObjectId, ref: 'User', required: true, index: true },
  sender: { type: ObjectId, ref: 'User', required: true },
  type: { 
    type: String, 
    enum: [
      'PROPOSAL_RECEIVED', 
      'PROPOSAL_ACCEPTED', 
      'PROPOSAL_REJECTED', 
      'PROJECT_STATUS_UPDATED',
      'PROJECT_COMPLETED'
    ], 
    required: true 
  },
  project: { type: ObjectId, ref: 'Project', required: true },
  proposal: { type: ObjectId, ref: 'Proposal', default: null },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false, index: true },
  createdAt: ISODate
}
```

### 5. `projectEvents` Collection
Immutable audit log recording every transition in a project's lifecycle.
```javascript
{
  _id: ObjectId,
  project: { type: ObjectId, ref: 'Project', required: true, index: true },
  actor: { type: ObjectId, ref: 'User', required: true },
  action: { 
    type: String, 
    enum: [
      'PROJECT_CREATED', 
      'PROPOSAL_SUBMITTED', 
      'PROPOSAL_ACCEPTED', 
      'PROPOSAL_REJECTED', 
      'PROPOSAL_WITHDRAWN',
      'PROJECT_STARTED', 
      'PROJECT_COMPLETED', 
      'PROJECT_CANCELLED'
    ], 
    required: true 
  },
  metadata: { type: Object, default: {} },
  timestamp: { type: Date, default: Date.now, index: true }
}
```

---

## 5. Authentication Architecture

- **Hashing:** `bcryptjs` with salt rounds = 10. Passwords are never stored in plain text.
- **Tokens:** JSON Web Token (JWT) signed with `JWT_SECRET`, expiring in `7d`. Payload:
  ```json
  {
    "id": "65b...",
    "email": "user@example.com",
    "role": "CLIENT"
  }
  ```
- **Transmission:** Standard HTTP header: `Authorization: Bearer <token>`.
- **Token Invalidation:** Frontend clear storage on logout; backend checks token format and expiration.

---

## 6. Role-Based Authorization Matrix

| Action | Path / Operation | CLIENT | FREELANCER | Anonymous |
| :--- | :--- | :---: | :---: | :---: |
| Register / Login | `POST /api/auth/*` | Allowed | Allowed | Allowed |
| Browse Projects | `GET /api/projects` | Allowed | Allowed | Allowed |
| View Project Details | `GET /api/projects/:id` | Allowed | Allowed | Allowed |
| Create Project | `POST /api/projects` | **Allowed** | Denied (403) | Denied (401) |
| Edit Project | `PUT /api/projects/:id` | **Allowed (Owner only)** | Denied (403) | Denied (401) |
| Delete Project | `DELETE /api/projects/:id` | **Allowed (Owner only)** | Denied (403) | Denied (401) |
| Update Project Status | `PATCH /api/projects/:id/status` | **Allowed (Owner only)** | Denied (403) | Denied (401) |
| Submit Proposal | `POST /api/projects/:id/proposals`| Denied (403) | **Allowed** | Denied (401) |
| View Project Proposals| `GET /api/projects/:id/proposals`| **Allowed (Owner only)** | Denied (403) | Denied (401) |
| View My Proposals | `GET /api/proposals/my` | Denied (403) | **Allowed (Own)** | Denied (401) |
| Accept/Reject Proposal| `PATCH /api/proposals/:id/status`| **Allowed (Owner only)** | Denied (403) | Denied (401) |
| Withdraw Proposal | `DELETE /api/proposals/:id` | Denied (403) | **Allowed (Own only)**| Denied (401) |
| Manage Notifications | `/api/notifications/*` | **Allowed (Own)** | **Allowed (Own)** | Denied (401) |

---

## 7. REST API Architecture & Endpoints

### Standard Response Envelope
All API endpoints return a uniform JSON format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Action completed successfully"
}
```
Error format:
```json
{
  "success": false,
  "error": "Error description message",
  "errors": [ ...optional validation errors... ]
}
```

### Complete Endpoints Specification

#### 1. Authentication (`/api/auth`)
- `POST /api/auth/register`: Onboard client or freelancer (`name, email, password, role, bio, skills, companyName`).
- `POST /api/auth/login`: Authenticate with email and password, returns `{ token, user }`.
- `GET /api/auth/me`: Retrieve current authenticated user profile using token.

#### 2. Projects (`/api/projects`)
- `GET /api/projects`: Public paginated query with debounced search, category, budget, skills, and sorting.
  - Query parameters: `search`, `category`, `skills`, `minBudget`, `maxBudget`, `status`, `sort`, `page`, `limit`.
- `POST /api/projects`: Client creates new project.
- `GET /api/projects/:id`: Get full project detail with client info.
- `PUT /api/projects/:id`: Client updates project (owner only).
- `DELETE /api/projects/:id`: Client cancels/deletes project (owner only).
- `PATCH /api/projects/:id/status`: Client changes project status (`OPEN`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`).
- `GET /api/projects/my-projects`: Client retrieves all projects created by them.

#### 3. Proposals (`/api/proposals`)
- `POST /api/projects/:id/proposals`: Freelancer submits proposal for an `OPEN` project.
- `GET /api/projects/:id/proposals`: Client views all proposals submitted to their project.
- `GET /api/proposals/my`: Freelancer views all their submitted proposals.
- `GET /api/proposals/:id`: Get single proposal detail.
- `PATCH /api/proposals/:id/status`: Client accepts or rejects proposal. Accepting sets project status to `IN_PROGRESS`.
- `DELETE /api/proposals/:id`: Freelancer withdraws pending proposal.

#### 4. Notifications (`/api/notifications`)
- `GET /api/notifications`: Get all notifications for current user with unread counter.
- `PATCH /api/notifications/:id/read`: Mark single notification as read.
- `PATCH /api/notifications/read-all`: Mark all notifications as read.

#### 5. Dashboard Metrics (`/api/users/dashboard`)
- `GET /api/users/dashboard`: Role-aware stats aggregate:
  - For Clients: Total projects, open projects, active projects, completed projects, total proposals received, recent activity.
  - For Freelancers: Total proposals, pending proposals, accepted proposals, active gigs, completed gigs, recent notifications.

---

## 8. Socket.IO Real-Time Architecture

### Handshake Authentication
When connecting, the client provides the JWT token:
```javascript
const socket = io(SERVER_URL, {
  auth: { token: localStorage.getItem('token') }
});
```
The server verifies the JWT:
- Valid token: Attaches `socket.user = decoded` and joins the user into a private room: `user:<userId>`.
- Invalid or expired token: Rejects connection with `Authentication error`.

### Event Matrix

| Event Name | Emitter | Recipient Room | Payload | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `proposal_submitted` | Server (after proposal create) | `user:<clientId>` | `{ project, proposal, notification }` | Notifies client of new proposal |
| `proposal_accepted` | Server (after client accepts) | `user:<freelancerId>`| `{ project, proposal, notification }` | Notifies freelancer their bid won |
| `proposal_rejected` | Server (after client rejects) | `user:<freelancerId>`| `{ project, proposal, notification }` | Notifies freelancer their bid was rejected |
| `project_status_changed` | Server (after status change) | `user:<freelancerId>` & `user:<clientId>` | `{ project, status, notification }` | Notifies both parties on status transitions |
| `notification_received` | Server (generic notification) | `user:<recipientId>` | `{ notification }` | Updates badge counter live |

---

## 9. Search, Filter, Sort & Pagination Architecture

### Debounced Frontend Flow
```mermaid
sequenceDiagram
    participant User
    participant SearchInput as UI Search Input
    participant DebounceHook as useDebounce(300ms)
    participant API as Axios /api/projects
    participant MongoDB as MongoDB ($text / index)

    User->>SearchInput: Types "re"
    SearchInput->>DebounceHook: Value changed
    User->>SearchInput: Types "react"
    SearchInput->>DebounceHook: Value reset timer (300ms)
    Note over DebounceHook: 300ms passes without keystrokes
    DebounceHook->>API: GET /api/projects?search=react&page=1&limit=10
    API->>MongoDB: db.projects.find({ $text: { $search: "react" }, status: "OPEN" })
    MongoDB-->>API: Filtered records + count
    API-->>SearchInput: Render results & pagination controls
```

### Backend Query Engine
```javascript
// Query builder structure
const query = {};
if (search) {
  query.$or = [
    { title: { $regex: search, $options: 'i' } },
    { description: { $regex: search, $options: 'i' } },
    { skillsRequired: { $in: [new RegExp(search, 'i')] } }
  ];
}
if (category && category !== 'All') query.category = category;
if (skills) query.skillsRequired = { $all: skills.split(',') };
if (minBudget || maxBudget) {
  query.budget = {};
  if (minBudget) query.budget.$gte = Number(minBudget);
  if (maxBudget) query.budget.$lte = Number(maxBudget);
}
if (status) query.status = status; else query.status = 'OPEN';

// Sorting mappings
const sortOptions = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  budget_asc: { budget: 1 },
  budget_desc: { budget: -1 },
  deadline: { deadline: 1 }
};
```

---

## 10. Proposal Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING: Freelancer submits proposal
    PENDING --> WITHDRAWN: Freelancer withdraws proposal
    PENDING --> ACCEPTED: Client accepts proposal
    PENDING --> REJECTED: Client rejects proposal
    
    ACCEPTED --> [*]: Project transitions to IN_PROGRESS
    REJECTED --> [*]: Proposal archived
    WITHDRAWN --> [*]: Removed from consideration
```

### Critical Business Invariants:
1. A freelancer can only submit **one active proposal** per project (`project + freelancer` unique constraint).
2. A client **cannot submit proposals to their own project**.
3. Proposals can only be submitted to projects whose status is **`OPEN`**.
4. Accepting a proposal:
   - Sets the proposal status to `ACCEPTED`.
   - Rejects or marks other pending proposals accordingly.
   - Updates project status to `IN_PROGRESS`.
   - Assigns `assignedFreelancer` and `acceptedProposal` on the project.
   - Emits a real-time event to the winning freelancer.

---

## 11. Project Lifecycle & State Machine

```mermaid
stateDiagram-v2
    [*] --> OPEN: Client posts project
    OPEN --> IN_PROGRESS: Proposal accepted
    OPEN --> CANCELLED: Client cancels before accepting
    IN_PROGRESS --> COMPLETED: Client marks completed
    IN_PROGRESS --> CANCELLED: Cancelled due to dispute/agreement
    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## 12. Security & Performance Safeguards

1. **Strict Ownership Verification:**
   - On `PUT /api/projects/:id` or `PATCH /api/projects/:id/status`, verify `project.client.toString() === req.user.id`.
   - On proposal actions, verify only the project owner can accept/reject, and only the proposal author can withdraw.
2. **Lean Queries & Indexes:**
   - Compound indexes on projects and proposals.
   - `.lean()` applied to read-heavy search endpoints to reduce Mongoose document overhead.
3. **Pagination Bound Checks:**
   - Maximum limit clamped to 50 items to prevent resource exhaustion attacks.
4. **Environment Isolation:**
   - Secrets kept in `.env` (`MONGO_URI`, `JWT_SECRET`, `PORT`, `CLIENT_URL`).
