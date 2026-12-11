import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, CircleCheck, ClipboardList, Copy, Heart, LogIn, Mail, MapPin, Minus, PackageSearch, Pencil, Phone, Plus, QrCode, Settings, ShoppingBag, ShoppingCart, Store, Trash2, Truck, UserRound, Wallet } from 'lucide-react';
import {
  accountApi, ACCOUNT_PATH, canBuy, effectivePrice, hasSizes, money, PRODUCT_CATEGORY,
  productImageUrl, saveIntent, SHOP_PATH, takeIntent, totalStock, vietQrUrl,
} from '../../api/shopApi';
import { telHref } from '../../api/homeApi';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../utils/roles';
import { getErrorMessage } from '../../utils/errors';
import { EditBtn, EditContext } from './EditContext.jsx';
import Panel from './Panel.jsx';
import './shop.css';

const LOW_STOCK = 5;

function Price({ product, big }) {
  const now = effectivePrice(product);
  return (
    <p className={`sh-price ${big ? 'is-big' : ''}`}>
      <strong>{money(now)}</strong>
      {now < product.price && <s>{money(product.price)}</s>}
    </p>
  );
}

function Photo({ id, alt = '', ...rest }) {
  return id ? <img src={productImageUrl(id)} alt={alt} loading="lazy" {...rest} /> : <span className="sh-nophoto" aria-hidden="true"><ShoppingBag /></span>;
}

function Stepper({ value, max, onChange, label }) {
  return (
    <div className="sh-stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Bớt một" disabled={value <= 1}><Minus /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Thêm một" disabled={value >= max}><Plus /></button>
    </div>
  );
}

/** Nhãn góc trái thẻ sản phẩm, theo thứ tự ưu tiên */
export function badgeOf(p, hotIds = []) {
  const now = effectivePrice(p);
  if (totalStock(p) === 0) return { text: 'Hết hàng', cls: 'is-out' };
  if (now < p.price) return { text: `-${Math.round((1 - now / p.price) * 100)}%`, cls: 'is-sale' };
  if (hotIds.includes(p.id)) return { text: 'Bán chạy', cls: 'is-hot' };
  if (p.featured) return { text: 'Nổi bật', cls: 'is-hot' };
  if (p.createdAt && Date.now() - new Date(p.createdAt).getTime() < 21 * 864e5) return { text: 'Mới', cls: 'is-new' };
  return null;
}

