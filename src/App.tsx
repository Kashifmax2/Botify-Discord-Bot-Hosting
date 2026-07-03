import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { UsernameSetup } from './pages/UsernameSetup';
import { Categories } from './pages/Categories';
import { OrderFormPage } from './pages/OrderFormPage';
import { ChatPage } from './pages/ChatPage';
import { AdminDashboard } from './pages/Admin/AdminDashboard';
import { AdminOrders } from './pages/Admin/AdminOrders';
import { AdminChats } from './pages/Admin/AdminChats';
import { AdminCategories } from './pages/Admin/AdminCategories';

function AppContent() {
  return (
    <div className="bg-[#0f172a] font-sans antialiased min-h-screen">
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/username-setup" element={<UsernameSetup />} />
        
        {/* User Protected Routes - Require Login */}
        <Route path="/categories" element={
          <ProtectedRoute requiredRole="user">
            <Categories />
          </ProtectedRoute>
        } />
        <Route path="/order-form/:categoryId" element={
          <ProtectedRoute requiredRole="user">
            <OrderFormPage />
          </ProtectedRoute>
        } />
        <Route path="/chats/:orderId" element={
          <ProtectedRoute requiredRole="user">
            <ChatPage />
          </ProtectedRoute>
        } />
        {/* Fallback for /chats or /chats/ without orderId - redirect to dashboard */}
        <Route path="/chats" element={<Navigate to="/categories" replace />} />
        <Route path="/chats/" element={<Navigate to="/categories" replace />} />
        
        {/* Admin Protected Routes - Require Admin Role */}
        <Route path="/admin" element={
          <ProtectedRoute requiredRole="admin">
            <AdminDashboard />
          </ProtectedRoute>
        } />
        <Route path="/admin/orders" element={
          <ProtectedRoute requiredRole="admin">
            <AdminOrders />
          </ProtectedRoute>
        } />
        <Route path="/admin/chats" element={
          <ProtectedRoute requiredRole="admin">
            <AdminChats />
          </ProtectedRoute>
        } />
        <Route path="/admin/chats/:chatId" element={
          <ProtectedRoute requiredRole="admin">
            <AdminChats />
          </ProtectedRoute>
        } />
        <Route path="/admin/categories" element={
          <ProtectedRoute requiredRole="admin">
            <AdminCategories />
          </ProtectedRoute>
        } />

        {/* Catch-all: redirect any unknown routes to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProvider>
  );
}
