import React, { useEffect, useState } from 'react';
import { Ban, CheckCircle2, Copy, Phone, Printer, Truck, Undo2, Wallet, X } from 'lucide-react';
import shopApi, { DELIVERY_LABEL, ORDER_STATUS, PAYMENT_LABEL, productImageUrl } from '../../api/shopApi';
import { METHOD_LABEL } from '../../api/financeApi';
import { telHref } from '../../api/homeApi';
import { getErrorMessage } from '../../utils/errors';
import { formatCurrency } from '../../utils/formatters';

const dateTime = (v) => (v ? new Date(v).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '');

/** Bước tiếp theo của đơn: [trạng thái mới, chữ trên nút, biểu tượng] */
const NEXT = {
  NEW: ['CONFIRMED', 'Xác nhận đơn', CheckCircle2],
  CONFIRMED: ['DELIVERING', 'Đã gửi / chờ khách nhận', Truck],
  DELIVERING: ['COMPLETED', 'Khách đã nhận hàng', CheckCircle2],
};

export default function OrderDetailModal({ order, onChanged, onClose }) {
  const [o, setO] = useState(order);
  const [note, setNote] = useState(order.adminNote || '');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => { setO(order); setNote(order.adminNote || ''); }, [order]);

  const run = async (key, fn) => {
    setBusy(key);
    setError('');
    try {
      const next = await fn();
      setO(next);
      setNote(next.adminNote || '');
      onChanged(next);
    } catch (e) {
      setError(getErrorMessage(e, 'Thao tác thất bại'));
    } finally {
      setBusy('');
      setConfirmCancel(false);
    }
  };

  const status = ORDER_STATUS[o.status];
  const next = NEXT[o.status];
  const closed = o.status === 'COMPLETED' || o.status === 'CANCELLED';
  const copy = (text) => { try { navigator.clipboard.writeText(text); } catch { /* bỏ qua */ } };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 print:static print:bg-white print:p-0">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl print:max-h-none print:shadow-none">
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-zinc-900">Đơn {o.code}</h2>
              <button onClick={() => copy(o.code)} className="rounded p-1 text-zinc-400 hover:text-zinc-700 print:hidden" title="Chép mã đơn"><Copy className="h-4 w-4" /></button>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status?.cls}`}>{status?.label}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${o.paid ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{o.paid ? 'Đã thu tiền' : 'Chưa thu tiền'}</span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-500">Đặt lúc {dateTime(o.createdAt)}{o.handledBy && ` · Người xử lý gần nhất: ${o.handledBy}`}</p>
          </div>
          <div className="flex gap-1 print:hidden">
            <button onClick={() => window.print()} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700" title="In phiếu"><Printer className="h-5 w-5" /></button>
            <button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700" aria-label="Đóng"><X className="h-5 w-5" /></button>
          </div>
        </div>

        <div className="grid gap-5 overflow-y-auto px-6 py-5 md:grid-cols-[1.2fr_1fr]">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-zinc-800">Sản phẩm</h3>
            <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
              {o.items.map((it) => (
                <li key={it.productId + it.size} className="flex items-center gap-3 p-3">
                  {it.imageId ? <img src={productImageUrl(it.imageId)} alt="" className="h-12 w-12 rounded object-cover" /> : <span className="h-12 w-12 rounded bg-zinc-100" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-zinc-900">{it.name}</p>
                    <p className="text-xs text-zinc-500">{it.size ? `Size ${it.size} · ` : ''}{formatCurrency(it.price)} × {it.quantity}</p>
                  </div>
                  <p className="font-semibold text-zinc-900">{formatCurrency(it.price * it.quantity)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-zinc-500">Tạm tính</dt><dd>{formatCurrency(o.subtotal)}</dd></div>
              {o.delivery === 'SHIP' && <div className="flex justify-between"><dt className="text-zinc-500">Phí giao hàng</dt><dd>{o.shippingFee ? formatCurrency(o.shippingFee) : 'Miễn phí'}</dd></div>}
              <div className="flex justify-between border-t border-zinc-100 pt-1 text-base font-bold"><dt>Tổng cộng</dt><dd className="text-brand-600">{formatCurrency(o.total)}</dd></div>
            </dl>
          </section>

          <section className="space-y-4 text-sm">
            <div className="rounded-lg bg-zinc-50 p-3">
              <p className="font-semibold text-zinc-900">{o.customerName}</p>
              <a href={telHref(o.phone)} className="mt-1 inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline"><Phone className="h-4 w-4" />{o.phone}</a>
              <p className="mt-2 text-zinc-700"><span className="text-zinc-500">Nhận hàng: </span>{DELIVERY_LABEL[o.delivery]}{o.facilityName && ` – ${o.facilityName}`}</p>
              {o.address && <p className="text-zinc-700"><span className="text-zinc-500">Địa chỉ: </span>{o.address}</p>}
              <p className="text-zinc-700"><span className="text-zinc-500">Khách chọn: </span>{PAYMENT_LABEL[o.paymentMethod]}</p>
              {o.paid && <p className="text-emerald-700">Đã thu {METHOD_LABEL[o.paidMethod] ? `(${METHOD_LABEL[o.paidMethod].toLowerCase()})` : ''} lúc {dateTime(o.paidAt)}</p>}
              {o.note && <p className="mt-2 rounded bg-amber-50 px-2 py-1 text-amber-800"><span className="font-medium">Khách nhắn: </span>{o.note}</p>}
            </div>

            <label className="block print:hidden">
              <span className="mb-1 block font-medium text-zinc-700">Ghi chú nội bộ <span className="font-normal text-zinc-400">(khách không thấy)</span></span>
              <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-zinc-200 px-3 py-2 outline-none focus:border-brand-500" placeholder="VD: đã gọi, hẹn nhận CN tại sân Gamuda" />
              {note !== (o.adminNote || '') && (
                <button onClick={() => run('note', () => shopApi.updateOrder(o.id, { adminNote: note }))} disabled={!!busy} className="mt-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">{busy === 'note' ? 'Đang lưu...' : 'Lưu ghi chú'}</button>
              )}
            </label>
          </section>
        </div>

        {error && <p className="mx-6 mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {!closed && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-6 py-4 print:hidden">
            <div className="flex flex-wrap gap-2">
              {confirmCancel ? (
                <>
                  <span className="self-center text-sm text-red-700">Hủy đơn và trả hàng về kho?</span>
                  <button onClick={() => run('cancel', () => shopApi.updateOrder(o.id, { status: 'CANCELLED' }))} disabled={!!busy} className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">{busy === 'cancel' ? 'Đang hủy...' : 'Hủy đơn'}</button>
                  <button onClick={() => setConfirmCancel(false)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">Không</button>
                </>
              ) : (
                <button onClick={() => setConfirmCancel(true)} disabled={!!busy || o.paid} title={o.paid ? 'Đơn đã thu tiền: hoàn tiền và bấm "Chưa thu tiền" trước khi hủy' : undefined} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"><Ban className="h-4 w-4" />Hủy đơn</button>
              )}
              {o.paid ? (
                <button onClick={() => run('unpaid', () => shopApi.setUnpaid(o.id))} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"><Undo2 className="h-4 w-4" />Chưa thu tiền</button>
              ) : (
                <>
                  <button onClick={() => run('paid', () => shopApi.setPaid(o.id, 'TRANSFER'))} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"><Wallet className="h-4 w-4" />Đã nhận chuyển khoản</button>
                  <button onClick={() => run('paid', () => shopApi.setPaid(o.id, 'CASH'))} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"><Wallet className="h-4 w-4" />Đã thu tiền mặt</button>
                </>
              )}
            </div>
            {next && (
              <button onClick={() => run('next', () => shopApi.updateOrder(o.id, { status: next[0] }))} disabled={!!busy} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
                {React.createElement(next[2], { className: 'h-4 w-4' })}{busy === 'next' ? 'Đang lưu...' : next[1]}
              </button>
            )}
          </div>
        )}
        {o.status === 'DELIVERING' && !o.paid && <p className="px-6 pb-3 text-xs text-zinc-500 print:hidden">Bấm "Khách đã nhận hàng" khi chưa thu tiền thì hệ thống ghi là đã thu theo cách khách chọn ({PAYMENT_LABEL[o.paymentMethod].toLowerCase()}).</p>}
      </div>
    </div>
  );
}
