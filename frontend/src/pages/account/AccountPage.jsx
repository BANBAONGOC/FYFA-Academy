import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardList, LogOut, MapPin, Save, ShoppingBag, UserRound } from 'lucide-react';
import { accountApi, canBuy, DELIVERY_LABEL, ORDER_STATUS, PAYMENT_LABEL, productImageUrl, vietQrUrl } from '../../api/shopApi';
import { useAuth } from '../../context/AuthContext.jsx';
import Brand from '../../components/common/Brand.jsx';
import FeedbackSection from '../../components/account/FeedbackSection.jsx';
import { initialsOf } from '../../layouts/Header.jsx';
import { ROLE_LABEL, ROLES } from '../../utils/roles';
import { getErrorMessage } from '../../utils/errors';
import { formatCurrency } from '../../utils/formatters';

const inputCls = (err) =>
  `w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 read-only:bg-zinc-50 read-only:text-zinc-500 ${err ? 'border-red-400' : 'border-zinc-200'}`;

function Field({ label, error, hint, children, full }) {
  return (
    <label className={`block ${full ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1 block text-sm font-medium text-zinc-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

const STEPS = ['NEW', 'CONFIRMED', 'DELIVERING', 'COMPLETED'];
const dateTime = (v) => (v ? new Date(v).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

function OrderCard({ o }) {
  const st = ORDER_STATUS[o.status];
  const step = st?.step ?? 0;
  return (
    <li className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-zinc-900">{o.code}</p>
          <p className="text-xs text-zinc-500">Đặt lúc {dateTime(o.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st?.cls}`}>{st?.label}</span>
          {o.status !== 'CANCELLED' && <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${o.paid ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{o.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}</span>}
        </div>
      </div>

      {o.status !== 'CANCELLED' && (
        <ol className="mt-4 grid grid-cols-4 text-center text-[11px] sm:text-xs">
          {STEPS.map((s, i) => (
            <li key={s} className={`relative grid justify-items-center gap-1 ${i <= step ? 'font-semibold text-zinc-900' : 'text-zinc-400'}`}>
              {i > 0 && <span className={`absolute right-1/2 top-3 h-0.5 w-full ${i <= step ? 'bg-brand-500' : 'bg-zinc-200'}`} />}
              <span className={`relative z-10 grid h-6 w-6 place-items-center rounded-full text-[11px] text-white ${i <= step ? 'bg-brand-500' : 'bg-zinc-300'}`}>{i < step || (i === step && s === 'COMPLETED') ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
              {ORDER_STATUS[s].label}
            </li>
          ))}
        </ol>
      )}

      <ul className="mt-4 divide-y divide-zinc-100 border-y border-zinc-100">
        {o.items.map((it) => (
          <li key={it.productId + it.size} className="flex items-center gap-3 py-2.5">
            {it.imageId ? <img src={productImageUrl(it.imageId)} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-lg bg-zinc-100 text-zinc-400"><ShoppingBag className="h-5 w-5" /></span>}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-900">{it.name}</p>
              <p className="text-xs text-zinc-500">{it.size ? `Size ${it.size} · ` : ''}{formatCurrency(it.price)} × {it.quantity}</p>
            </div>
            <p className="text-sm font-semibold">{formatCurrency(it.price * it.quantity)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 text-sm">
        <div className="space-y-0.5 text-zinc-600">
          <p><span className="text-zinc-400">Nhận hàng: </span>{DELIVERY_LABEL[o.delivery]}{o.delivery === 'PICKUP' ? (o.facilityName ? ` – ${o.facilityName}` : '') : ` – ${o.address}`}</p>
          <p><span className="text-zinc-400">Thanh toán: </span>{PAYMENT_LABEL[o.paymentMethod]}</p>
          {o.shippingFee > 0 && <p><span className="text-zinc-400">Phí giao: </span>{formatCurrency(o.shippingFee)}</p>}
        </div>
        <p className="text-right"><span className="block text-xs text-zinc-500">Tổng cộng</span><span className="text-lg font-bold text-brand-600">{formatCurrency(o.total)}</span></p>
      </div>

      {o.bank && (
        <div className="mt-4 flex flex-col gap-4 rounded-lg bg-brand-50 p-3 sm:flex-row sm:items-center">
          <img src={vietQrUrl(o.bank, o.total, o.code)} alt={`Mã QR chuyển ${formatCurrency(o.total)} cho đơn ${o.code}`} className="mx-auto h-40 w-40 rounded bg-white object-contain sm:mx-0" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-zinc-900">Chờ chuyển khoản</p>
            <p>{o.bank.bankName || o.bank.bankCode} · <b>{o.bank.accountNumber}</b></p>
            {o.bank.accountName && <p>Chủ tài khoản: {o.bank.accountName}</p>}
            <p>Số tiền: <b className="text-brand-600">{formatCurrency(o.total)}</b> · Nội dung: <b>{o.code}</b></p>
            <p className="text-xs text-zinc-500">Quét mã QR bằng app ngân hàng là điền sẵn số tiền và nội dung.</p>
          </div>
        </div>
      )}
    </li>
  );
}

/** Tài khoản của tôi: thông tin cá nhân, địa chỉ nhận hàng và đơn đã mua. Mọi vai trò đều dùng được. */
export default function AccountPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const lockedPhone = user?.role === ROLES.PARENT && !!user?.phone;

  const [form, setForm] = useState({ fullName: user?.fullName || '', phone: user?.phone || '', email: user?.email || '', address: user?.address || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [orders, setOrders] = useState(null);
  const [ordersError, setOrdersError] = useState('');

  useEffect(() => {
    accountApi.profile().then((u) => {
      updateUser(u);
      setForm({ fullName: u.fullName || '', phone: u.phone || '', email: u.email || '', address: u.address || '' });
    }).catch(() => {});
    accountApi.orders().then(setOrders).catch((e) => { setOrders([]); setOrdersError(getErrorMessage(e, 'Không tải được đơn hàng')); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = location.hash.slice(1);
    if (id && orders) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 100);
  }, [location.hash, orders]);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const set = (k) => (e) => {
    const v = k === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên';
    if (!/^0\d{9}$/.test(form.phone)) errs.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (form.address.trim().length < 8) errs.address = 'Ghi rõ số nhà, đường, phường, quận (ít nhất 8 ký tự)';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Email không hợp lệ';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      updateUser(await accountApi.saveProfile({ fullName: form.fullName.trim(), phone: form.phone, email: form.email.trim(), address: form.address.trim() }));
      setToast('Đã lưu thông tin');
    } catch (err) {
      setToast(getErrorMessage(err, 'Lưu thất bại'));
    } finally {
      setSaving(false);
    }
  };

  const ready = canBuy(user);

  return (
    <div className="app min-h-screen bg-zinc-100">
      <header className="bg-white">
        <div className="mx-auto flex h-[4.5rem] max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" title="Về trang chủ" className="text-zinc-900"><Brand /></Link>
          <div className="flex items-center gap-2">
            <Link to="/" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 sm:block">Trang chủ</Link>
            {user?.role !== ROLES.PARENT && <Link to="/dashboard" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 sm:block">Trang quản lý</Link>}
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">{initialsOf(user?.fullName)}</div>
            <button onClick={() => { logout(); navigate('/login', { replace: true }); }} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900" title="Đăng xuất" aria-label="Đăng xuất"><LogOut className="h-5 w-5" /></button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link to="/cua-hang" className="mb-2 inline-flex items-center gap-1 text-sm font-medium text-zinc-500 hover:text-brand-600"><ArrowLeft className="h-4 w-4" />Về cửa hàng</Link>
            <h1 className="text-zinc-900">Tài khoản của tôi</h1>
            <p className="mt-1 text-sm text-zinc-500">{user?.fullName} · {ROLE_LABEL[user?.role]}</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <form onSubmit={save} className="h-fit space-y-4 rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <UserRound className="h-5 w-5 text-brand-500" />
              <h2 className="text-lg font-semibold text-zinc-900">Thông tin nhận hàng</h2>
            </div>
            {ready ? (
              <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"><Check className="h-4 w-4" />Đã đủ thông tin, bạn mua hàng được</p>
            ) : (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Bạn khai đủ họ tên, số điện thoại và địa chỉ để mua hàng ở Cửa hàng.</p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Họ tên *" error={errors.fullName} full>
                <input className={inputCls(errors.fullName)} value={form.fullName} onChange={set('fullName')} maxLength={100} autoComplete="name" />
              </Field>
              <Field label="Số điện thoại *" error={errors.phone} hint={lockedPhone ? 'Là tên đăng nhập, liên hệ trung tâm để đổi' : undefined}>
                <input className={inputCls(errors.phone)} value={form.phone} onChange={set('phone')} inputMode="numeric" readOnly={lockedPhone} autoComplete="tel" />
              </Field>
              <Field label="Email" error={errors.email}>
                <input type="email" className={inputCls(errors.email)} value={form.email} onChange={set('email')} maxLength={100} autoComplete="email" />
              </Field>
              <Field label="Địa chỉ *" error={errors.address} hint="Dùng khi giao hàng tận nơi" full>
                <textarea rows={3} className={inputCls(errors.address)} value={form.address} onChange={set('address')} maxLength={300} placeholder="Số nhà, đường, phường, quận, thành phố" autoComplete="street-address" />
              </Field>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {ready && <Link to="/cua-hang" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"><ShoppingBag className="h-4 w-4" />Tới cửa hàng</Link>}
              <button type="submit" disabled={saving} className="ml-auto inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"><Save className="h-4 w-4" />{saving ? 'Đang lưu...' : 'Lưu thông tin'}</button>
            </div>
          </form>

          <section id="don-hang" className="scroll-mt-6 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-brand-500" />
              <h2 className="text-lg font-semibold text-zinc-900">Đơn hàng của tôi</h2>
              {orders?.length > 0 && <span className="text-sm text-zinc-500">({orders.length})</span>}
            </div>
            {orders === null ? (
              <p className="py-10 text-center text-sm text-zinc-500">Đang tải...</p>
            ) : ordersError ? (
              <p className="rounded-xl bg-red-50 py-8 text-center text-sm text-red-700">{ordersError}</p>
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-white py-12 text-center">
                <ShoppingBag className="mx-auto h-10 w-10 text-zinc-300" />
                <p className="mt-2 text-sm text-zinc-500">Bạn chưa có đơn hàng nào.</p>
                <Link to="/cua-hang" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline"><MapPin className="h-4 w-4" />Xem cửa hàng</Link>
              </div>
            ) : (
              <ul className="space-y-3">{orders.map((o) => <OrderCard key={o.id} o={o} />)}</ul>
            )}
          </section>
        </div>

        {user?.role === ROLES.PARENT && <FeedbackSection />}
      </main>
      {toast && <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  );
}