/** Thẻ sản phẩm: ảnh, nhãn, yêu thích, tên, số đã bán, giá, nút thêm vào giỏ. view="list" là dạng hàng ngang. */
export function ProductCard({ product, onOpen, onQuickAdd, liked, onLike, hotIds, view }) {
  const stock = totalStock(product);
  const badge = badgeOf(product, hotIds);
  const sizes = product.variants.filter((v) => v.size).map((v) => v.size);
  return (
    <li className={`sh-card ${view === 'list' ? 'is-list' : ''} ${stock === 0 ? 'is-out' : ''}`}>
      <button type="button" className="sh-card-photo" onClick={onOpen} aria-label={`Xem ${product.name}`}>
        <Photo id={product.imageIds[0]} />
        {badge && <b className={`sh-badge-tag ${badge.cls}`}>{badge.text}</b>}
      </button>
      {onLike && (
        <button type="button" className={`sh-like ${liked ? 'is-on' : ''}`} onClick={onLike} aria-pressed={!!liked} aria-label={liked ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}><Heart aria-hidden="true" /></button>
      )}
      <div className="sh-card-body">
        <small>{PRODUCT_CATEGORY[product.category] || 'Sản phẩm'}</small>
        <h3 className="sh-card-name"><button type="button" onClick={onOpen}>{product.name}</button></h3>
        <span className="sh-card-meta">
          {product.soldCount > 0 ? `Đã bán ${product.soldCount}` : 'Sản phẩm mới'}
          {sizes.length > 0 && ` · Size ${sizes.length > 4 ? `${sizes[0]} – ${sizes[sizes.length - 1]}` : sizes.join(', ')}`}
        </span>
        {view === 'list' && product.description && <p className="sh-card-desc">{product.description.split('\n')[0]}</p>}
        <div className="sh-card-foot">
          <Price product={product} />
          {onQuickAdd && (
            <button type="button" className="sh-add" onClick={onQuickAdd} disabled={stock === 0}>
              <ShoppingCart aria-hidden="true" /><span>{stock === 0 ? 'Hết hàng' : 'Thêm vào giỏ'}</span>
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/** Chi tiết sản phẩm: ảnh, chọn size, số lượng, thêm vào giỏ */
function ProductDetail({ product, inCart, onAdd, onClose }) {
  const sized = hasSizes(product);
  const firstFree = product.variants.find((v) => v.stock > 0);
  const [size, setSize] = useState(sized ? (product.variants.length === 1 ? firstFree?.size ?? null : null) : '');
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const [note, setNote] = useState('');
  const variant = size === null ? null : product.variants.find((v) => v.size === size);
  const already = variant ? inCart(product.id, variant.size) : 0;
  const left = variant ? Math.max(0, variant.stock - already) : 0;
  const stock = totalStock(product);

  const add = (andCheckout) => {
    if (!variant) { setNote('Bạn chọn size giúp trung tâm nhé'); return; }
    if (left <= 0) { setNote(already ? 'Bạn đã cho hết số hàng còn lại vào giỏ' : 'Size này đã hết hàng'); return; }
    onAdd(product.id, variant.size, Math.min(qty, left), andCheckout);
  };

  return (
    <Panel label={product.name} onClose={onClose} className="sh-detail">
      <div className="sh-detail-photos">
        <div className="sh-detail-main"><Photo id={product.imageIds[photo]} alt={product.name} /></div>
        {product.imageIds.length > 1 && (
          <div className="sh-thumbs" role="group" aria-label="Ảnh sản phẩm">
            {product.imageIds.map((id, i) => (
              <button type="button" key={id} aria-pressed={i === photo} onClick={() => setPhoto(i)} aria-label={`Ảnh ${i + 1}`}><img src={productImageUrl(id)} alt="" /></button>
            ))}
          </div>
        )}
      </div>
      <div className="sh-detail-info">
        <small>{PRODUCT_CATEGORY[product.category]}</small>
        <h2>{product.name}</h2>
        <Price product={product} big />
        {product.soldCount > 0 && <p className="sh-muted">Đã bán {product.soldCount}</p>}
        {product.description && <p className="sh-desc">{product.description}</p>}

        {sized && (
          <fieldset className="sh-size">
            <legend>Chọn size</legend>
            <div>
              {product.variants.map((v) => (
                <button type="button" key={v.size} aria-pressed={size === v.size} disabled={v.stock === 0} onClick={() => { setSize(v.size); setQty(1); setNote(''); }}>
                  {v.size}{v.stock === 0 && <small>Hết</small>}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="sh-buy-row">
          <span>Số lượng</span>
          <Stepper value={qty} max={Math.max(1, left)} onChange={(n) => setQty(Math.max(1, Math.min(n, Math.max(1, left))))} label="Số lượng" />
          {variant && variant.stock > 0 && <span className="sh-muted">{variant.stock <= LOW_STOCK ? `Chỉ còn ${variant.stock}` : `Còn ${variant.stock}`}{already > 0 && `, ${already} đã trong giỏ`}</span>}
        </div>
        {note && <p className="sh-warn" role="alert">{note}</p>}

        <div className="sh-detail-actions">
          {stock === 0 ? (
            <p className="sh-warn">Sản phẩm tạm hết hàng. Bạn gọi trung tâm để đặt trước nhé.</p>
          ) : (
            <>
              <button type="button" className="fy-btn fy-btn-glass" onClick={() => add(false)}><span><ShoppingCart aria-hidden="true" />Thêm vào giỏ</span></button>
              <button type="button" className="fy-btn" onClick={() => add(true)}><span>Mua ngay</span></button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}

function CopyCode({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* trình duyệt không cho chép: khách tự ghi lại */ }
  };
  return <button type="button" className="sh-copy" onClick={copy} aria-label={`Chép ${text}`}>{done ? <Check /> : <Copy />}{done ? 'Đã chép' : 'Chép'}</button>;
}

/** Thông tin chuyển khoản + mã QR, hiện ngay sau khi đặt */
function TransferBox({ bank, total, code }) {
  return (
    <div className="sh-transfer">
      <img src={vietQrUrl(bank, total, code)} alt={`Mã QR chuyển ${money(total)} cho đơn ${code}`} />
      <dl>
        <div><dt>Ngân hàng</dt><dd>{bank.bankName || bank.bankCode}</dd></div>
        <div><dt>Số tài khoản</dt><dd>{bank.accountNumber}<CopyCode text={bank.accountNumber} /></dd></div>
        {bank.accountName && <div><dt>Chủ tài khoản</dt><dd>{bank.accountName}</dd></div>}
        <div><dt>Số tiền</dt><dd><b>{money(total)}</b></dd></div>
        <div><dt>Nội dung</dt><dd><b>{code}</b><CopyCode text={code} /></dd></div>
      </dl>
      <p>Mở app ngân hàng, quét mã QR là điền sẵn số tiền và nội dung. Trung tâm xác nhận khi nhận được tiền.</p>
    </div>
  );
}

/** Khách chưa đăng nhập bấm mua: mời đăng nhập / đăng ký. Đăng nhập xong quay lại trang chủ, món đã chọn tự vào giỏ. */
function LoginPanel({ product, onClose }) {
  return (
    <Panel label="Đăng nhập để mua hàng" onClose={onClose} className="sh-login">
      <div className="sh-login-body">
        <span className="sh-login-icon"><UserRound aria-hidden="true" /></span>
        <h2>Đăng nhập để mua hàng</h2>
        <p>Bạn xem cửa hàng thoải mái. Để đặt mua{product ? <> <b>{product.name}</b></> : ''}, bạn đăng nhập và khai báo họ tên, số điện thoại, địa chỉ trong Tài khoản để trung tâm giao hàng và liên hệ.</p>
        <div className="sh-login-actions">
          <Link to="/login" state={{ from: window.location.pathname }} className="fy-btn"><span><LogIn aria-hidden="true" />Đăng nhập</span></Link>
          <Link to="/register" className="fy-btn fy-btn-glass"><span>Tạo tài khoản</span></Link>
        </div>
        <p className="sh-muted">Đăng nhập xong, món bạn vừa chọn sẽ tự vào giỏ hàng. Phụ huynh mới tạo tài khoản cần trung tâm duyệt trước khi đăng nhập.</p>
      </div>
    </Panel>
  );
}

/** Thông tin người nhận lấy từ Tài khoản; chưa đủ thì khai ngay tại đây và lưu vào Tài khoản */
function BuyerInfo({ user, onSaved }) {
  const complete = canBuy(user);
  const lockedPhone = user.role === ROLES.PARENT && !!user.phone;
  const [editing, setEditing] = useState(!complete);
  const [form, setForm] = useState({ fullName: user.fullName || '', phone: user.phone || '', email: user.email || '', address: user.address || '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (!canBuy(user)) setEditing(true); }, [user]);

  const set = (k) => (e) => {
    const v = k === 'phone' ? e.target.value.replace(/\D/g, '').slice(0, 10) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };
  const save = async () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên';
    if (!/^0\d{9}$/.test(form.phone)) errs.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0';
    if (form.address.trim().length < 8) errs.address = 'Ghi rõ số nhà, đường, phường, quận';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Email không hợp lệ';
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById(`sh-${first}`)?.focus(); return; }
    setSaving(true);
    setError('');
    try {
      const u = await accountApi.saveProfile({ fullName: form.fullName.trim(), phone: form.phone, email: form.email.trim(), address: form.address.trim() });
      onSaved(u);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Chưa lưu được thông tin, bạn thử lại giúp trung tâm'));
    } finally {
      setSaving(false);
    }
  };

  if (!editing) {
    return (
      <div className="sc-buyer">
        <dl>
          <div><dt><UserRound aria-hidden="true" />Người nhận</dt><dd>{user.fullName}</dd></div>
          <div><dt><Phone aria-hidden="true" />Điện thoại</dt><dd>{user.phone}</dd></div>
          <div><dt><MapPin aria-hidden="true" />Địa chỉ</dt><dd>{user.address}</dd></div>
          {user.email && <div><dt><Mail aria-hidden="true" />Email</dt><dd>{user.email}</dd></div>}
        </dl>
        <button type="button" className="sc-edit" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Sửa</button>
      </div>
    );
  }
  return (
    <div className="sc-profile">
      {!complete && (
        <p className="sc-tip"><UserRound aria-hidden="true" /><span><b>Khai báo một lần, dùng cho mọi đơn sau.</b> Thông tin được lưu vào Tài khoản của bạn để trung tâm liên hệ và giao hàng.</span></p>
      )}
      <div className="sh-pair">
        <Field id="fullName" label="Họ tên người nhận" error={errors.fullName}><input id="sh-fullName" value={form.fullName} onChange={set('fullName')} autoComplete="name" maxLength={100} placeholder="VD: Nguyễn Văn A" /></Field>
        <Field id="phone" label="Số điện thoại" error={errors.phone}>
          <input id="sh-phone" type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} autoComplete="tel" readOnly={lockedPhone} placeholder="VD: 0912345678" title={lockedPhone ? 'Số điện thoại là tên đăng nhập, liên hệ trung tâm để đổi' : undefined} />
          {lockedPhone && <small className="sc-hint">Là tên đăng nhập của bạn</small>}
        </Field>
      </div>
      <Field id="address" label="Địa chỉ" error={errors.address}>
        <textarea id="sh-address" rows={2} value={form.address} onChange={set('address')} maxLength={300} autoComplete="street-address" placeholder="Số nhà, ngõ, đường, phường / xã, quận / huyện, thành phố" />
      </Field>
      <Field id="email" label="Email (không bắt buộc)" error={errors.email}><input id="sh-email" type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={100} placeholder="Để nhận thông tin đơn hàng" /></Field>
      {error && <p className="sh-warn" role="alert">{error}</p>}
      <div className="sc-profile-actions">
        {complete && <button type="button" className="sc-ghost" onClick={() => setEditing(false)}>Hủy</button>}
        <button type="button" className="sc-save" onClick={save} disabled={saving}><Check aria-hidden="true" />{saving ? 'Đang lưu...' : 'Lưu thông tin người nhận'}</button>
      </div>
    </div>
  );
}

/** Tiêu đề một khối trong giỏ hàng: số thứ tự (dấu tích khi xong), tên, chữ phụ */
function Step({ n, done, title, aside, children }) {
  return (
    <section className={`sc-card ${done ? 'is-done' : ''}`}>
      <div className="sc-card-head">
        <span className="sc-num">{done ? <Check aria-hidden="true" /> : n}</span>
        <h3>{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Giỏ hàng + đặt hàng + màn đặt thành công. Phải đăng nhập và đủ thông tin trong Tài khoản mới đặt được. */
function CartPanel({ shop, items, cart, hotline, user, onUser, onClose, onOrdered, onBrowse }) {
  const [form, setForm] = useState(() => ({ delivery: 'PICKUP', facilityName: shop.facilities.length === 1 ? shop.facilities[0] : '', paymentMethod: 'CASH', note: '' }));
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  const subtotal = items.reduce((s, it) => s + effectivePrice(it.product) * it.quantity, 0);
  const saved = items.reduce((s, it) => s + (it.product.price - effectivePrice(it.product)) * it.quantity, 0);
  const freeShip = shop.freeShipFrom > 0 && subtotal >= shop.freeShipFrom;
  const shipping = form.delivery === 'SHIP' && !freeShip ? shop.shippingFee : 0;
  const total = subtotal + shipping;
  const count = items.reduce((s, it) => s + it.quantity, 0);
  const ready = canBuy(user);
  const deliveryDone = form.delivery === 'SHIP' || !shop.facilities.length || !!form.facilityName;

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const pick = (k, v) => () => { setForm((f) => ({ ...f, [k]: v })); setErrors({}); };

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) { setError('Bạn lưu thông tin người nhận (bước 2) trước khi đặt hàng'); document.getElementById('sh-fullName')?.focus(); return; }
    if (!deliveryDone) { setErrors({ facilityName: 'Vui lòng chọn sân nhận hàng' }); document.getElementById('sh-facilityName')?.focus(); return; }
    setSending(true);
    setError('');
    try {
      const order = await accountApi.placeOrder({
        delivery: form.delivery,
        facilityName: form.delivery === 'PICKUP' ? form.facilityName : '',
        paymentMethod: form.paymentMethod,
        note: form.note.trim(),
        items: items.map((it) => ({ productId: it.product.id, size: it.size, quantity: it.quantity })),
      });
      cart.clear();
      setDone(order);
      onOrdered();
    } catch (err) {
      setError(getErrorMessage(err, 'Đặt hàng chưa thành công, bạn thử lại giúp trung tâm'));
      if ([400, 409].includes(err.response?.status)) onOrdered(); // tải lại tồn kho
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <Panel label="Đặt hàng thành công" onClose={onClose} className="sh-cart is-done">
        <div className="sh-done">
          <CircleCheck aria-hidden="true" className="sh-done-icon" />
          <h2>Đặt hàng thành công!</h2>
          <p>Cảm ơn {done.customerName}. Trung tâm sẽ gọi xác nhận đơn trong thời gian sớm nhất.</p>
          <div className="sh-code"><span>Mã đơn hàng</span><strong>{done.code}</strong><CopyCode text={done.code} /></div>
          <ul className="sc-done-facts">
            <li><span>Tổng tiền</span><b>{money(done.total)}</b></li>
            <li><span>Nhận hàng</span><b>{done.delivery === 'PICKUP' ? `Tại sân ${done.facilityName || ''}` : done.address}</b></li>
            <li><span>Thanh toán</span><b>{done.paymentMethod === 'TRANSFER' ? 'Chuyển khoản' : 'Tiền mặt khi nhận hàng'}</b></li>
          </ul>
          {done.paymentMethod === 'TRANSFER' && done.bank && <TransferBox bank={done.bank} total={done.total} code={done.code} />}
          <div className="sh-done-actions">
            <Link to={`${ACCOUNT_PATH}#don-hang`} className="fy-btn fy-btn-glass"><span><PackageSearch aria-hidden="true" />Đơn hàng của tôi</span></Link>
            <button type="button" className="fy-btn" onClick={onBrowse}><span>Tiếp tục mua sắm</span></button>
          </div>
        </div>
      </Panel>
    );
  }

  const steps = [['Giỏ hàng', items.length > 0], ['Người nhận', ready], ['Nhận hàng & thanh toán', ready && deliveryDone]];

  return (
    <Panel label="Giỏ hàng" onClose={onClose} className="sh-cart">
      <form className="sc" onSubmit={submit} noValidate>
        <header className="sc-head">
          <div className="sc-title">
            <ShoppingCart aria-hidden="true" />
            <div><h2>Giỏ hàng</h2><p>{count > 0 ? `${count} sản phẩm · ${money(subtotal)}` : 'Chưa có sản phẩm'}</p></div>
          </div>
          {items.length > 0 && (
            <ol className="sc-steps" aria-label="Các bước đặt hàng">
              {steps.map(([label, ok], i) => <li key={label} className={ok ? 'is-done' : undefined}><span>{ok ? <Check aria-hidden="true" /> : i + 1}</span>{label}</li>)}
            </ol>
          )}
        </header>

        {items.length === 0 ? (
          <div className="sc-empty">
            <span><ShoppingCart aria-hidden="true" /></span>
            <h3>Giỏ hàng đang trống</h3>
            <p>Chọn áo đấu, đồng phục, giày hay bóng cho con rồi quay lại đây để đặt hàng nhé.</p>
            <button type="button" className="fy-btn" onClick={onBrowse}><span>Xem sản phẩm</span></button>
          </div>
        ) : (
          <div className="sc-body">
            <div className="sc-main">
              <Step n={1} done title={`Sản phẩm (${count})`} aside={<button type="button" className="sc-link" onClick={onBrowse}>+ Thêm sản phẩm</button>}>
                {shop.allowShipping && shop.freeShipFrom > 0 && (
                  <div className={`sc-ship ${freeShip ? 'is-free' : ''}`}>
                    <p><Truck aria-hidden="true" />{freeShip ? 'Đơn của bạn được miễn phí giao tận nơi' : <>Mua thêm <b>{money(shop.freeShipFrom - subtotal)}</b> để được miễn phí giao tận nơi</>}</p>
                    <span><i style={{ width: `${Math.min(100, (subtotal / shop.freeShipFrom) * 100)}%` }} /></span>
                  </div>
                )}
                <ul className="sc-items">
                  {items.map((it) => {
                    const v = it.product.variants.find((x) => x.size === it.size);
                    const unit = effectivePrice(it.product);
                    return (
                      <li key={it.product.id + it.size}>
                        <span className="sc-thumb"><Photo id={it.product.imageIds[0]} /></span>
                        <div className="sc-item-info">
                          <small>{PRODUCT_CATEGORY[it.product.category]}</small>
                          <strong>{it.product.name}</strong>
                          <div className="sc-tags">
                            {it.size && <span>Size {it.size}</span>}
                            {v && v.stock <= LOW_STOCK && <span className="is-warn">Chỉ còn {v.stock}</span>}
                          </div>
                          <p className="sc-unit">{money(unit)}{unit < it.product.price && <s>{money(it.product.price)}</s>}</p>
                        </div>
                        <div className="sc-item-side">
                          <b>{money(unit * it.quantity)}</b>
                          {unit < it.product.price && <small>Tiết kiệm {money((it.product.price - unit) * it.quantity)}</small>}
                          <div className="sh-line-tools">
                            <Stepper value={it.quantity} max={v?.stock ?? it.quantity} onChange={(n) => cart.setQty(it.product.id, it.size, Math.min(n, v?.stock ?? n))} label={`Số lượng ${it.product.name}`} />
                            <button type="button" className="sh-remove" onClick={() => cart.setQty(it.product.id, it.size, 0)} aria-label={`Bỏ ${it.product.name} khỏi giỏ`} title="Bỏ khỏi giỏ"><Trash2 /></button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Step>

              <Step n={2} done={ready} title="Người nhận" aside={ready && <Link to={ACCOUNT_PATH} className="sc-link">Quản lý trong Tài khoản</Link>}>
                <BuyerInfo user={user} onSaved={onUser} />
              </Step>

              <Step n={3} done={ready && deliveryDone} title="Cách nhận hàng">
                <fieldset className="sh-choice sc-choice" disabled={!ready}>
                  <legend className="sh-sr">Cách nhận hàng</legend>
                  <button type="button" aria-pressed={form.delivery === 'PICKUP'} onClick={pick('delivery', 'PICKUP')}>
                    <Store aria-hidden="true" /><span><b>Nhận tại sân tập</b>Lấy hàng ngay buổi tập · Miễn phí</span><i className="sc-radio" />
                  </button>
                  {shop.allowShipping && (
                    <button type="button" aria-pressed={form.delivery === 'SHIP'} onClick={pick('delivery', 'SHIP')}>
                      <Truck aria-hidden="true" /><span><b>Giao tận nơi</b>{freeShip || !shop.shippingFee ? 'Miễn phí giao hàng' : `Phí giao ${money(shop.shippingFee)}`}</span><i className="sc-radio" />
                    </button>
                  )}
                </fieldset>
                {form.delivery === 'PICKUP' && shop.facilities.length > 0 && (
                  <Field id="facilityName" label="Chọn sân nhận hàng" error={errors.facilityName}>
                    <select id="sh-facilityName" value={form.facilityName} onChange={set('facilityName')} disabled={!ready}>
                      <option value="">Chọn sân con đang tập</option>
                      {shop.facilities.map((f) => <option key={f} value={f}>{f}</option>)}
                    </select>
                  </Field>
                )}
                {form.delivery === 'SHIP' && ready && <p className="sc-note"><MapPin aria-hidden="true" />Giao tới: <b>{user.address}</b></p>}
              </Step>

              <Step n={4} done={ready && deliveryDone} title="Thanh toán">
                <fieldset className="sh-choice sc-choice" disabled={!ready}>
                  <legend className="sh-sr">Cách thanh toán</legend>
                  <button type="button" aria-pressed={form.paymentMethod === 'CASH'} onClick={pick('paymentMethod', 'CASH')}>
                    <Wallet aria-hidden="true" /><span><b>Tiền mặt</b>Trả khi nhận hàng</span><i className="sc-radio" />
                  </button>
                  {shop.transfer && (
                    <button type="button" aria-pressed={form.paymentMethod === 'TRANSFER'} onClick={pick('paymentMethod', 'TRANSFER')}>
                      <QrCode aria-hidden="true" /><span><b>Chuyển khoản</b>Quét mã QR ngay sau khi đặt</span><i className="sc-radio" />
                    </button>
                  )}
                </fieldset>
                {form.paymentMethod === 'TRANSFER' && shop.bank && (
                  <p className="sc-note"><QrCode aria-hidden="true" />Đặt xong, bạn nhận mã QR của {shop.bank.bankName || shop.bank.bankCode} điền sẵn số tiền và nội dung là mã đơn.</p>
                )}
                <Field id="note" label="Lời nhắn cho trung tâm (không bắt buộc)">
                  <textarea id="sh-note" rows={2} value={form.note} onChange={set('note')} maxLength={500} placeholder="VD: tên con, lớp U10, nhận vào buổi tập Chủ nhật" disabled={!ready} />
                </Field>
              </Step>
            </div>

            <aside className="sc-summary" aria-label="Tóm tắt đơn hàng">
              <h3>Tóm tắt đơn hàng</h3>
              <ul className="sc-mini">
                {items.map((it) => (
                  <li key={it.product.id + it.size}>
                    <span className="sc-mini-thumb"><Photo id={it.product.imageIds[0]} /><b>{it.quantity}</b></span>
                    <span className="sc-mini-name">{it.product.name}{it.size && <small>Size {it.size}</small>}</span>
                    <span>{money(effectivePrice(it.product) * it.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="sc-sum">
                <div><dt>Tạm tính ({count} sản phẩm)</dt><dd>{money(subtotal + saved)}</dd></div>
                {saved > 0 && <div className="is-save"><dt>Giảm giá</dt><dd>−{money(saved)}</dd></div>}
                <div><dt>Phí giao hàng</dt><dd>{form.delivery === 'SHIP' ? (shipping ? money(shipping) : 'Miễn phí') : 'Nhận tại sân'}</dd></div>
                <div className="is-total"><dt>Tổng thanh toán</dt><dd>{money(total)}</dd></div>
              </dl>
              {saved > 0 && <p className="sc-saved">Bạn tiết kiệm được {money(saved)} cho đơn này</p>}
              {error && <p className="sh-warn" role="alert">{error}</p>}
              <button type="submit" className="sc-submit" disabled={sending}>
                {sending ? 'Đang gửi đơn...' : ready ? <>Đặt hàng<ArrowRight aria-hidden="true" /></> : 'Hoàn tất bước 2 để đặt hàng'}
              </button>
              <ul className="sc-assure">
                <li><Phone aria-hidden="true" />Trung tâm gọi xác nhận trước khi giao hàng</li>
                <li><Wallet aria-hidden="true" />{shop.transfer ? 'Trả tiền mặt hoặc chuyển khoản qua mã QR' : 'Trả tiền mặt khi nhận hàng'}</li>
                {shop.note && <li><Store aria-hidden="true" />{shop.note}</li>}
              </ul>
              <p className="sc-help">Cần hỗ trợ chọn size? <a href={telHref(hotline)}>Gọi {hotline}</a></p>
            </aside>
          </div>
        )}
        {items.length > 0 && (
          <div className="sc-mobilebar">
            <span>Tổng thanh toán<b>{money(total)}</b>{saved > 0 && <small>Tiết kiệm {money(saved)}</small>}</span>
            <button type="submit" className="sc-submit" disabled={sending}>{sending ? 'Đang gửi...' : ready ? <>Đặt hàng<ArrowRight aria-hidden="true" /></> : 'Hoàn tất bước 2'}</button>
          </div>
        )}
      </form>
    </Panel>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className={`sh-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={`sh-${id}`}>{label}</label>
      {children}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

/** Sản phẩm bán chạy nhất (tối đa 3, phải bán được ít nhất 1) */
export const hotIdsOf = (products) => [...products].filter((p) => p.soldCount > 0).sort((a, b) => b.soldCount - a.soldCount).slice(0, 3).map((p) => p.id);

/**
 * Bộ điều khiển cửa hàng dùng chung cho trang chủ và trang Cửa hàng:
 * giỏ hàng khớp với hàng còn bán, khung chi tiết / giỏ / mời đăng nhập, thêm nhanh, nút giỏ nổi, thông báo.
 * onBrowse: khi khách bấm "Tiếp tục mua sắm".
 */
export function useShopController({ shop, cart, hotline, onReload, onBrowse }) {
  const { user, checking, updateUser } = useAuth();
  const [panel, setPanel] = useState(null);
  const products = shop?.products || [];

  // Ghép giỏ hàng với sản phẩm còn bán; dòng của sản phẩm đã ngừng bán thì bỏ đi
  const items = useMemo(() => cart.lines
    .map((l) => ({ ...l, product: products.find((p) => p.id === l.productId) }))
    .filter((l) => l.product && l.product.variants.some((v) => v.size === l.size)), [cart.lines, products]);
  useEffect(() => {
    if (shop && items.length !== cart.lines.length) cart.setLines(items.map(({ productId, size, quantity }) => ({ productId, size, quantity })));
  }, [shop, items, cart]);
  const inCart = (productId, size) => cart.lines.find((l) => l.productId === productId && l.size === size)?.quantity || 0;
  const count = items.reduce((s, it) => s + it.quantity, 0);

  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // Vừa đăng nhập xong quay lại: cho món đã chọn trước đó vào giỏ rồi mở giỏ
  useEffect(() => {
    if (checking || !user || !products.length) return;
    const intent = takeIntent();
    if (!intent) return;
    const p = products.find((x) => x.id === intent.productId);
    const v = p?.variants.find((x) => x.size === intent.size);
    if (!p || !v || v.stock <= 0) { setToast('Món bạn chọn trước khi đăng nhập vừa hết hàng'); return; }
    cart.add(p.id, v.size, Math.min(intent.qty || 1, v.stock));
    setPanel({ type: 'cart' });
  }, [checking, user, shop]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Thêm vào giỏ; chưa đăng nhập thì giữ món lại và mời đăng nhập */
  const add = (product, size, qty, checkout) => {
    if (!user) {
      saveIntent({ productId: product.id, size, qty, checkout });
      setPanel({ type: 'login', id: product.id });
      return;
    }
    cart.add(product.id, size, qty);
    if (checkout) setPanel({ type: 'cart' });
    else { setPanel(null); setToast(`Đã thêm ${product.name} vào giỏ`); }
  };

  /** Nút "Thêm vào giỏ" trên thẻ: sản phẩm có size thì mở khung chọn size */
  const quickAdd = (product) => {
    if (hasSizes(product) || product.variants.length > 1) { setPanel({ type: 'product', id: product.id }); return; }
    const v = product.variants[0];
    if (!v || v.stock - inCart(product.id, v.size) <= 0) { setToast(v?.stock ? 'Bạn đã cho hết số hàng còn lại vào giỏ' : 'Sản phẩm đã hết hàng'); return; }
    add(product, v.size, 1, false);
  };

  const close = () => setPanel(null);
  const detail = panel?.type === 'product' && products.find((p) => p.id === panel.id);
  const open = shop?.enabled && products.length > 0;

  const ui = (
    <>
      {open && count > 0 && !panel && (
        <button type="button" className="sh-float" onClick={() => setPanel({ type: 'cart' })} aria-label={`Mở giỏ hàng, ${count} sản phẩm`}>
          <ShoppingCart aria-hidden="true" /><span>Giỏ hàng</span><b>{count}</b>
        </button>
      )}
      {detail && <ProductDetail key={detail.id} product={detail} inCart={inCart} onClose={close} onAdd={(id, size, qty, checkout) => add(detail, size, qty, checkout)} />}
      {panel?.type === 'cart' && shop && (user
        ? <CartPanel shop={shop} items={items} cart={cart} hotline={hotline} user={user} onUser={updateUser} onClose={close} onOrdered={onReload} onBrowse={() => { setPanel(null); onBrowse?.(); }} />
        : <LoginPanel onClose={close} />)}
      {panel?.type === 'login' && <LoginPanel product={products.find((p) => p.id === panel.id)} onClose={close} />}
      {toast && <p className="sh-toast" role="status"><Check aria-hidden="true" />{toast}<button type="button" onClick={() => { setToast(''); setPanel({ type: 'cart' }); }}>Xem giỏ</button></p>}
    </>
  );

  return { user, panel, setPanel, items, count, inCart, quickAdd, openProduct: (p) => setPanel({ type: 'product', id: p.id }), openCart: () => setPanel({ type: 'cart' }), ui };
}

/**
 * Mục Cửa hàng trên trang chủ: vài sản phẩm nổi bật + nút sang trang Cửa hàng đầy đủ.
 * ctrl: useShopController(...) do trang chủ giữ (để nút giỏ trên đầu trang dùng chung).
 */
export default function Shop({ shop, texts, ctrl }) {
  const canEdit = !!useContext(EditContext);
  const products = shop?.products || [];
  const hotIds = useMemo(() => hotIdsOf(products), [products]);
  const picks = useMemo(() => [...products].sort((a, b) => (b.featured - a.featured) || (b.soldCount - a.soldCount)).slice(0, 4), [products]);
  const visible = shop?.enabled && products.length > 0;
  if (!visible && !canEdit) return null;

  return (
    <section id="cua-hang" className="sh">
      <div className="fy-head">
        <div>
          <h2>{texts.shopTitle}</h2>
          <p className="sh-lead">{texts.shopText}</p>
        </div>
        <div className="fy-tools">
          {visible && <Link to={SHOP_PATH} className="fy-btn"><span>Xem tất cả {products.length} sản phẩm<ArrowRight aria-hidden="true" /></span></Link>}
          <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa phần cửa hàng', keys: ['shopTitle', 'shopText'] }} />
          {canEdit && <Link to="/shop/products" className="he-btn"><Settings aria-hidden="true" />Quản lý sản phẩm</Link>}
          {canEdit && <Link to="/shop/orders" className="he-btn"><ClipboardList aria-hidden="true" />Đơn hàng</Link>}
        </div>
      </div>

      {!visible ? (
        <p className="sh-admin-note">
          {!shop ? 'Đang tải cửa hàng...' : !shop.enabled
            ? 'Cửa hàng đang tắt nên khách không thấy mục này. Vào Quản lý sản phẩm, bật "Mở bán" và thêm sản phẩm.'
            : 'Chưa có sản phẩm nào đang bán nên khách không thấy mục này. Bấm Quản lý sản phẩm để thêm.'}
        </p>
      ) : (
        <ul className="sh-grid">
          {picks.map((p) => <ProductCard key={p.id} product={p} hotIds={hotIds} onOpen={() => ctrl.openProduct(p)} onQuickAdd={() => ctrl.quickAdd(p)} />)}
        </ul>
      )}
    </section>
  );
}

/** Nút giỏ hàng trên thanh đầu trang */
export function CartButton({ count, onClick }) {
  return (
    <button type="button" className="sh-head-cart" onClick={onClick} aria-label={count ? `Giỏ hàng, ${count} sản phẩm` : 'Giỏ hàng'}>
      <ShoppingCart aria-hidden="true" />{count > 0 && <b>{count}</b>}
    </button>
  );
}
