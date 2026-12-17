import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import Login from '../features/auth/Login';
import Layout from '../shared/components/Layout';

import DashboardPage from '../features/portal/DashboardPage';
import ProductionWorkflowPage from '../features/portal/ProductionWorkflowPage';
import CustomersPage from '../features/portal/CustomersPage';
import InventoryPage from '../features/portal/InventoryPage';
import WalletsPage from '../features/portal/WalletsPage';
import MagicTeamPage from '../features/portal/MagicTeamPage';
import NetworkTreePage from '../features/portal/NetworkTreePage';
import InvestmentsPage from '../features/portal/InvestmentsPage';
import MarketingPlanPage from '../features/portal/MarketingPlanPage';
import DesignStudioPage from '../features/portal/DesignStudioPage';
import ProfilePage from '../features/portal/ProfilePage';
import HelpdeskPage from '../features/portal/HelpdeskPage';
import AdminSettingsPage from '../features/portal/AdminSettingsPage';

const ProtectedRoute = ({ children, requireSuperAdmin = false }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] text-amber-700 font-semibold">Loading...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (requireSuperAdmin && !(user.role === 'ADMIN' && user.isSuperAdmin)) {
    return <Navigate to="/portal/dashboard" replace />;
  }

  return <Layout>{children}</Layout>;
};

const AppRoutes = () => {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/portal/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/portal/workflow" element={<ProtectedRoute><ProductionWorkflowPage /></ProtectedRoute>} />
        <Route path="/portal/customers" element={<ProtectedRoute><CustomersPage /></ProtectedRoute>} />
        <Route path="/portal/inventory" element={<ProtectedRoute><InventoryPage /></ProtectedRoute>} />
        <Route path="/portal/wallets" element={<ProtectedRoute><WalletsPage /></ProtectedRoute>} />
        <Route path="/portal/magic-team" element={<ProtectedRoute><MagicTeamPage /></ProtectedRoute>} />
        <Route path="/portal/network" element={<ProtectedRoute><NetworkTreePage /></ProtectedRoute>} />
        <Route path="/portal/investments" element={<ProtectedRoute><InvestmentsPage /></ProtectedRoute>} />
        <Route path="/portal/marketing-plan" element={<ProtectedRoute><MarketingPlanPage /></ProtectedRoute>} />
        <Route path="/portal/design-studio" element={<ProtectedRoute><DesignStudioPage /></ProtectedRoute>} />
        <Route path="/portal/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route path="/portal/helpdesk" element={<ProtectedRoute><HelpdeskPage /></ProtectedRoute>} />
        <Route
          path="/portal/admin-settings"
          element={<ProtectedRoute requireSuperAdmin><AdminSettingsPage /></ProtectedRoute>}
        />

        {/* Legacy role paths redirect cleanly to unified role-aware portal */}
        <Route path="/admin/*" element={<Navigate to="/portal/dashboard" replace />} />
        <Route path="/shop/*" element={<Navigate to="/portal/dashboard" replace />} />
        <Route path="/master/*" element={<Navigate to="/portal/dashboard" replace />} />
        <Route path="/tailor/*" element={<Navigate to="/portal/dashboard" replace />} />
        <Route path="/delivery/*" element={<Navigate to="/portal/dashboard" replace />} />

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/portal/dashboard" replace />} />
      </Routes>
    </Router>
  );
};

const App = () => (
  <AuthProvider>
    <AppRoutes />
  </AuthProvider>
);

export default App;
