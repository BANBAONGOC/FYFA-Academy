import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Package, RefreshCw, Search, ShoppingBag, Truck, Wallet } from 'lucide-react';
import shopApi, { DELIVERY_LABEL, ORDER_STATUS } from '../../api/shopApi';
import { currentMonth } from '../../api/financeApi';
import { getErrorMessage } from '../../utils/errors';
import { formatCurrency } from '../../utils/formatters';
import OrderDetailModal from '../../components/shop/OrderDetailModal.jsx';

const time = (v) => (v ? new Date(v).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : '');

/** Đơn hàng khách đặt từ trang chủ – chỉ Admin */
export default function ShopOrdersPage() {
  const [month, setMonth] = useState(currentMonth());
  const [status, setStatus] = useState('');
  const [keyword, setKeyword] = useState('');
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [list, sum] = await Promise.all([shopApi.orders({ month }), shopApi.summary(month)]);
      setOrders(list);
      setSummary(sum);
    } catch (e) {
      setError(getErrorMessage(e, 'Không tải được đơn hàng'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [month]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const m = {};
    orders.forEach((o) => { m[o.status] = (m[o.status] || 0) + 1; });
    return m;
  }, [orders]);

  const shown = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return orders.filter((o) => (!status || o.status === status)
      && (!kw || o.code.toLowerCase().includes(kw) || o.customerName.toLowerCase().includes(kw) || o.phone.includes(kw)));
  }, [orders, status, keyword]);

  const changed = (next) => {
    setOrders((list) => list.map((o) => (o.id === next.id ? next : o)));
    setOpen(next);
    shopApi.summary(month).then(setSummary).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Đơn hàng</h1>
          <p className="mt-1 text-sm text-zinc-500">Khách đặt ở mục Cửa hàng trên trang chủ. Đơn đã thu tiền tự ghi vào Thu chi, mục "Bán hàng".</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm" />
          <button onClick={load} className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50" title="Tải lại"><RefreshCw className="h-4 w-4" /></button>
          <Link to="/shop/products" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"><ShoppingBag className="h-4 w-4" /> Sản phẩm</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ['Chờ xác nhận', summary?.newCount ?? '–', ClipboardList, 'text-amber-600 bg-amber-50', 'Tính cả tháng trước', () => setStatus('NEW')],
          ['Đang giao / chờ nhận', summary ? summary.confirmedCount + summary.deliveringCount : '–', Truck, 'text-violet-600 bg-violet-50', 'Đã xác nhận + đang giao', null],
          ['Doanh thu đã thu', summary ? formatCurrency(summary.revenue) : '–', Wallet, 'text-emerald-600 bg-emerald-50', `${summary?.orderCount ?? 0} đơn trong tháng`, null],
          ['Chưa thu tiền', summary ? formatCurrency(summary.unpaid) : '–', Package, 'text-red-600 bg-red-50', 'Đơn chưa hủy trong tháng', null],
        ].map(([label, value, Icon, cls, note, onClick]) => (
          <button key={label} type="button" onClick={onClick || undefined} className={`flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-left ${onClick ? 'hover:border-brand-300' : 'cursor-default'}`}>
            <span className={`rounded-lg p-2.5 ${cls}`}><Icon className="h-5 w-5" /></span>
            <div className="min-w-0"><p className="text-xs text-zinc-500">{label}</p><p className="truncate text-xl font-bold text-zinc-900">{value}</p><p className="text-[11px] text-zinc-400">{note}</p></div>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1 rounded-lg bg-zinc-100 p-1">
          <button onClick={() => setStatus('')} className={`rounded-md px-3 py-1.5 text-sm font-medium ${!status ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'}`}>Tất cả ({orders.length})</button>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <button key={k} onClick={() => setStatus(k)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === k ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'}`}>{v.label}{counts[k] ? ` (${counts[k]})` : ''}</button>
          ))}
        </div>
        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Mã đơn, tên, SĐT" className="w-56 rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500" />
        </div>
      </div>

      {error ? (
        <div className="rounded-xl bg-red-50 py-10 text-center text-sm text-red-700">{error} <button onClick={load} className="font-semibold underline">Tải lại</button></div>
      ) : loading ? (
        <div className="py-16 text-center text-sm text-zinc-500">Đang tải...</div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white py-14 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-zinc-300" />
          <p className="mt-2 text-sm text-zinc-500">{orders.length ? 'Không có đơn khớp bộ lọc' : 'Chưa có đơn hàng nào trong tháng này'}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Nhận hàng</th>
                <th className="px-4 py-3 text-right">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {shown.map((o) => {
                const st = ORDER_STATUS[o.status];
                const qty = o.items.reduce((s, it) => s + it.quantity, 0);
                return (
                  <tr key={o.id} onClick={() => setOpen(o)} className={`cursor-pointer hover:bg-zinc-50 ${o.status === 'NEW' ? 'bg-amber-50/40' : ''}`}>
                    <td className="px-4 py-3"><p className="font-semibold text-zinc-900">{o.code}</p><p className="text-xs text-zinc-500">{time(o.createdAt)}</p></td>
                    <td className="px-4 py-3"><p className="font-medium text-zinc-900">{o.customerName}</p><p className="text-xs text-zinc-500">{o.phone}</p></td>
                    <td className="px-4 py-3"><p className="max-w-[16rem] truncate">{o.items.map((it) => `${it.name}${it.size ? ` (${it.size})` : ''} ×${it.quantity}`).join(', ')}</p><p className="text-xs text-zinc-500">{qty} sản phẩm</p></td>
                    <td className="px-4 py-3"><p>{DELIVERY_LABEL[o.delivery]}</p><p className="max-w-[12rem] truncate text-xs text-zinc-500">{o.facilityName || o.address}</p></td>
                    <td className="px-4 py-3 text-right"><p className="font-semibold text-zinc-900">{formatCurrency(o.total)}</p><p className={`text-xs ${o.paid ? 'text-emerald-600' : 'text-red-600'}`}>{o.paid ? 'Đã thu' : o.paymentMethod === 'TRANSFER' ? 'Chờ chuyển khoản' : 'Thu khi giao'}</p></td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${st?.cls}`}>{st?.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {open && <OrderDetailModal order={open} onChanged={changed} onClose={() => setOpen(null)} />}
    </div>
  );
}
