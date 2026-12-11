import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, ClipboardList, Filter, LayoutGrid, List, PackageSearch, Phone, RotateCcw, Search, Settings, ShieldCheck, Store, Truck, Wallet, X } from 'lucide-react';
import homeApi, { DEFAULT_HOTLINE, telHref } from '../../api/homeApi';
import shopApi, { ACCOUNT_PATH, AGE_GROUPS, effectivePrice, money, PRODUCT_CATEGORY, SHOP_PATH, totalStock, useCart, useWishlist } from '../../api/shopApi';
import { useAuth } from '../../context/AuthContext.jsx';
import { accountLinkFor, ROLES } from '../../utils/roles';
import { withDefaults } from '../home/homeDefaults';
import SiteHeader from '../../components/home/SiteHeader.jsx';
import { hotIdsOf, ProductCard, useShopController } from '../../components/home/Shop.jsx';
import { Wordmark } from '../../components/common/Brand.jsx';
import heroPhoto from '../../assets/anh/champions-cup.jpg';
import '../home/HomePage.css';
import './shopPage.css';

/** Biểu tượng nhỏ cho từng loại sản phẩm (vẽ tay, màu theo chữ) */
const ICON_PATHS = {
  ALL: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  JERSEY: 'M8 3 5 4.5 2.5 9 5.5 10.5 6.5 9V21h11V9l1 1.5L21.5 9 19 4.5 16 3c-.6 1.5-2.2 2.5-4 2.5S8.6 4.5 8 3z',
  UNIFORM: 'M7 2.5 4.5 3.5 3 7l2 1 .8-1.3V13h6.4V6.7L13 8l2-1-1.5-3.5L11 2.5c-.4.8-1.1 1.3-2 1.3s-1.6-.5-2-1.3zM13.5 13h7l.5 8.5h-3l-1-5-1 5h-3z',
  SHOES: 'M2.5 15.5c0-2.3 1.8-3.4 4-3.6l3-1.4c1.2-.6 2.3-.3 3.1.6l1.8 1.8c2.6.3 5.6 1 7 2.6.5.6.3 1.8-.6 1.8H3.2c-.4 0-.7-.4-.7-.8zM4 18h17v1.5H4z',
  BALL: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm0 4.3 3.3 2.4-1.3 3.9h-4l-1.3-3.9zM5.4 9.6l2.4.6 1.3 3.9-1.6 2.3-2.8-.6a7 7 0 0 1 .7-6.2zm13.2 0a7 7 0 0 1 .7 6.2l-2.8.6-1.6-2.3 1.3-3.9z',
  ACCESSORY: 'M9 2.5h6v9.2c0 .8.4 1.6 1.1 2l3 1.8c1.2.7 1.5 2.3.6 3.4-.6.7-1.5 1-2.4.8L9.8 18A2.5 2.5 0 0 1 9 16.2z',
  OTHER: 'M6 7h12l1 14H5zM9 7V5.5a3 3 0 0 1 6 0V7',
};
const CatIcon = ({ k }) => <svg viewBox="0 0 24 24" aria-hidden="true" className="sp-cat-ic"><path d={ICON_PATHS[k] || ICON_PATHS.OTHER} fill={k === 'BALL' ? 'currentColor' : 'none'} fillRule="evenodd" stroke="currentColor" strokeWidth={k === 'BALL' ? 0 : 1.7} strokeLinejoin="round" /></svg>;

