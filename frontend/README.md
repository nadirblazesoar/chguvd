# EventSphere Frontend - React Web Application

A modern, responsive React web application for EventSphere Management platform, featuring interactive UI for expo browsing, booth selection, ticketing, and communication.

## 📋 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

**Application runs on**: `http://localhost:5173`

---

## ✨ Key Features

- 🔐 **Role-Based Access**: Admin, Exhibitor, and Attendee roles
- 🎪 **Expo Management**: Browse, create, and manage events
- 🎪 **Booth Selection**: Interactive floor plan with booth booking
- 🎟️ **Ticketing**: Event registration with multiple ticket types
- 📅 **Schedule Management**: Browse and bookmark sessions
- 🔍 **Exhibitor Search**: Advanced filtering and discovery
- 💬 **Communication**: Direct messaging and inquiry system
- 📊 **Analytics Dashboard**: Real-time event metrics
- 📱 **Fully Responsive**: Works on desktop, tablet, and mobile
- ⚡ **Smooth Animations**: Framer Motion and GSAP integration

---

## 🛠️ Technology Stack

| Technology | Purpose | Version |
|-----------|---------|---------|
| React | UI Library | 19.2.0 |
| Vite | Build Tool | 7.2.4 |
| Tailwind CSS | Styling | 4.1.18 |
| React Router | Routing | 7.11.0 |
| Axios | API Client | 1.13.2 |
| Framer Motion | Animations | 12.24.9 |
| React Toastify | Notifications | 11.0.5 |
| GSAP | Advanced Animations | 3.14.2 |
| ESLint | Code Quality | 9.39.1 |

---

## 📁 Project Structure

```
src/
├── components/          # Reusable React components (25+)
├── pages/              # Full page components (6)
├── layout/             # Layout wrappers (2)
├── config/             # Configuration files
├── api.js              # Axios instance
├── App.jsx             # Main routing
├── main.jsx            # Entry point
└── index.css           # Global styles
```

**Key Components**:
- `ProtectedRoute`: Route protection by role
- `SmoothScroll`: App-wide smooth scrolling
- `AdminDashboard`: Admin control center
- `ExhibitorDashboard`: Exhibitor management
- `AttendeeDashboard`: Attendee event interface
- `BoothSelectionPortal`: Interactive booth booking
- `ExhibitorSearchPortal`: Advanced search
- `AnalyticsPanel`: Event metrics display
- `DocumentManagement`: File upload interface
- `CommunicationHub`: Messaging platform

---

## 🔧 Configuration

### API Connection
Edit `src/config/api.js`:
```javascript
export const API_BASE_URL = 'http://localhost:5000/api';
```

For production, update to your API endpoint.

### Environment Variables (Future)
Create `.env.local`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_APP_NAME=EventSphere
```

---

## 📄 Pages Overview

| Page | Route | Access | Purpose |
|------|-------|--------|---------|
| Landing | `/` | Public | Homepage |
| Auth | `/auth` | Public | Login/Register |
| Admin Dashboard | `/admin` | Admin | Event Management |
| Exhibitor Dashboard | `/exhibitor` | Exhibitor | Booth Management |
| Attendee Dashboard | `/attendee` | Attendee | Event Browsing |
| Communication | `/communication` | Authenticated | Messaging |
| Schedule | `/schedule-management` | Admin | Schedule Creation |

---

## 🎨 Styling

- **Framework**: Tailwind CSS 4.1.18
- **Custom Config**: `tailwind.config.js`
- **PostCSS**: `postcss.config.js`
- **Global Styles**: `src/index.css`

### Color Palette
```
Primary: #3B82F6 (Blue)
Secondary: #8B5CF6 (Purple)
Success: #10B981 (Green)
Warning: #F59E0B (Yellow)
Error: #EF4444 (Red)
```

---

## 🔗 API Integration

### Authentication
```javascript
// Login
POST /api/auth/login
{ email, password }

// Register
POST /api/auth/register
{ name, email, password, role, companyName }
```

### Data Fetching
```javascript
import api from './api';

const response = await api.get('/expos');
const newExpo = await api.post('/expos', expoData);
```

### Token Management
```javascript
// Stored in localStorage
localStorage.setItem('token', response.token);

// Auto-attached to requests via interceptor
Authorization: Bearer <token>
```

---

## 🛣️ Routing

All routes protected by role:

```jsx
<Route 
  path="/admin" 
  element={
    <ProtectedRoute allowedRoles={['admin']}>
      <AdminDashboard />
    </ProtectedRoute>
  } 
/>
```

---

## 🔔 Notifications

Using React Toastify:

```javascript
import { toast } from 'react-toastify';

toast.success('Success!');
toast.error('Error!');
toast.info('Info');
```

---

## 📦 Available Scripts

```bash
npm run dev      # Start dev server (port 5173)
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| Blank page | Clear cache: `rm -rf .vite node_modules` |
| API errors | Verify backend running on port 5000 |
| Styles missing | Check Tailwind is compiled: `npm run build` |
| Port in use | Change port in `vite.config.js` |

---

## 🚀 Deployment

### Build for Production
```bash
npm run build  # Creates dist/ folder
```

### Deploy Static Files
1. Upload `dist/` folder to web server
2. Configure server for SPA routing (all requests → index.html)
3. Update `API_BASE_URL` to production API
4. Deploy and verify

### Example Nginx Config
```
server {
  listen 80;
  root /path/to/dist;
  
  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

---

## 💡 Code Style

- **Components**: PascalCase (e.g., `AdminDashboard.jsx`)
- **Functions**: camelCase (e.g., `handleClick()`)
- **CSS**: Tailwind utility classes
- **State**: React hooks (useState, useEffect, etc.)

---

## 📞 Development Team

**Project**: EventSphere Management V3.0  
**Status**: ✅ Production Ready  
**Last Updated**: January 11, 2026

---

## 🔗 Related Documentation

- [Backend API Docs](../eventsphere-backend/README.md)
- [Project Audit Report](../PROJECT_AUDIT_REPORT.md)
- [Swagger API Docs](http://localhost:5000/api-docs)

---

## Author

Built by **Muhammad Shees** — © 2026 — All Rights Reserved — see LICENSE.

