import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Plus, Star, Trash2, X } from 'lucide-react';
import shopApi, { AGE_GROUPS, PRODUCT_CATEGORY, productImageUrl } from '../../api/shopApi';
import { parseMoney } from '../../api/financeApi';
import { shrinkImage } from '../../utils/imageResize';
import { getErrorMessage } from '../../utils/errors';
import { formatCurrency } from '../../utils/formatters';

const inputCls = (err) =>
  `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 ${err ? 'border-red-400' : 'border-zinc-200'}`;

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

/** Mẫu size hay dùng, bấm là điền sẵn */
const SIZE_PRESETS = [
  ['Không chia size', ['']],
  ['Áo trẻ em', ['4', '6', '8', '10', '12', '14']],
  ['Áo S – XL', ['S', 'M', 'L', 'XL']],
  ['Giày 28 – 38', ['28', '29', '30', '31', '32', '33', '34', '35', '36', '37', '38']],
  ['Bóng số 3 – 5', ['Số 3', 'Số 4', 'Số 5']],
];

const MAX_IMAGES = 8;

export default function ProductFormModal({ open, initial, saving, onSubmit, onClose }) {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setUploadError('');
    setForm(initial ? {
      name: initial.name,
      category: initial.category || 'OTHER',
      description: initial.description || '',
      price: String(initial.price),
      salePrice: initial.salePrice ? String(initial.salePrice) : '',
      imageIds: [...(initial.imageIds || [])],
      variants: initial.variants.map((v) => ({ size: v.size, stock: String(v.stock) })),
      ageGroups: [...(initial.ageGroups || [])],
      active: initial.active,
      featured: initial.featured,
    } : {
      name: '', category: 'JERSEY', description: '', price: '', salePrice: '', imageIds: [],
      variants: SIZE_PRESETS[1][1].map((size) => ({ size, stock: '0' })), ageGroups: [], active: true, featured: false,
    });
  }, [open, initial]);

  if (!open || !form) return null;

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const setVariant = (i, k) => (e) => setForm((f) => ({ ...f, variants: f.variants.map((v, j) => (j === i ? { ...v, [k]: e.target.value } : v)) }));
  const applyPreset = (sizes) => setForm((f) => ({
    ...f,
    variants: sizes.map((size) => ({ size, stock: f.variants.find((v) => v.size === size)?.stock ?? '0' })),
  }));
  const noSize = form.variants.length === 1 && !form.variants[0].size;

  const addImages = async (files) => {
    const room = MAX_IMAGES - form.imageIds.length;
    const list = [...files].slice(0, room);
    if (!list.length) { setUploadError(`Mỗi sản phẩm tối đa ${MAX_IMAGES} ảnh`); return; }
    setUploadError('');
    setUploading(list.length);
    for (const file of list) {
      try {
        const small = await shrinkImage(file, 1400, 0.85);
        const { id } = await shopApi.uploadImage(small);
        setForm((f) => ({ ...f, imageIds: [...f.imageIds, id] }));
      } catch (e) {
        setUploadError(getErrorMessage(e, `Không tải được ảnh "${file.name}"`));
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };
  const moveImage = (i, step) => setForm((f) => {
    const ids = [...f.imageIds];
    const j = i + step;
    if (j < 0 || j >= ids.length) return f;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    return { ...f, imageIds: ids };
  });
  const makeCover = (i) => setForm((f) => ({ ...f, imageIds: [f.imageIds[i], ...f.imageIds.filter((_, j) => j !== i)] }));
  const removeImage = (i) => setForm((f) => ({ ...f, imageIds: f.imageIds.filter((_, j) => j !== i) }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    const price = parseMoney(form.price);
    const sale = form.salePrice.trim() ? parseMoney(form.salePrice) : 0;
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên sản phẩm';
    if (!Number.isFinite(price) || price < 1000) errs.price = 'Giá tối thiểu 1.000đ';
    if (!Number.isFinite(sale) || sale < 0) errs.salePrice = 'Giá khuyến mãi không hợp lệ';
    else if (sale > 0 && sale >= price) errs.salePrice = 'Giá khuyến mãi phải thấp hơn giá gốc';
    const variants = form.variants.map((v) => ({ size: v.size.trim(), stock: Number(v.stock) }));
    if (!variants.length) errs.variants = 'Cần ít nhất một dòng số lượng';
    else if (variants.some((v) => !Number.isInteger(v.stock) || v.stock < 0)) errs.variants = 'Số lượng phải là số nguyên ≥ 0';
    else if (variants.length > 1 && variants.some((v) => !v.size)) errs.variants = 'Sản phẩm có nhiều size thì dòng nào cũng phải ghi tên size';
    else if (new Set(variants.map((v) => v.size.toLowerCase())).size !== variants.length) errs.variants = 'Có size bị trùng';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      name: form.name.trim(), category: form.category, description: form.description.trim(),
      price, salePrice: sale, imageIds: form.imageIds, variants, ageGroups: form.ageGroups, active: form.active, featured: form.featured,
    });
  };

  const total = form.variants.reduce((s, v) => s + (Number(v.stock) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4">
      <form onSubmit={submit} className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-zinc-900">{initial ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h2>
          <button type="button" onClick={onClose} className="text-zinc-400 hover:text-zinc-600" aria-label="Đóng"><X className="h-5 w-5" /></button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Tên sản phẩm *" error={errors.name} full>
              <input className={inputCls(errors.name)} value={form.name} onChange={set('name')} maxLength={120} placeholder="VD: Áo đấu FYFA 2026 sân nhà" />
            </Field>
            <Field label="Loại">
              <select className={inputCls()} value={form.category} onChange={set('category')}>
                {Object.entries(PRODUCT_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Giá bán *" error={errors.price} hint={parseMoney(form.price) > 0 ? formatCurrency(parseMoney(form.price)) : undefined}>
                <input className={inputCls(errors.price)} value={form.price} onChange={set('price')} inputMode="numeric" placeholder="250000" />
              </Field>
              <Field label="Giá khuyến mãi" error={errors.salePrice} hint={parseMoney(form.salePrice) > 0 ? formatCurrency(parseMoney(form.salePrice)) : 'Để trống nếu không giảm'}>
                <input className={inputCls(errors.salePrice)} value={form.salePrice} onChange={set('salePrice')} inputMode="numeric" />
              </Field>
            </div>
            <Field label="Mô tả" full hint="Chất liệu, cách chọn size, lưu ý khi giặt...">
              <textarea rows={3} maxLength={2000} className={inputCls()} value={form.description} onChange={set('description')} />
            </Field>
          </div>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-800">Ảnh sản phẩm <span className="font-normal text-zinc-500">({form.imageIds.length}/{MAX_IMAGES}, ảnh đầu là ảnh đại diện)</span></h3>
            </div>
            <div className="flex flex-wrap gap-3">
              {form.imageIds.map((id, i) => (
                <div key={id} className={`group relative h-28 w-28 overflow-hidden rounded-lg border ${i === 0 ? 'border-brand-500 ring-2 ring-brand-100' : 'border-zinc-200'}`}>
                  <img src={productImageUrl(id)} alt="" className="h-full w-full object-cover" />
                  {i === 0 && <span className="absolute left-1 top-1 rounded bg-brand-500 px-1.5 text-[11px] font-semibold text-white">Đại diện</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-zinc-900/60 p-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                    <button type="button" onClick={() => moveImage(i, -1)} className="rounded p-1 text-white hover:bg-white/20" title="Sang trái"><ArrowLeft className="h-3.5 w-3.5" /></button>
                    {i > 0 && <button type="button" onClick={() => makeCover(i)} className="rounded p-1 text-white hover:bg-white/20" title="Làm ảnh đại diện"><Star className="h-3.5 w-3.5" /></button>}
                    <button type="button" onClick={() => removeImage(i)} className="rounded p-1 text-white hover:bg-red-500" title="Bỏ ảnh"><Trash2 className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => moveImage(i, 1)} className="rounded p-1 text-white hover:bg-white/20" title="Sang phải"><ArrowRight className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
              {Array.from({ length: uploading }).map((_, i) => <div key={`up${i}`} className="grid h-28 w-28 animate-pulse place-items-center rounded-lg bg-zinc-100 text-xs text-zinc-500">Đang tải...</div>)}
              {form.imageIds.length + uploading < MAX_IMAGES && (
                <button type="button" onClick={() => fileRef.current?.click()} className="grid h-28 w-28 place-items-center rounded-lg border-2 border-dashed border-zinc-300 text-zinc-500 hover:border-brand-500 hover:text-brand-600">
                  <span className="grid justify-items-center gap-1 text-xs font-medium"><ImagePlus className="h-6 w-6" />Thêm ảnh</span>
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} />
            </div>
            {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
          </section>

          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-zinc-800">Size và số lượng trong kho <span className="font-normal text-zinc-500">(tổng {total})</span></h3>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map(([label, sizes]) => (
                  <button type="button" key={label} onClick={() => applyPreset(sizes)} className="rounded-full border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:border-brand-500 hover:text-brand-600">{label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {form.variants.map((v, i) => (
                <div key={i} className="flex items-center gap-1 rounded-lg border border-zinc-200 p-1.5">
                  {!noSize && <input className="w-14 rounded-md border border-zinc-200 px-2 py-1.5 text-sm font-semibold outline-none focus:border-brand-500" value={v.size} onChange={setVariant(i, 'size')} placeholder="Size" maxLength={20} aria-label="Tên size" />}
                  <input className="min-w-0 flex-1 rounded-md border border-zinc-200 px-2 py-1.5 text-sm outline-none focus:border-brand-500" value={v.stock} onChange={setVariant(i, 'stock')} inputMode="numeric" aria-label={`Số lượng ${v.size || ''}`} placeholder="SL" />
                  {form.variants.length > 1 && (
                    <button type="button" onClick={() => setForm((f) => ({ ...f, variants: f.variants.filter((_, j) => j !== i) }))} className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600" title="Bỏ size"><Trash2 className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              ))}
            </div>
            {noSize && <p className="mt-1 text-xs text-zinc-500">Sản phẩm không chia size: chỉ nhập số lượng.</p>}
            {!noSize && (
              <button type="button" onClick={() => setForm((f) => ({ ...f, variants: [...f.variants, { size: '', stock: '0' }] }))} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                <Plus className="h-4 w-4" /> Thêm size
              </button>
            )}
            {errors.variants && <p className="mt-1 text-xs text-red-600">{errors.variants}</p>}
          </section>

          <section>
            <h3 className="text-sm font-semibold text-zinc-800">Lứa tuổi phù hợp <span className="font-normal text-zinc-500">(dùng cho bộ lọc Độ tuổi; không chọn = mọi lứa tuổi)</span></h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {AGE_GROUPS.map(([k, label]) => {
                const on = form.ageGroups.includes(k);
                return (
                  <button type="button" key={k} onClick={() => setForm((f) => ({ ...f, ageGroups: on ? f.ageGroups.filter((x) => x !== k) : [...f.ageGroups, k] }))} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-zinc-200 text-zinc-600 hover:border-zinc-300'}`}>{label}</button>
                );
              })}
            </div>
          </section>

          <section className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
              <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={form.active} onChange={set('active')} /> Đang bán (hiện trên trang chủ)
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-zinc-700">
              <input type="checkbox" className="h-4 w-4 accent-brand-500" checked={form.featured} onChange={set('featured')} /> Nổi bật (đưa lên đầu)
            </label>
          </section>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-100 px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Hủy</button>
          <button type="submit" disabled={saving || uploading > 0} className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {saving ? 'Đang lưu...' : uploading > 0 ? 'Đang tải ảnh...' : initial ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
          </button>
        </div>
      </form>
    </div>
  );
}
