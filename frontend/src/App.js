import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import '@/App.css';

// Pages
import LandingPage from '@/pages/LandingPage';
import CustomerDashboard from '@/pages/CustomerDashboard';
import RestaurantDetail from '@/pages/RestaurantDetail';
import OrderTracking from '@/pages/OrderTracking';
import DeliveryDashboard from '@/pages/DeliveryDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import AuthPage from '@/pages/AuthPage';

// Theme Provider
import { ThemeProvider } from '@/components/ThemeProvider';
import { CartProvider } from '@/contexts/CartContext';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Load user from localStorage
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <ThemeProvider defaultTheme="light">
      <CartProvider>
        <BrowserRouter>
          <div className="App" dir="rtl">
          <Routes>
            <Route path="/" element={<LandingPage user={user} onLogout={handleLogout} />} />
            <Route path="/auth" element={<AuthPage onLogin={handleLogin} />} />
            
            {/* Customer Routes */}
            <Route 
              path="/dashboard" 
              element={user && user.role === 'customer' ? 
                <CustomerDashboard user={user} onLogout={handleLogout} /> : 
                <Navigate to="/auth" />} 
            />
            <Route 
              path="/restaurant/:id" 
              element={user ? <RestaurantDetail user={user} /> : <Navigate to="/auth" />} 
            />
            <Route 
              path="/order/:id" 
              element={user ? <OrderTracking user={user} /> : <Navigate to="/auth" />} 
            />
            
            {/* Delivery Routes */}
            <Route 
              path="/delivery" 
              element={user && user.role === 'delivery' ? 
                <DeliveryDashboard user={user} onLogout={handleLogout} /> : 
                <Navigate to="/auth" />} 
            />
            
            {/* Admin Routes */}
            <Route 
              path="/admin" 
              element={user && user.role === 'admin' ? 
                <AdminDashboard user={user} onLogout={handleLogout} /> : 
                <Navigate to="/auth" />} 
            />
          </Routes>
          <Toaster position="top-center" richColors />
        </div>
      </BrowserRouter>
      </CartProvider>
    </ThemeProvider>
  );
}

export default App;