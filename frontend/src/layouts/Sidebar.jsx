import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, Briefcase, CalendarCheck, CalendarClock, Package, CalendarX, Shirt,
  Wallet, UserCog, MessageSquareWarning, Star, Settings, Receipt, Banknote, Globe, X, ShoppingBag, ClipboardList,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES, STAFF_ROLES, MANAGER_UP } from '../utils/roles';
import Brand from '../components/common/Brand.jsx';

const ADMIN = [ROLES.ADMIN];

const GROUPS = [
  { items: [{ to: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, roles: STAFF_ROLES }] },
  {
    title: 'Sân tập',
    items: [
      { to: '/schedule', label: 'Lịch làm việc', icon: CalendarClock, roles: STAFF_ROLES },
      { to: '/attendance', label: 'Điểm danh', icon: CalendarCheck, roles: MANAGER_UP },
      { to: '/facilities', label: 'Cơ sở tập luyện', icon: Building2, roles: STAFF_ROLES },
      { to: '/equipment', label: 'Đồ tập', icon: Package, roles: STAFF_ROLES },
      { to: '/uniforms', label: 'Đồng phục', icon: Shirt, roles: MANAGER_UP },
    ],
  },
  {
    title: 'Con người',
    items: [
      { to: '/students', label: 'Học viên', icon: Users, roles: STAFF_ROLES },
      { to: '/staff', label: 'Nhân sự', icon: Briefcase, roles: MANAGER_UP },
      { to: '/leave', label: 'Nghỉ phép', icon: CalendarX, roles: STAFF_ROLES },
      { to: '/feedback', label: 'Phản ánh', icon: MessageSquareWarning, roles: MANAGER_UP },
      { to: '/reviews', label: 'Đánh giá', icon: Star, roles: ADMIN },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { to: '/payments', label: 'Học phí', icon: Wallet, roles: MANAGER_UP },
      { to: '/finance', label: 'Thu chi', icon: Receipt, roles: ADMIN },
      { to: '/payroll', label: 'Lương nhân viên', icon: Banknote, roles: ADMIN },
    ],
  },
  {
    title: 'Cửa hàng',
    items: [
      { to: '/shop/orders', label: 'Đơn hàng', icon: ClipboardList, roles: ADMIN },
      { to: '/shop/products', label: 'Sản phẩm', icon: ShoppingBag, roles: ADMIN },
    ],
  },
  {
    title: 'Trung tâm',
    items: [
      { to: '/', label: 'Sửa trang chủ', icon: Globe, roles: ADMIN },
      { to: '/users', label: 'Tài khoản', icon: UserCog, roles: ADMIN },
      { to: '/settings', label: 'Thông tin trung tâm', icon: Settings, roles: ADMIN },
    ],
  },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();
  const groups = GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => user && i.roles.includes(user.role)) }))
    .filter((g) => g.items.length);

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-zinc-900/50 lg:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform lg:translate-x-0 print:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 px-4 text-zinc-900">
          <Link to="/" title="Về trang chủ"><Brand /></Link>
          <button className="p-2 text-zinc-500 hover:text-zinc-900 lg:hidden" onClick={onClose} aria-label="Đóng menu">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto pb-6 pt-3" aria-label="Quản lý">
          {groups.map((g) => (
            <div key={g.title || 'dau'} className="mb-3">
              {g.title && <p className="px-5 pb-1 pt-2 text-sm font-semibold text-zinc-500">{g.title}</p>}
              {g.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 border-l-4 py-2 pl-4 pr-4 text-[15px] font-semibold transition-colors ${
                      isActive ? 'border-brand-500 bg-brand-50 text-brand-600' : 'border-transparent text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
