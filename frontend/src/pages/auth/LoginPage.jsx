import React, { useCallback, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, QrCode, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { homePathFor, ROLES } from '../../utils/roles';
import { getErrorMessage } from '../../utils/errors';
import { ACCOUNT_PATH, SHOP_PATH } from '../../api/shopApi';
import AuthLayout, { AuthField, AuthSubmit, DEFAULT_HOTLINE, telHref } from './AuthLayout.jsx';

const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#1877F2" />
    <path fill="#fff" d="M15.1 15.5 15.6 12.5h-2.9v-2c0-.8.4-1.6 1.7-1.6h1.3V6.4s-1.2-.2-2.3-.2c-2.4 0-3.9 1.4-3.9 4v2.3H6.9v3h2.6V24h3.2v-8.5z" />
  </svg>
);

const SOCIALS = [
  { key: 'google', label: 'Google', icon: <GoogleIcon /> },
  { key: 'facebook', label: 'Facebook', icon: <FacebookIcon /> },
  { key: 'qr', label: 'mã QR', icon: <QrCode aria-hidden="true" /> },
];

export default function LoginPage() {
  const { user, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hotline, setHotline] = useState(DEFAULT_HOTLINE);
  const onInfo = useCallback((d) => { if (d.hotline) setHotline(d.hotline); }, []);

  if (user && !checking) return <Navigate to={homePathFor(user.role)} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Vui lòng nhập số điện thoại / tên đăng nhập và mật khẩu');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const u = await login(username.trim(), password, remember);
      const from = location.state?.from;
      // Quay lại trang cũ nếu là trang chủ / Tài khoản (ai cũng vào được), hoặc thuộc đúng khu vực của vai trò
      const shared = ['/', ACCOUNT_PATH, SHOP_PATH].includes(from);
      // Phụ huynh không có trang riêng: chỉ quay lại trang chủ / Cửa hàng / Tài khoản
      const fromOk = from && (shared || (u.role !== ROLES.PARENT && !from.startsWith('/parent')));
      navigate(fromOk ? from : homePathFor(u.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Đăng nhập thất bại'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      onInfo={onInfo}
      title={<>Đăng <em>nhập</em></>}
      welcome="Chào mừng bạn quay trở lại!"
      intro="Cùng FYFA tiếp tục hành trình chinh phục đam mê bóng đá"
    >
      <form onSubmit={handleSubmit} noValidate>
        {error && <p className="au-alert" role="alert">{error}</p>}
        <AuthField label="Số điện thoại hoặc tên đăng nhập" icon={User} name="username" autoComplete="username" autoCapitalize="none" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
        <AuthField label="Mật khẩu" icon={Lock} type="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="au-row">
          <label className="au-check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Ghi nhớ đăng nhập
          </label>
          <button type="button" className="au-link" aria-expanded={note === 'forgot'} onClick={() => setNote((n) => (n === 'forgot' ? null : 'forgot'))}>Quên mật khẩu?</button>
        </div>
        {note === 'forgot' && (
          <p className="au-note" role="status">Gọi trung tâm qua số <a href={telHref(hotline)}>{hotline}</a> để được đặt lại mật khẩu.</p>
        )}
        <AuthSubmit loading={loading} loadingText="Đang đăng nhập...">Đăng nhập</AuthSubmit>
      </form>

      <p className="au-or">Hoặc đăng nhập với</p>
      <div className="au-socials">
        {SOCIALS.map((s) => (
          <button key={s.key} type="button" aria-label={`Đăng nhập với ${s.label}`} onClick={() => setNote(s.label)}>{s.icon}</button>
        ))}
      </div>
      {note && note !== 'forgot' && (
        <p className="au-note" role="status">Đăng nhập bằng {note} sẽ sớm có. Hiện bạn vui lòng dùng số điện thoại và mật khẩu.</p>
      )}

      <p className="au-switch">Chưa có tài khoản? <Link to="/register" replace>Đăng ký ngay</Link></p>
    </AuthLayout>
  );
}
