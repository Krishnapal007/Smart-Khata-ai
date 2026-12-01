import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import CustomerLayout from './layouts/CustomerLayout.jsx';

import LandingPage from './pages/auth/LandingPage.jsx';
import AdminLoginPage from './pages/auth/AdminLoginPage.jsx';
import CustomerLoginPage from './pages/auth/CustomerLoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import CustomersPage from './pages/admin/CustomersPage.jsx';
import CustomerDetailPage from './pages/admin/CustomerDetailPage.jsx';
import UdhaarPage from './pages/admin/UdhaarPage.jsx';
import PaymentsPage from './pages/admin/PaymentsPage.jsx';
import TransactionsPage from './pages/admin/TransactionsPage.jsx';
import RemindersPage from './pages/admin/RemindersPage.jsx';
import AIInsightsPage from './pages/admin/AIInsightsPage.jsx';
import ReportsPage from './pages/admin/ReportsPage.jsx';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage.jsx';
import AdminSettingsPage from './pages/admin/AdminSettingsPage.jsx';

import CustomerDashboard from './pages/customer/CustomerDashboard.jsx';
import MyBalancePage from './pages/customer/MyBalancePage.jsx';
import CustomerTransactionsPage from './pages/customer/CustomerTransactionsPage.jsx';
import CustomerPaymentsPage from './pages/customer/CustomerPaymentsPage.jsx';
import CustomerNotificationsPage from './pages/customer/CustomerNotificationsPage.jsx';
import StatementPage from './pages/customer/StatementPage.jsx';
import CustomerAccountPage from './pages/customer/CustomerAccountPage.jsx';

import NotFoundPage from './pages/shared/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<CustomerLoginPage />} />
      <Route path="/login/admin" element={<AdminLoginPage />} />
      <Route path="/login/customer" element={<CustomerLoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route path="/admin" element={<ProtectedRoute role="ADMIN"><AdminLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="customers/:id" element={<CustomerDetailPage />} />
        <Route path="udhaar" element={<UdhaarPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="reminders" element={<RemindersPage />} />
        <Route path="ai-insights" element={<AIInsightsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="/customer" element={<ProtectedRoute role="CUSTOMER"><CustomerLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<CustomerDashboard />} />
        <Route path="balance" element={<MyBalancePage />} />
        <Route path="ledger" element={<CustomerTransactionsPage />} />
        <Route path="transactions" element={<CustomerTransactionsPage />} />
        <Route path="payments" element={<CustomerPaymentsPage />} />
        <Route path="statement" element={<StatementPage />} />
        <Route path="invoices" element={<Navigate to="/customer/statement" replace />} />
        <Route path="account" element={<CustomerAccountPage />} />
        <Route path="profile" element={<Navigate to="/customer/account" replace />} />
        <Route path="settings" element={<Navigate to="/customer/account" replace />} />
        <Route path="change-password" element={<Navigate to="/customer/account" replace />} />
        <Route path="notifications" element={<CustomerNotificationsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
