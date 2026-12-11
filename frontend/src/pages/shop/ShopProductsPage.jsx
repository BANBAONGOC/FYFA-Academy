import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ClipboardList, Eye, EyeOff, Package, Pencil, Plus, Search, Settings, ShoppingBag, Star, Trash2 } from 'lucide-react';
import shopApi, { effectivePrice, PRODUCT_CATEGORY, productImageUrl, totalStock } from '../../api/shopApi';
import { getErrorMessage } from '../../utils/errors';
import { formatCurrency } from '../../utils/formatters';
import ProductFormModal from '../../components/shop/ProductFormModal.jsx';
import ShopSettingsModal from '../../components/shop/ShopSettingsModal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';

const LOW = 5;

function stockState(p) {
  const total = totalStock(p);
  if (total === 0) return { label: 'Hết hàng', cls: 'bg-red-50 text-red-700' };
  if (p.variants.some((v) => v.stock === 0) || total <= LOW) return { label: 'Sắp hết', cls: 'bg-amber-50 text-amber-700' };
  return { label: 'Còn hàng', cls: 'bg-emerald-50 text-emerald-700' };
}

/** Quản lý sản phẩm của Cửa hàng trên trang chủ – chỉ Admin */
export default function ShopProductsPage() {
  const [products, setProducts] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [category, setCategory] = useState('');
  const [view, setView] = useState('');
  const [keyword, setKeyword] = useState('');

  const [editing, setEditing] = useState(undefined); // undefined = đóng, null = thêm mới
  const [saving, setSaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [list, s] = await Promise.all([shopApi.products(), shopApi.settings()]);
      setProducts(list);
      setSettings(s);
    } catch (e) {
      setError(getErrorMessage(e, 'Không tải được sản phẩm'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const stats = useMemo(() => ({
    active: products.filter((p) => p.active).length,
    out: products.filter((p) => p.active && totalStock(p) === 0).length,
    low: products.filter((p) => p.active && totalStock(p) > 0 && stockState(p).label === 'Sắp hết').length,
    stock: products.reduce((s, p) => s + totalStock(p), 0),
  }), [products]);

  const shown = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return products.filter((p) => (!category || p.category === category)
      && (!view || (view === 'active' ? p.active : view === 'hidden' ? !p.active : stockState(p).label !== 'Còn hàng'))
      && (!kw || p.name.toLowerCase().includes(kw)));
  }, [products, category, view, keyword]);

  const save = async (payload) => {
    setSaving(true);
    try {
      await shopApi.saveProduct(editing?.id, payload);
      setToast(editing ? 'Đã lưu sản phẩm' : 'Đã thêm sản phẩm');
      setEditing(undefined);
      await load();
    } catch (e) {
      setToast(getErrorMessage(e, 'Lưu thất bại'));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p, key) => {
    try {
      await shopApi.saveProduct(p.id, { ...p, [key]: !p[key] });
      setToast(key === 'active' ? (p.active ? `Đã ẩn ${p.name}` : `Đã mở bán ${p.name}`) : (p.featured ? 'Đã bỏ nổi bật' : 'Đã đưa lên nổi bật'));
      await load();
    } catch (e) {
      setToast(getErrorMessage(e));
    }
  };

  const saveSettings = async (payload) => {
    setSaving(true);
    try {
      setSettings(await shopApi.saveSettings(payload));
      setSettingsOpen(false);
      setToast('Đã lưu cài đặt bán hàng');
    } catch (e) {
      setToast(getErrorMessage(e, 'Lưu thất bại'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setRemoving(true);
    try {
      await shopApi.removeProduct(deleting.id);
      setToast(`Đã xóa ${deleting.name}`);
      setDeleting(null);
      await load();
    } catch (e) {
      setToast(getErrorMessage(e));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">Sản phẩm</h1>
          <p className="mt-1 text-sm text-zinc-500">Hàng bán ở mục Cửa hàng trên trang chủ: giá, ảnh, size và số lượng trong kho</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/shop/orders" className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"><ClipboardList className="h-4 w-4" /> Đơn hàng</Link>
          <button onClick={() => setSettingsOpen(true)} disabled={!settings} className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"><Settings className="h-4 w-4" /> Cài đặt bán hàng</button>
          <button onClick={() => setEditing(null)} className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"><Plus className="h-4 w-4" /> Thêm sản phẩm</button>
        </div>
      </div>

      {settings && !settings.enabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> Cửa hàng đang tắt: khách chưa thấy mục Cửa hàng trên trang chủ.</span>
          <button onClick={() => setSettingsOpen(true)} className="rounded-lg bg-amber-600 px-3 py-1.5 font-medium text-white hover:bg-amber-700">Mở bán</button>
        </div>
      )}
      {settings?.enabled && !settings.accountNumber && (
        <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">Chưa nhập tài khoản ngân hàng nên khách chỉ trả tiền mặt. Vào <button onClick={() => setSettingsOpen(true)} className="font-semibold underline">Cài đặt bán hàng</button> để nhận chuyển khoản bằng mã QR.</p>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          ['Đang bán', stats.active, ShoppingBag, 'text-brand-600 bg-brand-50'],
          ['Hết hàng', stats.out, AlertTriangle, 'text-red-600 bg-red-50'],
          ['Sắp hết / thiếu size', stats.low, Package, 'text-amber-600 bg-amber-50'],
          ['Tổng số trong kho', stats.stock, Package, 'text-emerald-600 bg-emerald-50'],
        ].map(([label, value, Icon, cls]) => (
          <div key={label} className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4">
            <span className={`rounded-lg p-2.5 ${cls}`}><Icon className="h-5 w-5" /></span>
            <div><p className="text-xs text-zinc-500">{label}</p><p className="text-xl font-bold text-zinc-900">{value}</p></div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm sản phẩm" className="w-56 rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
          <option value="">Mọi loại</option>
          {Object.entries(PRODUCT_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={view} onChange={(e) => setView(e.target.value)} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm">
          <option value="">Mọi trạng thái</option>
          <option value="active">Đang bán</option>
          <option value="hidden">Đang ẩn</option>
          <option value="stock">Hết / sắp hết hàng</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl bg-red-50 py-10 text-center text-sm text-red-700">{error} <button onClick={load} className="font-semibold underline">Tải lại</button></div>
      ) : loading ? (
        <div className="py-16 text-center text-sm text-zinc-500">Đang tải...</div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white py-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-zinc-300" />
          <p className="mt-2 text-sm text-zinc-500">{products.length ? 'Không có sản phẩm khớp bộ lọc' : 'Chưa có sản phẩm nào. Bấm "Thêm sản phẩm" để bắt đầu bán.'}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">Sản phẩm</th>
                <th className="px-4 py-3">Giá</th>
                <th className="px-4 py-3">Kho theo size</th>
                <th className="px-4 py-3">Đã bán</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {shown.map((p) => {
                const st = stockState(p);
                const now = effectivePrice(p);
                return (
                  <tr key={p.id} className={p.active ? '' : 'bg-zinc-50/60 text-zinc-500'}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.imageIds[0] ? <img src={productImageUrl(p.imageIds[0])} alt="" className="h-12 w-12 rounded-lg object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-lg bg-zinc-100 text-zinc-400"><ShoppingBag className="h-5 w-5" /></span>}
                        <div>
                          <p className="font-semibold text-zinc-900">{p.name}{p.featured && <Star className="ml-1 inline h-3.5 w-3.5 fill-amber-400 text-amber-400" />}</p>
                          <p className="text-xs text-zinc-500">{PRODUCT_CATEGORY[p.category]}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-zinc-900">{formatCurrency(now)}</p>
                      {now < p.price && <p className="text-xs text-zinc-400 line-through">{formatCurrency(p.price)}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex max-w-xs flex-wrap gap-1">
                        {p.variants.map((v) => (
                          <span key={v.size} className={`rounded px-1.5 py-0.5 text-xs font-medium ${v.stock === 0 ? 'bg-red-50 text-red-600' : v.stock <= LOW ? 'bg-amber-50 text-amber-700' : 'bg-zinc-100 text-zinc-700'}`}>
                            {v.size ? `${v.size}: ` : 'SL: '}{v.stock}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">{p.soldCount || 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.active ? 'bg-brand-50 text-brand-700' : 'bg-zinc-100 text-zinc-600'}`}>{p.active ? 'Đang bán' : 'Đang ẩn'}</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => toggle(p, 'featured')} className="rounded-lg p-2 text-zinc-500 hover:bg-amber-50 hover:text-amber-600" title={p.featured ? 'Bỏ nổi bật' : 'Đưa lên nổi bật'}><Star className={`h-4 w-4 ${p.featured ? 'fill-amber-400 text-amber-500' : ''}`} /></button>
                        <button onClick={() => toggle(p, 'active')} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" title={p.active ? 'Ẩn khỏi trang chủ' : 'Mở bán'}>{p.active ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                        <button onClick={() => setEditing(p)} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900" title="Sửa"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => setDeleting(p)} className="rounded-lg p-2 text-zinc-500 hover:bg-red-50 hover:text-red-600" title="Xóa"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ProductFormModal open={editing !== undefined} initial={editing} saving={saving} onSubmit={save} onClose={() => setEditing(undefined)} />
      <ShopSettingsModal open={settingsOpen} initial={settings} saving={saving} onSubmit={saveSettings} onClose={() => setSettingsOpen(false)} />
      <ConfirmDialog
        open={!!deleting}
        title="Xóa sản phẩm?"
        message={`Xóa hẳn "${deleting?.name}". Đơn hàng cũ vẫn giữ tên và giá. Nếu chỉ tạm ngừng bán, hãy bấm ẩn thay vì xóa.`}
        confirmText="Xóa"
        loading={removing}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
      {toast && <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg">{toast}</div>}
    </div>
  );
}
