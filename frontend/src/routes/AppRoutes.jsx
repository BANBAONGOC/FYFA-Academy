import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, STAFF_ROLES, MANAGER_UP, homePathFor } from '../utils/roles';
import ProtectedRoute from './ProtectedRoute.jsx';

import MainLayout from '../layouts/MainLayout.jsx';

import HomePage from '../pages/home/HomePage.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import UnauthorizedPage from '../pages/auth/UnauthorizedPage.jsx';

import DashboardPage from '../pages/management/DashboardPage.jsx';
import StudentsPage from '../pages/management/StudentsPage.jsx';
import FacilitiesPage from '../pages/management/FacilitiesPage.jsx';
import StaffPage from '../pages/management/StaffPage.jsx';
import AttendancePage from '../pages/management/AttendancePage.jsx';
import PaymentsPage from '../pages/management/PaymentsPage.jsx';
import UsersManagementPage from '../pages/management/UsersManagementPage.jsx';
import FeedbackPage from '../pages/management/FeedbackPage.jsx';
import ReviewsPage from '../pages/management/ReviewsPage.jsx';
import SchedulePage from '../pages/management/SchedulePage.jsx';
import CenterSettingsPage from '../pages/settings/CenterSettingsPage.jsx';
import TransactionsPage from '../pages/finance/TransactionsPage.jsx';
import PayrollPage from '../pages/finance/PayrollPage.jsx';
import EquipmentPage from '../pages/management/EquipmentPage.jsx';
import UniformsPage from '../pages/management/UniformsPage.jsx';
import LeavePage from '../pages/management/LeavePage.jsx';
import ShopProductsPage from '../pages/shop/ShopProductsPage.jsx';
import ShopOrdersPage from '../pages/shop/ShopOrdersPage.jsx';
import AccountPage from '../pages/account/AccountPage.jsx';
import ShopPage from '../pages/shop/ShopPage.jsx';


function HomeRedirect() {
  const { user, checking } = useAuth();
  if (checking) return null;
  return <Navigate to={user ? homePathFor(user.role) : '/'} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* ===== Trang chủ: ai cũng xem được ===== */}
      <Route path="/" element={<HomePage />} />

      <Route path="/cua-hang" element={<ShopPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* ===== Tài khoản của tôi (mọi vai trò): thông tin, địa chỉ, đơn mua ở Cửa hàng ===== */}
      <Route path="/tai-khoan" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />

      {/* ===== Giao diện nhân viên: Admin, Quản lý, HLV ===== */}
      <Route
        element={
          <ProtectedRoute roles={STAFF_ROLES}>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/facilities" element={<FacilitiesPage />} />
        <Route path="/classes" element={<Navigate to="/facilities" replace />} />
        <Route path="/schedule" element={<SchedulePage />} />
        <Route path="/equipment" element={<EquipmentPage />} />
        <Route path="/leave" element={<LeavePage />} />

        {/* Quản lý trở lên */}
        <Route element={<ProtectedRoute roles={MANAGER_UP} />}>
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/uniforms" element={<UniformsPage />} />
          <Route path="/staff" element={<StaffPage />} />
          <Route path="/coaches" element={<Navigate to="/staff" replace />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
        </Route>

        {/* Chỉ Admin */}
        <Route element={<ProtectedRoute roles={[ROLES.ADMIN]} />}>
          <Route path="/users" element={<UsersManagementPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/settings" element={<CenterSettingsPage />} />
          <Route path="/finance" element={<TransactionsPage />} />
          <Route path="/payroll" element={<PayrollPage />} />
          <Route path="/shop/products" element={<ShopProductsPage />} />
          <Route path="/shop/orders" element={<ShopOrdersPage />} />
        </Route>
      </Route>

      {/* ===== Phụ huynh: không có trang riêng, dùng trang chủ + Tài khoản. Link /parent cũ chuyển về đúng chỗ ===== */}
      <Route path="/parent" element={<Navigate to="/" replace />} />
      <Route path="/parent/feedback" element={<Navigate to="/tai-khoan#phan-anh" replace />} />
      <Route path="/parent/reviews" element={<Navigate to="/#danh-gia" replace />} />
      <Route path="/parent/*" element={<Navigate to="/" replace />} />

      <Route path="*" element={<HomeRedirect />} />
    </Routes>
  );
}
