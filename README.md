# ProjectHub

A full-stack project management system built for academic institutions to manage final year projects, supervision requests, and file submissions between students, teachers, and administrators.

## Tech Stack

**Frontend**
- React 18 with Vite
- Tailwind CSS
- Framer Motion
- React Router v6
- Axios
- React Query
- React Hot Toast

**Backend**
- Node.js with Express
- MongoDB with Mongoose
- JWT Authentication
- Multer for file uploads
- bcrypt for password hashing

## Features

**Student**
- Create and manage multiple projects
- Add GitHub repository, live demo, and documentation links
- Send supervision requests to teachers for specific projects
- Upload and manage project files organized by project
- Track request status and project approval

**Teacher**
- View all supervised projects
- Accept or reject supervision requests
- Access project files uploaded by students
- Manage student supervision

**Admin**
- Full user management (create, edit, delete)
- View all projects with student-teacher relationships
- System-wide analytics and statistics

**General**
- JWT-based authentication with httpOnly cookies
- Role-based access control
- 8 color themes with light and dark mode
- Framer Motion page transitions and animations
- Responsive design for all screen sizes
- File upload with drag and drop support

## Project Structure

```
Projecthub/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── components/    # Layout, ColorPicker, PageTransition, AnimatedCard
│   │   ├── context/       # AuthContext, ThemeContext
│   │   ├── pages/         # Dashboard, Projects, Requests, Files, Profile, Admin
│   │   └── services/      # Axios API service
│   └── package.json
│
├── server/                # Express backend
│   ├── config/           # MongoDB connection
│   ├── controllers/      # auth, project, request, file, user, AI
│   ├── middlewares/      # auth guard, error handler, asyncHandler
│   ├── models/           # User, Project, Request, File, AIReview
│   ├── router/           # API route definitions
│   ├── utils/            # generateToken, aiService
│   ├── uploads/          # Uploaded files storage
│   └── seedData.js       # Demo data seeder
│
└── package.json          # Root with concurrently scripts
```

## Getting Started

### Prerequisites
- Node.js v16+
- MongoDB v5+

### Installation

```bash
# Install server dependencies
npm install

# Install client dependencies
cd client && npm install && cd ..
```

### Environment Variables

**server/.env**
```
PORT=3000
FRONTEND_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/projecthub
COOKIE_EXPIRE=7
JWT_SECRET=your_secret_here
JWT_EXPIRE=7d
```

**client/.env**
```
VITE_API_URL=http://localhost:3000/api/v1
```

### Seed Database

```bash
npm run seed
```

### Start Development

```bash
npm run dev
```

This starts both the backend on port 3000 and frontend on port 5173 concurrently.

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000/api/v1

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/login | Login user |
| POST | /api/v1/auth/register | Register user |
| GET | /api/v1/auth/logout | Logout user |
| GET | /api/v1/auth/me | Get current user |
| GET | /api/v1/projects | Get all projects |
| POST | /api/v1/projects | Create project |
| GET | /api/v1/projects/my-projects | Get user projects |
| PUT | /api/v1/projects/:id/status | Update project status |
| DELETE | /api/v1/projects/:id | Delete project |
| GET | /api/v1/requests | Get requests |
| POST | /api/v1/requests | Send request |
| PUT | /api/v1/requests/:id/respond | Respond to request |
| GET | /api/v1/files | Get files |
| POST | /api/v1/files/upload | Upload file |
| GET | /api/v1/files/:id/download | Download file |
| DELETE | /api/v1/files/:id | Delete file |
| GET | /api/v1/users | Get all users (Admin) |
| PUT | /api/v1/users/profile | Update profile |

