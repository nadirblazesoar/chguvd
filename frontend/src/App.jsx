// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Layouts & Components
import ProtectedRoute from './components/ProtectedRoute';
import SmoothScroll from './components/SmoothScroll';

// Pages
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/AdminDashboard';
import ExhibitorDashboard from './pages/ExhibitorDashboard';
import AttendeeDashboard from './pages/AttendeeDashboard';

/**
 * App Component
 * The central routing hub of EventSphere.
 * Integrated with: Smooth Scrolling, Role-Based Protection, and Responsive Layouts.
 */
function App() {
  return (
    <Router>
      {/* English Comment: SmoothScroll wraps the entire application 
        to ensure buttery-smooth motion on all routes.
      */}
      <SmoothScroll>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Landing />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* English Comment: Protected Admin Route. 
            Only users with 'admin' role can access this entry point.
          */}
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />

          {/* English Comment: Protected Exhibitor Route. 
            The ExhibitorDashboard handles its own layout internally using ExhibitorLayout.
          */}
          <Route 
            path="/exhibitor" 
            element={
              <ProtectedRoute allowedRoles={['exhibitor']}>
                <ExhibitorDashboard />
              </ProtectedRoute>
            } 
          />

          {/* English Comment: Protected Attendee Route.
          */}
          <Route 
            path="/attendee" 
            element={
              <ProtectedRoute allowedRoles={['attendee']}>
                <AttendeeDashboard />
              </ProtectedRoute>
            } 
          />

          {/* English Comment: Catch-all Redirect.
            Redirects any unknown URL back to landing or auth.
          */}
          <Route path="*" element={<Landing />} />
        </Routes>
      </SmoothScroll>
      <ToastContainer position="top-right" autoClose={3000} theme="light" />
    </Router>
  );
}

export default App;