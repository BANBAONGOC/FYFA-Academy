import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Home, MessageSquarePlus, Star, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import Brand from '../components/common/Brand.jsx';
import { initialsOf } from './Header.jsx';

const TABS = [
  { to: '/parent', label: 'Trang trung tâm', icon: Home, end: true },
  { to: '/parent/feedback', label: 'Gửi phản ánh', icon: MessageSquarePlus },
  { to: '/parent/reviews', label: 'Đánh giá HLV và quản lý', icon: Star },
  { to: '/tai-khoan', label: 'Tài khoản & đơn hàng', icon: UserRound },
];

export default function ParentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="app min-h-screen bg-zinc-100">
      <header>
        <div className="bg-white text-zinc-900">
          <div className="mx-auto flex h-[4.5rem] max-w-5xl items-center justify-between px-4">
            <Link to="/" title="Về trang chủ"><Brand /></Link>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="font-semibold leading-tight">{user?.fullName}</p>
                <p className="text-sm leading-tight text-zinc-500">Phụ huynh</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                {initialsOf(user?.fullName)}
              </div>
              <button
                onClick={() => { logout(); navigate('/login', { replace: true }); }}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
        <nav className="bg-brand-500 text-white" aria-label="Phụ huynh">
          <div className="mx-auto flex max-w-5xl overflow-x-auto px-4">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex shrink-0 items-center gap-2 px-4 py-3 font-semibold transition-colors ${isActive ? 'bg-zinc-100 text-zinc-900' : 'hover:bg-brand-600'}`
                }
              >
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