const SORTS = [
  ['', 'Mặc định'],
  ['price-asc', 'Giá thấp đến cao'],
  ['price-desc', 'Giá cao đến thấp'],
  ['best', 'Bán chạy nhất'],
  ['new', 'Mới nhất'],
  ['sale', 'Giảm giá nhiều'],
];
const discount = (p) => (p.price ? 1 - effectivePrice(p) / p.price : 0);
const SORTERS = {
  'price-asc': (a, b) => effectivePrice(a) - effectivePrice(b),
  'price-desc': (a, b) => effectivePrice(b) - effectivePrice(a),
  best: (a, b) => b.soldCount - a.soldCount,
  new: (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
  sale: (a, b) => discount(b) - discount(a),
};
const priceTop = (products) => Math.max(100000, Math.ceil(Math.max(0, ...products.map(effectivePrice)) / 50000) * 50000);

/** Trang Cửa hàng: banner, bộ lọc, sắp xếp, lưới / danh sách sản phẩm. Ai cũng xem được; mua thì phải đăng nhập. */
export default function ShopPage() {
  const { user, checking } = useAuth();
  const [home, setHome] = useState(null);
  const [shop, setShop] = useState(null);
  const [failed, setFailed] = useState(false);
  const loadShop = () => { setFailed(false); shopApi.get().then(setShop).catch(() => setFailed(true)); };
  useEffect(() => {
    homeApi.get().then(setHome).catch(() => {});
    loadShop();
  }, []);
  useEffect(() => { document.title = 'Cửa hàng | FYFA'; }, []);

  const texts = useMemo(() => withDefaults(home?.content).texts, [home]);
  const hotline = home?.hotline || DEFAULT_HOTLINE;
  const cart = useCart();
  const wish = useWishlist();
  const scrollToList = () => document.getElementById('san-pham')?.scrollIntoView({ behavior: 'smooth' });
  const ctrl = useShopController({ shop, cart, hotline, onReload: loadShop, onBrowse: scrollToList });

  const products = useMemo(() => shop?.products || [], [shop]);
  const hotIds = useMemo(() => hotIdsOf(products), [products]);
  const top = useMemo(() => priceTop(products), [products]);

  // Bộ lọc
  const [category, setCategory] = useState('');
  const [ages, setAges] = useState([]);
  const [maxPrice, setMaxPrice] = useState(null);
  const [keyword, setKeyword] = useState('');
  const [onlyStock, setOnlyStock] = useState(false);
  const [onlyLiked, setOnlyLiked] = useState(false);
  const [sort, setSort] = useState('');
  const [view, setView] = useState('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const priceCap = maxPrice ?? top;

  const counts = useMemo(() => {
    const m = {};
    products.forEach((p) => { m[p.category] = (m[p.category] || 0) + 1; });
    return m;
  }, [products]);
  const categories = Object.keys(PRODUCT_CATEGORY).filter((c) => counts[c]);

  const shown = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const list = products.filter((p) => (!category || p.category === category)
      && (!ages.length || !p.ageGroups?.length || p.ageGroups.some((a) => ages.includes(a)))
      && effectivePrice(p) <= priceCap
      && (!kw || p.name.toLowerCase().includes(kw) || (p.description || '').toLowerCase().includes(kw))
      && (!onlyStock || totalStock(p) > 0)
      && (!onlyLiked || wish.has(p.id)));
    return sort ? [...list].sort(SORTERS[sort]) : list;
  }, [products, category, ages, priceCap, keyword, onlyStock, onlyLiked, sort, wish]);

  const activeCount = (category ? 1 : 0) + ages.length + (maxPrice !== null && maxPrice < top ? 1 : 0) + (keyword.trim() ? 1 : 0) + (onlyStock ? 1 : 0) + (onlyLiked ? 1 : 0);
  const reset = () => { setCategory(''); setAges([]); setMaxPrice(null); setKeyword(''); setOnlyStock(false); setOnlyLiked(false); };
  const toggleAge = (a) => setAges((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]));

  const links = [
    ['/', 'Trang chủ'],
    ['/#ve-fyfa', texts.navAbout],
    ['/#lich-tap', texts.navSchedule],
    ['/#lop-hoc', texts.navClasses],
    ['/#hoc-phi', texts.navFees],
    [SHOP_PATH, texts.navShop],
    ['/#hoat-dong', texts.navStories],
    ['/#lien-he', texts.navContact],
  ];
  const account = accountLinkFor(checking ? null : user);
  const isAdmin = !checking && user?.role === ROLES.ADMIN;
  const open = shop?.enabled && products.length > 0;

  const perks = [
    [ShieldCheck, 'Hàng của trung tâm', 'Đúng mẫu áo đấu, đồng phục FYFA'],
    shop?.allowShipping
      ? [Truck, 'Giao tận nơi hoặc nhận tại sân', shop.freeShipFrom > 0 ? `Miễn phí giao từ ${money(shop.freeShipFrom)}` : 'Hoặc lấy ngay buổi tập']
      : [Store, 'Nhận tại sân tập', 'Lấy hàng ngay buổi tập cuối tuần'],
    [Wallet, 'Thanh toán linh hoạt', shop?.transfer ? 'Tiền mặt hoặc quét mã QR' : 'Trả tiền mặt khi nhận hàng'],
    [Phone, 'Tư vấn chọn size', `Gọi ${hotline}`],
  ];

  const filterPanel = (
    <>
      <div className="sp-filter-head">
        <h2><Filter aria-hidden="true" />Bộ lọc sản phẩm</h2>
        {activeCount > 0 && <button type="button" className="sp-reset" onClick={reset}><RotateCcw aria-hidden="true" />Xóa lọc</button>}
      </div>

      <label className="sp-search">
        <Search aria-hidden="true" />
        <input type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="Tìm áo, giày, bóng..." aria-label="Tìm sản phẩm" />
      </label>

      <fieldset>
        <legend>Danh mục</legend>
        <ul className="sp-cats-list">
          <li><button type="button" aria-pressed={!category} onClick={() => setCategory('')}><span className="sp-check">{!category && <Check />}</span><CatIcon k="ALL" />Tất cả<small>{products.length}</small></button></li>
          {categories.map((c) => (
            <li key={c}><button type="button" aria-pressed={category === c} onClick={() => setCategory(category === c ? '' : c)}><span className="sp-check">{category === c && <Check />}</span><CatIcon k={c} />{PRODUCT_CATEGORY[c]}<small>{counts[c]}</small></button></li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend>Độ tuổi</legend>
        <div className="sp-ages">
          {AGE_GROUPS.map(([k, label]) => <button type="button" key={k} aria-pressed={ages.includes(k)} onClick={() => toggleAge(k)}>{label}</button>)}
        </div>
      </fieldset>

      <fieldset>
        <legend>Khoảng giá</legend>
        <input
          type="range"
          className="sp-range"
          min={0}
          max={top}
          step={10000}
          value={priceCap}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          style={{ '--fill': `${(priceCap / top) * 100}%` }}
          aria-label="Giá tối đa"
        />
        <p className="sp-range-text"><span>0đ</span><b>{money(priceCap)}</b></p>
      </fieldset>

      <fieldset>
        <legend>Khác</legend>
        <label className="sp-toggle"><input type="checkbox" checked={onlyStock} onChange={(e) => setOnlyStock(e.target.checked)} />Chỉ hàng còn trong kho</label>
        <label className="sp-toggle"><input type="checkbox" checked={onlyLiked} onChange={(e) => setOnlyLiked(e.target.checked)} />Sản phẩm yêu thích ({wish.ids.length})</label>
      </fieldset>
    </>
  );

  return (
    <div className="fy sp" id="top">
      {isAdmin && (
        <div className="sp-admin">
          <span>Bạn đang xem trang Cửa hàng như khách.</span>
          <Link to="/shop/products"><Settings aria-hidden="true" />Quản lý sản phẩm</Link>
          <Link to="/shop/orders"><ClipboardList aria-hidden="true" />Đơn hàng</Link>
        </div>
      )}
      <SiteHeader links={links} active={SHOP_PATH} logoHref="/" buttonHref="/#lien-he" account={account} hotline={hotline} button={texts.heroButton} cart={{ count: ctrl.count, open: ctrl.openCart }} />

      <section className="sp-hero">
        <img src={heroPhoto} alt="" className="sp-hero-photo" />
        <div className="sp-hero-text">
          <p className="sp-kicker">Cửa hàng FYFA</p>
          <h1><span>Đồng hành cùng con</span><span>trên <em>sân cỏ</em></span></h1>
          <p>Áo đấu, đồng phục, giày và bóng của trung tâm – đúng mẫu, vừa size cho mọi cầu thủ nhí.</p>
          <div className="sp-hero-actions">
            <button type="button" className="fy-btn" onClick={scrollToList}><span>Mua sắm ngay<ArrowRight aria-hidden="true" /></span></button>
            {user
              ? <Link to={`${ACCOUNT_PATH}#don-hang`} className="sp-hero-link"><PackageSearch aria-hidden="true" />Đơn hàng của tôi</Link>
              : <Link to="/login" state={{ from: SHOP_PATH }} className="sp-hero-link">Đăng nhập để mua hàng</Link>}
          </div>
        </div>
        <p className="sp-hero-script" aria-hidden="true"><span>Dream Big</span><span>Play Hard</span></p>
        <span className="sp-slash sp-slash-a" aria-hidden="true" />
        <span className="sp-slash sp-slash-b" aria-hidden="true" />
      </section>

      <div className="sp-body" id="san-pham">
        <aside className={`sp-filter ${filtersOpen ? 'is-open' : ''}`} aria-label="Bộ lọc sản phẩm">
          <button type="button" className="sp-filter-close" onClick={() => setFiltersOpen(false)} aria-label="Đóng bộ lọc"><X /></button>
          {filterPanel}
          <button type="button" className="fy-btn sp-filter-apply" onClick={() => setFiltersOpen(false)}><span>Xem {shown.length} sản phẩm</span></button>
        </aside>

        <div className="sp-main">
          <div className="sp-bar">
            <div className="sp-chips" role="group" aria-label="Loại sản phẩm">
              <button type="button" aria-pressed={!category} onClick={() => setCategory('')}><CatIcon k="ALL" />Tất cả</button>
              {categories.map((c) => <button type="button" key={c} aria-pressed={category === c} onClick={() => setCategory(c)}><CatIcon k={c} />{PRODUCT_CATEGORY[c]}</button>)}
            </div>
            <div className="sp-tools">
              <button type="button" className="sp-filter-btn" onClick={() => setFiltersOpen(true)}><Filter aria-hidden="true" />Bộ lọc{activeCount > 0 && <b>{activeCount}</b>}</button>
              <label className="sp-sort">
                <span>Sắp xếp theo:</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                  {SORTS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select>
                <ChevronDown aria-hidden="true" />
              </label>
              <div className="sp-view" role="group" aria-label="Kiểu hiển thị">
                <button type="button" aria-pressed={view === 'grid'} onClick={() => setView('grid')} aria-label="Dạng lưới"><LayoutGrid /></button>
                <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')} aria-label="Dạng danh sách"><List /></button>
              </div>
            </div>
          </div>

          {open && (
            <p className="sp-count" aria-live="polite">
              Có <b>{shown.length}</b> sản phẩm{shown.length !== products.length && ` / ${products.length}`}
              {activeCount > 0 && <button type="button" onClick={reset}>Xóa bộ lọc</button>}
            </p>
          )}

          {!shop && !failed ? (
            <ul className="sp-grid">{Array.from({ length: 8 }).map((_, i) => <li key={i} className="sp-skeleton" />)}</ul>
          ) : failed ? (
            <div className="sp-empty"><p>Chưa tải được cửa hàng.</p><button type="button" className="fy-btn" onClick={loadShop}><span>Tải lại</span></button></div>
          ) : !open ? (
            <div className="sp-empty">
              <p>Cửa hàng đang chuẩn bị hàng, bạn quay lại sau nhé.</p>
              {isAdmin && <Link to="/shop/products" className="fy-btn"><span>Thêm sản phẩm và mở bán</span></Link>}
              <a className="fy-link" href={telHref(hotline)}><Phone aria-hidden="true" />Gọi {hotline} để đặt trước</a>
            </div>
          ) : shown.length === 0 ? (
            <div className="sp-empty">
              <p>Không có sản phẩm khớp bộ lọc.</p>
              <button type="button" className="fy-btn" onClick={reset}><span>Xóa bộ lọc</span></button>
            </div>
          ) : (
            <ul className={view === 'list' ? 'sp-list' : 'sp-grid'}>
              {shown.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  view={view}
                  hotIds={hotIds}
                  liked={wish.has(p.id)}
                  onLike={() => wish.toggle(p.id)}
                  onOpen={() => ctrl.openProduct(p)}
                  onQuickAdd={() => ctrl.quickAdd(p)}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      <section className="sp-perks" aria-label="Cam kết của cửa hàng">
        <ul>
          {perks.map(([Icon, title, text]) => <li key={title}><Icon aria-hidden="true" /><span><b>{title}</b>{text}</span></li>)}
        </ul>
        <span className="sp-slash sp-slash-c" aria-hidden="true" />
      </section>

      <footer className="sp-footer">
        <Link to="/" aria-label="Về trang chủ FYFA"><Wordmark role="img" aria-label="FYFA" /></Link>
        <p>© {new Date().getFullYear()} FYFA - Fire Young Football Academy</p>
        <nav aria-label="Cuối trang">
          <Link to="/">Trang chủ</Link>
          <Link to="/#hoc-phi">Học phí</Link>
          <Link to="/#lien-he">Liên hệ</Link>
          <a href={telHref(hotline)}>{hotline}</a>
        </nav>
      </footer>

      {ctrl.ui}
    </div>
  );
}
