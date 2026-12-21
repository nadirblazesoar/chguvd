> 📈 **free trading signals — daily picks** — [subscribe here](https://194-242-56-10.sslip.io/m/gh)

# EventSphere

A full-stack platform for managing expos and trade shows for organizers, exhibitors, and attendees. It includes an expo directory, interactive floor plans, booth inventory with atomic claiming and an admin approval queue, ticketing, sessions, and workshops.

**Live demo:** https://eventsphere-frontend-eight.vercel.app
**Backend API:** https://eventsphere-backend-8jlv.onrender.com

## What it does

- **Three role portals** — Admin/Organizer, Exhibitor, and Attendee each have a dedicated dashboard and permissions.
- **Booth system** — The admin first creates the booth inventory (50 booths per expo). An exhibitor claims a booth via an atomic conditional update, which ensures the same booth cannot be claimed twice. The admin can then approve the claim (the booth remains with the exhibitor), reject it (the booth is released), or assign a booth directly. Booth statuses are colour-coded on the floor plan.
- **Public directory** — 10 real Pakistani expos (Nov 2026 – Mar 2027), 500 booths, and 140 exhibitor companies are searchable without an account.
- **Ticketing, sessions, and workshops** — Attendees can browse schedules and book; exhibitors can manage staff for each booth.
- **Private documents** — Exhibitor compliance documents remain protected by role-based access.

The backend has undergone a full security and correctness audit (44 fixes: validation on every body-accepting route, authorization scoping, atomic writes) and includes 39 automated test suites.

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, Three.js (WebGL landing), Lenis
- **Backend:** Node.js, Express 5, Mongoose, JWT auth, Zod validation, Helmet, Multer, Nodemailer, Swagger
- **Database:** MongoDB Atlas
- **Deployed on:** Vercel (frontend) and Render (backend)

## Repository layout

```
backend/    Express API (deployed on Render, root directory: backend)
frontend/   React app (deployed on Vercel, root directory: frontend)
```

## Demo accounts

The live demo is seeded with showcase data (442 accounts). Use these to look around:

| Role      | Email                     | Password       |
|-----------|---------------------------|----------------|
| Admin     | admin.demo@example.com    | Admin@123      |
| Exhibitor | exhibitor.demo@example.com| Exhibitor@123  |
| Attendee  | attendee.demo@example.com | Attendee@123   |

## Run it locally

Backend:

```bash
cd backend
cp .env.example .env   # fill in your MongoDB URI and secrets
npm install
npm start              # http://localhost:5000
```

Frontend:

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

If the backend is not at the default `http://localhost:5000/api`, set `VITE_API_URL` in the frontend environment to your backend's `/api` URL.

---

Built by **Muhammad Shees** · © 2026 Muhammad Shees. All Rights Reserved.

---

### 📡 Follow

free trading signals — daily picks → https://194-242-56-10.sslip.io/m/gh
