import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BANKS, vietQrUrl } from '../../api/shopApi';
import { parseMoney } from '../../api/financeApi';
import { formatCurrency } from '../../utils/formatters';

const inputCls = 'w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

function Field({ label, hint, children, full }) {
  return (
    <label className={`block ${full ? 'sm:col-span-2' : ''}`}>
      <span className="mb-1 block text-sm font-medium text-zinc-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

/** Bật / tắt bán hàng, tài khoản nhận chuyển khoản (tạo mã QR), giao hàng */
export default function ShopSettingsModal({ open, initial, saving, onSubmit, onClose }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !initial) return;
    setError('');
    setForm({
      enabled: !!initial.enabled,
      bankCode: initial.bankCode || '',
      bankName: initial.bankName || '',
      accountNumber: initial.accountNumber || '',
      accountName: initial.accountName || '',
      allowShipping: !!initial.allowShipping,
      shippingFee: initial.shippingFee ? String(initial.shippingFee) : '',
      freeShipFrom: initial.freeShipFrom ? String(initial.freeShipFrom) : '',
      note: initial.note || '',
    });
  }, [open, initial]);

  if (!open || !form) return null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const pickBank = (e) => {
    const code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const known = BANKS.find(([c]) => c === code);
    setForm((f) => ({ ...f, bankCode: code, bankName: known ? known[1] : f.bankName }));
  };
  const hasBank = form.bankCode && /^\d{4,20}$/.test(form.accountNumber);

  const submit = (e) => {
    e.preventDefault();
    if (!!form.bankCode !== !!form.accountNumber.trim()) { setError('Nhập đủ cả ngân hàng và số tài khoản, hoặc để trống cả hai'); return; }
    if (form.accountNumber && !/^\d{4,20}$/.test(form.accountNumber.trim())) { setError('Số tài khoản chỉ gồm 4–20 chữ số'); return; }
    const fee = form.shippingFee.trim() ? parseMoney(form.shippingFee) : 0;
    const free = form.freeShipFrom.trim() ? parseMoney(form.freeShipFrom) : 0;
    if (!Number.isFinite(fee) || fee < 0 || !Number.isFinite(free) || free < 0) { setError('Phí giao hàng không hợp lệ'); return; }
    setError('');
    onSubmit({
      enabled: form.enabled, bankCode: form.bankCode, bankName: form.bankName.trim(), accountNumber: form.accountNumber.trim(),
      accountName: form.accountName.trim(), allowShipping: form.allowShipping, shippingFee: fee, freeShipFrom: free, note: form.note.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4">
      <form onSubmit={submit} className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-900">Cài đặt bán hàng</h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-zinc-600" aria-label="Đóng"><X className="h-5 w-5" /></button>
        </div>
        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <label className={`flex items-start gap-3 rounded-xl border p-4 ${form.enabled ? 'border-emerald-300 bg-emerald-50' : 'border-zinc-200'}`}>
            <input type="checkbox" className="mt-0.5 h-5 w-5 accent-emerald-600" checked={form.enabled} onChange={set('enabled')} />
            <span>
              <span className="block font-semibold text-zinc-900">Mở bán trên trang chủ</span>
              <span className="text-sm text-zinc-600">Tắt thì mục Cửa hàng ẩn khỏi trang chủ và khách không đặt được hàng. Đơn cũ vẫn giữ nguyên.</span>
            </span>
          </label>

          <section>
            <h3 className="text-sm font-semibold text-zinc-800">Tài khoản nhận chuyển khoản</h3>
            <p className="mb-3 text-xs text-zinc-500">Có tài khoản thì khách chọn được "Chuyển khoản" và nhận mã QR điền sẵn số tiền, nội dung là mã đơn. Để trống thì khách chỉ trả tiền mặt.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Ngân hàng" hint="Chọn trong danh sách hoặc gõ mã VietQR của ngân hàng">
                <input className={inputCls} list="shop-banks" value={form.bankCode} onChange={pickBank} placeholder="VD: VCB, MB, TCB" maxLength={12} />
                <datalist id="shop-banks">{BANKS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</datalist>
              </Field>
              <Field label="Tên ngân hàng (hiện cho khách)">
                <input className={inputCls} value={form.bankName} onChange={set('bankName')} maxLength={100} />
              </Field>
              <Field label="Số tài khoản">
                <input className={inputCls} value={form.accountNumber} onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value.replace(/\D/g, '').slice(0, 20) }))} inputMode="numeric" />
              </Field>
              <Field label="Chủ tài khoản">
                <input className={inputCls} value={form.accountName} onChange={set('accountName')} maxLength={100} placeholder="VD: NGUYEN VAN A" />
              </Field>
            </div>
            {hasBank && (
              <div className="mt-3 flex items-center gap-4 rounded-lg bg-zinc-50 p-3">
                <img src={vietQrUrl(form, 10000, 'FYTEST')} alt="Mã QR thử" className="h-28 w-28 rounded bg-white object-contain" />
                <p className="text-xs text-zinc-600">Mã QR thử 10.000đ. Quét bằng app ngân hàng (không cần chuyển) để kiểm tra đúng tên chủ tài khoản. Nếu ảnh không hiện, mã ngân hàng có thể sai.</p>
              </div>
            )}
          </section>

          <section>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-800">
              <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={form.allowShipping} onChange={set('allowShipping')} /> Nhận giao tận nơi
            </label>
            <p className="mb-3 text-xs text-zinc-500">Không bật thì khách chỉ chọn được nhận hàng tại sân.</p>
            {form.allowShipping && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Phí giao hàng" hint={parseMoney(form.shippingFee) > 0 ? formatCurrency(parseMoney(form.shippingFee)) : 'Để trống = miễn phí'}>
                  <input className={inputCls} value={form.shippingFee} onChange={set('shippingFee')} inputMode="numeric" placeholder="30000" />
                </Field>
                <Field label="Miễn phí giao cho đơn từ" hint={parseMoney(form.freeShipFrom) > 0 ? formatCurrency(parseMoney(form.freeShipFrom)) : 'Để trống = không miễn'}>
                  <input className={inputCls} value={form.freeShipFrom} onChange={set('freeShipFrom')} inputMode="numeric" placeholder="500000" />
                </Field>
              </div>
            )}
          </section>

          <Field label="Ghi chú cho khách khi đặt hàng" hint="VD: Hàng nhận tại sân vào buổi tập T7, CN. Đổi size miễn phí trong 7 ngày.">
            <textarea rows={2} className={inputCls} value={form.note} onChange={set('note')} maxLength={300} />
          </Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </div>
        <div className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Hủy</button>
          <button type="submit" disabled={saving} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">{saving ? 'Đang lưu...' : 'Lưu cài đặt'}</button>
        </div>
      </form>
    </div>
  );
}
