import { useCallback, useEffect, useState } from 'react';
import axiosClient from './axiosClient';

/** Loại sản phẩm, theo thứ tự hiện trên trang chủ */
export const PRODUCT_CATEGORY = {
  JERSEY: 'Áo đấu',
  UNIFORM: 'Đồng phục',
  SHOES: 'Giày',
  BALL: 'Bóng',
  ACCESSORY: 'Phụ kiện',
  OTHER: 'Khác',
};

export const ORDER_STATUS = {
  NEW: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-700', step: 0 },
  CONFIRMED: { label: 'Đã xác nhận', cls: 'bg-sky-50 text-sky-700', step: 1 },
  DELIVERING: { label: 'Đang giao / chờ nhận', cls: 'bg-violet-50 text-violet-700', step: 2 },
  COMPLETED: { label: 'Hoàn thành', cls: 'bg-emerald-50 text-emerald-700', step: 3 },
  CANCELLED: { label: 'Đã hủy', cls: 'bg-zinc-100 text-zinc-600', step: -1 },
};

/** Lứa tuổi phù hợp của sản phẩm (để trống = mọi lứa tuổi) */
export const AGE_GROUPS = [['U7', 'U5 – U7'], ['U10', 'U8 – U10'], ['U13', 'U11 – U13'], ['U15', 'U14 – U15']];

export const SHOP_PATH = '/cua-hang';

export const PAYMENT_LABEL = { CASH: 'Tiền mặt khi nhận hàng', TRANSFER: 'Chuyển khoản' };
export const DELIVERY_LABEL = { PICKUP: 'Nhận tại sân', SHIP: 'Giao tận nơi' };

/** Ngân hàng hay dùng, mã theo VietQR. Ngân hàng khác: gõ mã vào ô. */
export const BANKS = [
  ['VCB', 'Vietcombank'], ['BIDV', 'BIDV'], ['ICB', 'VietinBank'], ['VBA', 'Agribank'], ['MB', 'MB Bank'],
  ['TCB', 'Techcombank'], ['ACB', 'ACB'], ['VPB', 'VPBank'], ['TPB', 'TPBank'], ['STB', 'Sacombank'],
  ['VIB', 'VIB'], ['SHB', 'SHB'], ['HDB', 'HDBank'], ['OCB', 'OCB'], ['MSB', 'MSB'], ['SEAB', 'SeABank'],
  ['LPB', 'LPBank'], ['EIB', 'Eximbank'], ['NAB', 'Nam A Bank'], ['CAKE', 'CAKE by VPBank'], ['TIMO', 'Timo'],
];

const shopApi = {
  // Khách xem (không cần đăng nhập)
  get: async () => (await axiosClient.get('/public/shop')).data,

  // Admin
  products: async () => (await axiosClient.get('/shop/products')).data,
  saveProduct: async (id, payload) => (await (id ? axiosClient.put(`/shop/products/${id}`, payload) : axiosClient.post('/shop/products', payload))).data,
  removeProduct: async (id) => axiosClient.delete(`/shop/products/${id}`),
  uploadImage: async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return (await axiosClient.post('/shop/images', fd, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  orders: async (params) => (await axiosClient.get('/shop/orders', { params })).data,
  summary: async (month) => (await axiosClient.get('/shop/orders/summary', { params: { month } })).data,
  updateOrder: async (id, payload) => (await axiosClient.patch(`/shop/orders/${id}`, payload)).data,
  setPaid: async (id, method) => (await axiosClient.post(`/shop/orders/${id}/paid`, { method })).data,
  setUnpaid: async (id) => (await axiosClient.post(`/shop/orders/${id}/unpaid`)).data,
  settings: async () => (await axiosClient.get('/shop/settings')).data,
  saveSettings: async (payload) => (await axiosClient.put('/shop/settings', payload)).data,
};

/** Ảnh sản phẩm là công khai nên dùng thẳng trong <img src> */
export const productImageUrl = (id) => `${axiosClient.defaults.baseURL}/public/shop/images/${id}`;

export const effectivePrice = (p) => (p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price);
export const totalStock = (p) => (p.variants || []).reduce((s, v) => s + v.stock, 0);
export const hasSizes = (p) => (p.variants || []).some((v) => v.size);

/** Mã QR chuyển khoản theo chuẩn VietQR: quét bằng app ngân hàng là điền sẵn số tiền và nội dung */
export const vietQrUrl = (bank, amount, info) =>
  `https://img.vietqr.io/image/${encodeURIComponent(bank.bankCode)}-${encodeURIComponent(bank.accountNumber)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(info)}${bank.accountName ? `&accountName=${encodeURIComponent(bank.accountName)}` : ''}`;

export const money = (v) => `${new Intl.NumberFormat('vi-VN').format(v || 0)}đ`;

/** Tài khoản của người đang đăng nhập: thông tin, địa chỉ, đặt hàng, đơn của mình */
export const accountApi = {
  profile: async () => (await axiosClient.get('/account/profile')).data,
  saveProfile: async (payload) => (await axiosClient.put('/account/profile', payload)).data,
  orders: async () => (await axiosClient.get('/account/orders')).data,
  placeOrder: async (payload) => (await axiosClient.post('/account/orders', payload)).data,
};

/** Đủ thông tin để mua: họ tên, số điện thoại, địa chỉ (khớp AccountService.canBuy ở backend) */
export const canBuy = (u) => !!(u?.fullName?.trim() && /^0\d{9}$/.test(u?.phone || '') && u?.address?.trim());

/** Trang tài khoản (thông tin, địa chỉ, đơn hàng) */
export const ACCOUNT_PATH = '/tai-khoan';

const CART_KEY = 'fyfa_cart';
const WISH_KEY = 'fyfa_wishlist';

/** Sản phẩm yêu thích, lưu trên trình duyệt */
export function useWishlist() {
  const [ids, setIds] = useState(() => read(WISH_KEY));
  useEffect(() => write(WISH_KEY, ids), [ids]);
  const toggle = useCallback((id) => setIds((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id])), []);
  return { ids, toggle, has: (id) => ids.includes(id) };
}
const INTENT_KEY = 'fyfa_shop_intent';
const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* trình duyệt chặn lưu: giỏ vẫn chạy trong phiên */ } };

/** Món khách định mua trước khi đăng nhập; đăng nhập xong quay lại trang chủ thì tự cho vào giỏ */
export const saveIntent = (intent) => { try { sessionStorage.setItem(INTENT_KEY, JSON.stringify(intent)); } catch { /* bỏ qua */ } };
export const takeIntent = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(INTENT_KEY) || 'null');
    sessionStorage.removeItem(INTENT_KEY);
    return v;
  } catch { return null; }
};

/** Giỏ hàng lưu trên trình duyệt: [{ productId, size, quantity }] */
export function useCart() {
  const [lines, setLines] = useState(() => read(CART_KEY));
  useEffect(() => write(CART_KEY, lines), [lines]);
  const add = useCallback((productId, size, quantity) => setLines((ls) => {
    const i = ls.findIndex((l) => l.productId === productId && l.size === size);
    if (i < 0) return [...ls, { productId, size, quantity }];
    return ls.map((l, j) => (j === i ? { ...l, quantity: l.quantity + quantity } : l));
  }), []);
  const setQty = useCallback((productId, size, quantity) => setLines((ls) => (quantity <= 0
    ? ls.filter((l) => !(l.productId === productId && l.size === size))
    : ls.map((l) => (l.productId === productId && l.size === size ? { ...l, quantity } : l)))), []);
  const clear = useCallback(() => setLines([]), []);
  return { lines, add, setQty, clear, setLines };
}

export default shopApi;
