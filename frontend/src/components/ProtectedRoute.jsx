// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * @component ProtectedRoute
 * @description Secure wrapper for routes. Prevents unauthorized access.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('role');
  const location = useLocation();

  // 1. Agar Token nahi hai -> Seedha Login (Auth) page par bhejo
  if (!token) {
    // 'state={{ from: location }}' ka matlab hai ke login ke baad 
    // user wapis isi page par aaye jahan wo jana chahta tha.
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // 2. Role Check: Agar Admin Exhibitor ke page par jaye ya vice-versa
  // Hum check karte hain ke kya allowedRoles array mein user ka role hai.
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    console.warn(`Access Denied: Role ${userRole} is not authorized for this route.`);
    
    // Fallback logic: Role ke hisaab se sahi dashboard par redirect karo
    const redirectPath = userRole === 'admin' ? '/admin-console' : '/portal';
    return <Navigate to={redirectPath} replace />;
  }

  // 3. Sab theek hai? Toh content dikhao
  // Humne wrapper div mein 'overflow-x-hidden' dala hai taaki responsive masle na hon.
  return (
    <div className="animate-in fade-in slide-in-from-right-2 duration-500 overflow-x-hidden">
      {children}
    </div>
  );
};

export default ProtectedRoute;