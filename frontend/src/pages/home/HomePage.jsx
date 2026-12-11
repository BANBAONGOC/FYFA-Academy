import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Clock, FileText, Flame, Headphones, Images, Mail, MapPin, Phone, Trophy, UserRound } from 'lucide-react';
import homeApi, { DEFAULT_HOTLINE, homePhotoUrl, homeThumbUrl, homeVideoUrl, telHref } from '../../api/homeApi';
import { DAYS, DAY_INDEX, normalizeName } from '../../api/scheduleApi';
import { parseISODate, shortDate, WEEKDAY_LABEL } from '../../utils/dates';
import { useAuth } from '../../context/AuthContext.jsx';
import { parseVideo } from '../../utils/video';
import { U_MAX_AGES } from '../../utils/ageGroup';
import { accountLinkFor, ROLES } from '../../utils/roles';
import Brand from '../../components/common/Brand.jsx';
import footerBall from '../../assets/anh/bong-luoi.webp';
import CoachReview from '../../components/home/CoachReview.jsx';
import Covers from '../../components/home/Covers.jsx';
import { BootIcon, CalendarIcon, ConeIcon, TeamIcon } from '../../components/home/FactIcons.jsx';
import { EditBtn, EditContext } from '../../components/home/EditContext.jsx';
import Fees from '../../components/home/Fees.jsx';
import Shop, { useShopController } from '../../components/home/Shop.jsx';
import SiteHeader from '../../components/home/SiteHeader.jsx';
import shopApi, { SHOP_PATH, useCart } from '../../api/shopApi';
import { GalleryWall, Library } from '../../components/home/Gallery.jsx';
import Panel, { ImageViewer } from '../../components/home/Panel.jsx';
import PitchBoard, { Avatar, PitchDetail } from '../../components/home/PitchBoard.jsx';
import SmartPhoto from '../../components/home/SmartPhoto.jsx';
import { ABOUT_STEPS, COVER_FOCUS, DEFAULT_COVERS, DEFAULT_SLOGAN, GAMUDA_IMAGES, imageUrl, PITCH_PHOTO_MAX, PITCH_SAMPLES, toSlides, TRAINING, withDefaults } from './homeDefaults';
import './HomePage.css';
import './footer.css';

/** Chỉ tải phần sửa khi Admin dùng, khách không phải tải */
const HomeEditor = lazy(() => import('../../components/home/HomeEditor.jsx'));

/** FYFA dạy học viên tới 15 tuổi nên trang chủ chỉ giới thiệu tới nhóm U15 */
const OLDEST_GROUP = 15;

/** Thêm mã cơ sở và ảnh cho từng sân: ảnh Admin tải lên; chưa có thì dùng ảnh hoạt động chung */
function withImages(facilities, photos) {
  return facilities.map((raw, i) => {
    const f = {
      ...raw,
      code: `CS${i + 1}`,
      sessions: raw.sessions.map((s) => ({ ...s, coaches: s.coaches || [] })).sort((a, b) => DAY_INDEX[a.day] - DAY_INDEX[b.day] || a.start.localeCompare(b.start)),
    };
    const own = photos.filter((p) => p.facilityName === f.name && !p.videoUrl && !p.videoFile).map((p) => ({ src: homePhotoUrl(p.id), caption: p.caption || f.name }));
    if (own.length) return { ...f, images: own.slice(0, PITCH_PHOTO_MAX) };
    // Chưa có ảnh riêng: ảnh đầu khác nhau giữa các sân, sau đó là ảnh hoạt động chung cho đủ 10 ảnh
    const first = normalizeName(f.name).includes('gamuda') ? GAMUDA_IMAGES : [];
    const start = TRAINING[i % TRAINING.length];
    const samples = [start, ...PITCH_SAMPLES.filter((src) => src !== start)].map((src) => ({ src, caption: 'Ảnh hoạt động của FYFA', sample: true }));
    return { ...f, images: [...first, ...samples].slice(0, PITCH_PHOTO_MAX) };
  });
}

/** Thanh thông tin trắng ở chân ảnh bìa. Ngày tập và số sân lấy từ lịch thật; chưa tải được lịch thì dùng chữ gốc. */
const FACT_ICONS = [BootIcon, TeamIcon, ConeIcon];

function Facts({ facilities, texts }) {
  const days = DAYS.filter((d) => facilities.some((f) => f.sessions.some((x) => x.day === d.key)));
  const names = days.map((d) => (d.key === 'SUNDAY' && days.length < 3 ? d.label : d.short));
  const dayText = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}` : names[0];
  const items = [
    [texts.factAges, texts.factAgesNote],
    [dayText || texts.factDays, texts.factDaysNote],
    [facilities.length ? `${facilities.length} sân tập` : texts.factPitches, texts.factPitchesNote],
  ];
  return (
    <div className="fy-strip">
      <ul>
        {items.map(([title, note], i) => {
          const Icon = FACT_ICONS[i];
          return <li key={i}><span className="fy-strip-icon"><Icon /></span><span><strong>{title}</strong>{note}</span></li>;
        })}
        <li className="fy-strip-cta">
          <a href="#lien-he">
            <span className="fy-strip-icon"><CalendarIcon /></span>
            <span><strong>{texts.factTrial}</strong>{texts.factTrialNote}</span>
            <span className="fy-strip-go" aria-hidden="true"><ChevronRight /></span>
          </a>
        </li>
      </ul>
      <EditBtn compact className="he-corner" label="Sửa thanh thông tin" action={{ type: 'texts', title: 'Sửa thanh thông tin', note: 'Ngày tập và số sân tự lấy theo lịch tập. Để trống ô nào thì ô đó quay về nội dung gốc.', keys: ['factAges', 'factAgesNote', 'factDaysNote', 'factPitchesNote', 'factTrial', 'factTrialNote'] }} />
    </div>
  );
}

/** Thông báo các hoạt động sắp tới; chưa có thì chỉ Admin thấy để thêm */
function Upcoming({ events, texts }) {
  const [all, setAll] = useState(false);
  const shown = all ? events : events.slice(0, 3);
  return (
    <section id="thong-bao" className="fy-upcoming">
      <div>
        <h2>{texts.upcomingTitle}</h2>
        <div className="fy-tools">
          <EditBtn kind="add" label="Thêm hoạt động" action={{ type: 'events', startNew: true }} />
          <EditBtn label="Sửa tiêu đề" action={{ type: 'texts', title: 'Sửa tiêu đề phần thông báo', keys: ['upcomingTitle'] }} />
        </div>
        {events.length > 3 && <button type="button" className="fy-link" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? 'Thu gọn' : `Xem cả ${events.length} hoạt động`}</button>}
      </div>
      {events.length ? (
        <ol>
          {shown.map((ev) => {
            const start = parseISODate(ev.startDate);
            const end = ev.endDate && parseISODate(ev.endDate);
            return (
              <li key={ev.id}>
                <time dateTime={ev.startDate}><b>{shortDate(start)}</b>{WEEKDAY_LABEL[start.getDay()]}</time>
                <div>
                  <h3>{ev.title}</h3>
                  <ul>
                    {(end || ev.startTime) && <li><Clock aria-hidden="true" />{end && `Đến hết ${shortDate(end)}`}{end && ev.startTime && ', '}{ev.startTime}{ev.startTime && ev.endTime && ` – ${ev.endTime}`}</li>}
                    {ev.location && <li><MapPin aria-hidden="true" />{ev.location}</li>}
                  </ul>
                  {ev.description && <p>{ev.description}</p>}
                </div>
                <EditBtn compact label={`Sửa ${ev.title}`} action={{ type: 'events', id: ev.id }} />
              </li>
            );
          })}
        </ol>
      ) : <p>Chưa có hoạt động nào nên khách không thấy phần này. Bấm Thêm hoạt động để đăng giải đấu, ngày hội hoặc lịch khai giảng.</p>}
    </section>
  );
}

const vnDate = (d) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Ngày sinh của nhóm tính theo tuổi tròn hôm nay, khớp cách hệ thống xếp nhóm (utils/ageGroup.js) */
function birthRange(name) {
  const i = U_MAX_AGES.indexOf(Number(name.slice(1)));
  if (i < 0) return '';
  const now = new Date();
  const ago = (years, days = 0) => new Date(now.getFullYear() - years, now.getMonth(), now.getDate() + days);
  const from = vnDate(ago(U_MAX_AGES[i] + 1, 1));
  return i === 0 ? `Sinh từ ${from} trở lại đây` : `Sinh từ ${from} đến ${vnDate(ago(U_MAX_AGES[i - 1] + 1))}`;
}

function AgeGroups({ groups, text }) {
  const [picked, setPicked] = useState(groups[0].name);
  return (
    <div className="fy-ages">
      <p>{text}<EditBtn compact label="Sửa dòng này" action={{ type: 'texts', title: 'Sửa dòng về nhóm tuổi', keys: ['agesText'] }} /></p>
      <div role="group" aria-label="Nhóm tuổi">
        {groups.map((g) => <button type="button" key={g.name} aria-pressed={g.name === picked} onClick={() => setPicked(g.name)}>{g.name}</button>)}
      </div>
      <p aria-live="polite"><strong>{groups.find((g) => g.name === picked)?.ages}</strong>{birthRange(picked)}</p>
    </div>
  );
}

function ClassDetail({ item, hotline, onClose }) {
  return (
    <Panel label={item.name} onClose={onClose} className="fy-class">
      <img src={imageUrl(item.image)} alt="" />
      <div>
        {item.badge && <b className="fy-code">{item.badge}</b>}
        <h2>{item.name}</h2>
        <p>{item.text}</p>
        {item.detail && <p>{item.detail}</p>}
        <a className="fy-btn" href={telHref(hotline)}><span><Phone aria-hidden="true" />Gọi tư vấn {hotline}</span></a>
      </div>
    </Panel>
  );
}

/** Các bài hoạt động: mỗi bài một tấm ảnh cắt chéo, bấm tấm nào thì tấm đó mở rộng; bấm lần nữa để phóng to */
function Stories({ stories, texts, onZoom }) {
  const [picked, setPicked] = useState(0);
  const [photo, setPhoto] = useState(0);
  const now = Math.min(picked, stories.length - 1);
  const slides = useMemo(() => stories.map((s) => toSlides(s.images)), [stories]);
  const story = stories[now];
  const open = slides[now] || [];
  const at = Math.min(photo, Math.max(0, open.length - 1));
  const go = (step) => setPhoto((at + step + open.length) % open.length);
  return (
    <section id="hoat-dong" className="fy-stories">
      <div className="fy-head">
        <h2>{texts.storiesTitle}</h2>
        <div className="fy-tools">
          <EditBtn kind="add" label="Thêm bài" action={{ type: 'item', list: 'stories' }} />
          <EditBtn label="Sửa tiêu đề" action={{ type: 'texts', title: 'Sửa tiêu đề phần hoạt động', keys: ['storiesTitle'] }} />
        </div>
      </div>
      <ul>
        {stories.map((s, i) => {
          const isOpen = i === now;
          const image = slides[i][isOpen ? at : 0];
          return (
            <li key={s.title + i} className={isOpen ? 'is-open' : undefined}>
              <button type="button" aria-label={isOpen && image ? `Phóng to ảnh: ${image.caption || s.title}` : `Xem ${s.title}`} onClick={() => { if (!isOpen) { setPicked(i); setPhoto(0); } else if (image) onZoom(open, at); }}>
                {image && <SmartPhoto key={image.src} src={image.src} focus={COVER_FOCUS[image.src]} alt={image.caption} loading="lazy" />}
              </button>
              {!isOpen && <div>{s.label && <small>{s.label}</small>}<h3>{s.title}</h3></div>}
            </li>
          );
        })}
      </ul>
      {story && (
        <div className="fy-stories-bar">
          <div key={now} aria-live="polite">
            {story.label && <small>{story.label}</small>}
            <h3>{story.title}</h3>
            <p>{story.text}</p>
            <EditBtn label="Sửa bài và ảnh" action={{ type: 'item', list: 'stories', index: now }} />
          </div>
          {open.length > 0 && (
            <div>
              <p aria-live="polite">{open[at].caption}</p>
              {open.length > 1 && (
                <>
                  <span>{at + 1} / {open.length}</span>
                  <button type="button" onClick={() => go(-1)} aria-label="Ảnh trước"><ChevronLeft /></button>
                  <button type="button" onClick={() => go(1)} aria-label="Ảnh sau"><ChevronRight /></button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const SOCIALS = [['socialFacebook', 'Facebook'], ['socialYoutube', 'YouTube'], ['socialZalo', 'Zalo'], ['socialTiktok', 'TikTok']];

/** Quả bóng nhỏ cho tiêu đề cột "Sân tập" */
function BallIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="currentColor" />
      <path d="M12 7.2l3.6 2.6-1.4 4.2H9.8L8.4 9.8z" fill="#fff" />
      <path d="M12 7.2V2.5M15.6 9.8l4.4-1.6M14.2 14l2.7 3.8M9.8 14l-2.7 3.8M8.4 9.8L4 8.2" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Biểu tượng mạng xã hội có màu riêng */
function SocialIcon({ name }) {
  if (name === 'socialFacebook') return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M13.4 21v-7.4h2.5l.4-2.9h-2.9V8.9c0-.8.2-1.4 1.4-1.4h1.6V4.9c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H7.7v2.9h2.6V21z" /></svg>;
  if (name === 'socialYoutube') return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4" fill="#ff0000" /><path d="M10.2 9.3v5.4l4.7-2.7z" fill="#fff" /></svg>;
  if (name === 'socialZalo') return <span>Zalo</span>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#25f4ee" d="M9.6 10.3v-1a6 6 0 0 0-.8 0 5.1 5.1 0 0 0-2.9 9.4 5.1 5.1 0 0 1 3.7-8.4z" /><path fill="#fe2c55" d="M15.8 3.6h-2.6v11.3a2.4 2.4 0 1 1-1.7-2.3V10a5 5 0 0 0-.8-.1 5.1 5.1 0 1 0 5.1 5.1V9.4a6.6 6.6 0 0 0 3.8 1.2V8a3.8 3.8 0 0 1-3.8-4.4z" /><path fill="#fff" d="M15 3h-2.6v11.3a2.4 2.4 0 1 1-1.7-2.3V9.4a5.1 5.1 0 1 0 4.3 5V8.8a6.6 6.6 0 0 0 3.8 1.2V7.4A3.8 3.8 0 0 1 15 3z" /></svg>;
}


/** Tách tiêu đề liên hệ: 1–2 chữ đầu để tô màu cam */
function headline(title) {
  const w = (title || '').trim().split(/\s+/);
  const n = w.length >= 4 ? 2 : 1;
  return [w.slice(0, n).join(' '), w.slice(n).join(' ')];
}

export default function HomePage() {
  const { user, checking } = useAuth();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [panel, setPanel] = useState(null); // { type: 'pitch', name } | { type: 'class', index } | { type: 'library' } | { type: 'images', items, start }

  const load = () => {
    setFailed(false);
    homeApi.get().then(setData).catch(() => setFailed(true));
  };
  useEffect(load, []);

  // Cửa hàng: sản phẩm, giỏ hàng (lưu trên trình duyệt) và khung đang mở (sản phẩm / giỏ / tra cứu đơn)
  const [shop, setShop] = useState(null);
  const loadShop = () => { shopApi.get().then(setShop).catch(() => setShop({ enabled: false, products: [], facilities: [] })); };
  useEffect(loadShop, []);
  const cart = useCart();
  const shopCtrl = useShopController({ shop, cart, hotline: data?.hotline || DEFAULT_HOTLINE, onReload: loadShop, onBrowse: () => document.getElementById('cua-hang')?.scrollIntoView({ behavior: 'smooth' }) });
  const shopPanel = shopCtrl.panel;
  // Từ trang khác quay về một mục (VD: Cửa hàng → /#lop-hoc): cuộn tới mục đó khi trang chủ đã tải xong
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (data && id && id !== 'top') setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80);
  }, [data, shop]);

  // Chỉ Admin (đã được backend xác nhận) mới có nút sửa; backend cũng chặn mọi vai trò khác
  const isAdmin = !checking && user?.role === ROLES.ADMIN;
  const [editing, setEditing] = useState(true);
  const [action, setAction] = useState(null);
  const [toast, setToast] = useState(null); // { text, error }
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.error ? 6000 : 3000);
    return () => clearTimeout(t);
  }, [toast]);
  const closeEditor = () => { // các khung tự lưu từng thay đổi (ảnh, hoạt động, hồ sơ) cần tải lại khi đóng
    if (['photos', 'events', 'staff'].includes(action?.type)) load();
    setAction(null);
  };
  const saved = (text, extra) => {
    setAction(null);
    setToast({ text });
    if (extra?.rename) setPanel((v) => (v?.name === extra.rename[0] ? { ...v, name: extra.rename[1] } : v));
    load();
  };

  const content = useMemo(() => withDefaults(data?.content), [data]);
  const { texts } = content;
  const facilities = useMemo(() => withImages(data?.facilities || [], data?.photos || []), [data]);
  const pitch = panel?.type === 'pitch' && facilities.find((f) => f.name === panel.name);
  const hotline = data?.hotline || DEFAULT_HOTLINE;
  const slogan = (data?.slogan || DEFAULT_SLOGAN).split(/,\s+/);
  const covers = (data?.photos || []).filter((p) => p.cover);
  const slides = covers.length ? covers.map((p) => homePhotoUrl(p.id)) : DEFAULT_COVERS;
  const banner = useMemo(() => [...new Set(content.banner.map((p) => imageUrl(p.image)))], [content]);
  const ages = (data?.ageGroups || []).filter((g) => Number(g.name.slice(1)) <= OLDEST_GROUP);
  const events = data?.events || [];
  // Thư viện: ảnh và video Admin thêm đứng trước (mới nhất trước), rồi tới ảnh có sẵn
  const gallery = useMemo(() => [
    ...(data?.photos || []).filter((p) => !p.cover && (!p.videoUrl || parseVideo(p.videoUrl))).map((p) => ({
      key: p.id,
      src: homePhotoUrl(p.id),
      thumb: homeThumbUrl(p.id),
      video: p.videoFile ? { name: 'Video', file: homeVideoUrl(p.id), thumb: homeThumbUrl(p.id) } : p.videoUrl ? parseVideo(p.videoUrl) : null,
      caption: [p.caption, p.facilityName].filter(Boolean).join(', '),
      edit: { type: 'photo', id: p.id, caption: p.caption || '', facilityName: p.facilityName || '', isVideo: !!(p.videoUrl || p.videoFile) },
    })),
    ...toSlides(content.moments).map((p, index) => ({ ...p, key: `co-san-${index}`, thumb: p.src, edit: { type: 'item', list: 'moments', index } })),
  ], [data, content]);

  const account = accountLinkFor(checking ? null : user);
  const canEdit = isAdmin && editing && !!data;
  const showUpcoming = events.length > 0 || canEdit;
  const shopOpen = !!(shop?.enabled && shop.products?.length);
  const showShop = shopOpen || canEdit;

  const links = [
    ['#top', 'Trang chủ'],
    ['#ve-fyfa', texts.navAbout],
    ['#lich-tap', texts.navSchedule],
    showUpcoming && ['#thong-bao', texts.navUpcoming],
    ['#lop-hoc', texts.navClasses],
    ['#hoc-phi', texts.navFees],
    showShop && [SHOP_PATH, texts.navShop],
    ['#hoat-dong', texts.navStories],
    facilities.length > 0 && ['#danh-gia', texts.navReview],
    ['#lien-he', texts.navContact],
  ].filter(Boolean);
  const contacts = [[texts.contactHotlineName, hotline], [texts.contactFourName, texts.contactFourPhone], [texts.contactTwoName, texts.contactTwoPhone], [texts.contactThreeName, texts.contactThreePhone]];
  const callIcons = [UserRound, Phone, UserRound, Headphones];
  const shots = [...new Set([...banner, ...TRAINING])].slice(0, 2);
  const [titleHead, titleTail] = headline(texts.contactTitle);
  const socials = SOCIALS.filter(([key]) => texts[key].startsWith('https://'));
  const closePanel = () => setPanel(null);
  const showImages = (items, start = 0) => setPanel({ type: 'images', items, start });
  const busy = !!(panel || action || shopPanel);

  return (
    <EditContext.Provider value={canEdit ? setAction : null}>
      <div className={`fy ${isAdmin ? 'is-admin' : ''}`} id="top">
        {isAdmin && (
          <div className="he-bar" role="region" aria-label="Sửa trang chủ">
            <p>{editing ? 'Bạn đang sửa trang chủ' : 'Bạn đang xem như khách'}</p>
            <EditBtn label="Sửa menu" action={{ type: 'texts', title: 'Sửa tên các mục trên menu', keys: ['navAbout', 'navSchedule', 'navUpcoming', 'navClasses', 'navFees', 'navShop', 'navStories', 'navReview', 'navContact'] }} />
            <button type="button" className="he-toggle" onClick={() => setEditing((v) => !v)}>{editing ? 'Xem như khách' : 'Sửa trang chủ'}</button>
          </div>
        )}
        <SiteHeader overlay links={links} active="#top" account={account} hotline={hotline} button={texts.heroButton} cart={shopOpen ? { count: shopCtrl.count, open: shopCtrl.openCart } : null} />

        <main>
          <section className="fy-hero">
            <Covers slides={slides} focus={COVER_FOCUS} low paused={busy} />
            <div className="fy-hero-text">
              <p className="fy-badge"><Flame aria-hidden="true" />{texts.heroBadge}</p>
              <h1>{slogan.map((part, i) => <span key={part}>{part}{i < slogan.length - 1 ? ', ' : ''}</span>)}</h1>
              <p>{texts.heroText}</p>
              <div className="fy-tools">
                <a href="#lien-he" className="fy-btn"><span>{texts.heroButton}<ArrowRight aria-hidden="true" /></span></a>
                <a href="#lich-tap" className="fy-btn fy-btn-glass"><span><MapPin aria-hidden="true" />{texts.heroButtonSchedule}</span></a>
              </div>
              <div className="fy-tools">
                <EditBtn label="Sửa khẩu hiệu" action={{ type: 'settings', title: 'Sửa khẩu hiệu', keys: ['slogan'], fallback: { slogan: DEFAULT_SLOGAN } }} />
                <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa phần đầu trang', keys: ['heroBadge', 'heroText', 'heroButton', 'heroButtonSchedule'] }} />
                <EditBtn label="Đổi ảnh bìa" action={{ type: 'photos', covers: true }} />
              </div>
            </div>
            <Facts facilities={facilities} texts={texts} />
            <a href="#ve-fyfa" className="fy-scroll-cue" aria-label="Cuộn xuống phần giới thiệu"><ChevronDown aria-hidden="true" /></a>
          </section>

          <section id="ve-fyfa" className="fy-about">
            <div className="fy-about-text">
              <p className="fy-board-label">{texts.aboutLabel}</p>
              <h2>{texts.aboutTitle}</h2>
              <p>{texts.aboutText}</p>
              <div className="fy-tools">
                <a href="#hoat-dong" className="fy-btn fy-btn-ink"><span>{texts.aboutButton}<ArrowRight aria-hidden="true" /></span></a>
                <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa phần giới thiệu', keys: ['aboutLabel', 'aboutTitle', 'aboutText', 'aboutButton', 'aboutStepA', 'aboutStepB', 'aboutStepC'] }} />
              </div>
            </div>
            <ul className="fy-about-steps">
              {ABOUT_STEPS.map(([src, key, position]) => <li key={key}><img src={src} alt="" loading="lazy" style={{ objectPosition: position }} /><strong>{texts[key]}</strong></li>)}
            </ul>
          </section>

          <PitchBoard
            facilities={facilities}
            texts={texts}
            onOpen={(name) => setPanel({ type: 'pitch', name })}
            message={!facilities.length && (
              <p className="fy-note">
                {failed ? <>Chưa tải được lịch tập. <button type="button" onClick={load}>Tải lại</button></> : data ? 'Danh sách sân đang được cập nhật.' : 'Đang tải lịch tập...'}
              </p>
            )}
          />

          {showUpcoming && <Upcoming events={events} texts={texts} />}

          <section id="lop-hoc" className="fy-classes">
            <div className="fy-head"><h2>{texts.classesTitle}</h2><div className="fy-tools"><EditBtn label="Sửa tiêu đề" action={{ type: 'texts', title: 'Sửa tiêu đề phần lớp học', keys: ['classesTitle'] }} /><EditBtn kind="add" label="Thêm lớp" action={{ type: 'item', list: 'classes' }} /></div></div>
            <ul>
              {content.classes.map((c, index) => (
                <li key={c.name + c.image} className={c.featured ? 'is-featured' : undefined}>
                  <button type="button" onClick={() => setPanel({ type: 'class', index })} aria-label={`Tìm hiểu lớp ${c.name}`}>
                    <img src={imageUrl(c.image)} alt="" loading="lazy" />
                    <span>{c.badge && <b className="fy-code">{c.badge}</b>}<strong>{c.name}</strong><span>{c.text}</span></span>
                  </button>
                  <EditBtn className="he-corner" label="Sửa lớp" action={{ type: 'item', list: 'classes', index }} />
                </li>
              ))}
            </ul>
            {ages.length > 0 && <AgeGroups groups={ages} text={texts.agesText} />}
          </section>

          <section className="fy-steps">
            <div className="fy-head"><h2>{texts.stepsTitle}</h2><div className="fy-tools"><EditBtn label="Sửa tiêu đề" action={{ type: 'texts', title: 'Sửa tiêu đề', keys: ['stepsTitle'] }} />{content.features.length < 8 && <EditBtn kind="add" label="Thêm bước" action={{ type: 'item', list: 'features' }} />}</div></div>
            <ol>
              {content.features.map((s, index) => (
                <li key={s.title + index}><h3>{s.title}</h3><p>{s.text}</p><EditBtn compact label={`Sửa ${s.title}`} action={{ type: 'item', list: 'features', index }} /></li>
              ))}
            </ol>
          </section>

          <Fees texts={texts} />

          {showShop && <Shop shop={shop} texts={texts} ctrl={shopCtrl} />}

          <Stories stories={content.stories} texts={texts} onZoom={showImages} />

          <section className="fy-gallery">
            <div className="fy-head">
              <h2>{texts.galleryTitle}</h2>
              <div className="fy-tools">
                <EditBtn label="Sửa tiêu đề" action={{ type: 'texts', title: 'Sửa tiêu đề phần ảnh', keys: ['galleryTitle'] }} />
                {(gallery.length > 0 || canEdit) && <button type="button" className="fy-btn fy-btn-ink" onClick={() => setPanel({ type: 'library' })}><span><Images aria-hidden="true" />{canEdit ? 'Thêm và quản lý ảnh, video' : 'Xem tất cả ảnh và video'}</span></button>}
              </div>
            </div>
            <GalleryWall items={gallery} onOpen={(i) => showImages(gallery, i)} />
          </section>

          <CoachReview facilities={facilities} texts={texts} user={user} hotline={hotline} Avatar={Avatar} />

          <section id="lien-he" className="fy-contact">
            <div className="fy-join">
              <div className="fy-join-text">
                <p className="fy-join-badge"><Flame aria-hidden="true" />{texts.contactLabel}</p>
                <h2><em>{titleHead}</em>{titleTail && ' '}{titleTail}</h2>
                <p>{texts.contactText}</p>
                <div className="fy-tools">
                  <a className="fy-btn" href={telHref(hotline)}><span><Phone aria-hidden="true" />Gọi {hotline}</span></a>
                  <button type="button" className="fy-btn fy-btn-glass" onClick={() => showImages(toSlides([content.poster]))}><span><FileText aria-hidden="true" />{texts.posterButton}</span></button>
                </div>
                <div className="fy-tools">
                  <EditBtn label="Sửa chữ và số liên hệ" action={{ type: 'texts', title: 'Sửa phần liên hệ', keys: ['contactLabel', 'contactTitle', 'contactText', 'contactHotlineName', 'contactFourName', 'contactFourPhone', 'contactTwoName', 'contactTwoPhone', 'contactThreeName', 'contactThreePhone'] }} />
                  <EditBtn label="Sửa hotline" action={{ type: 'settings', title: 'Sửa thông tin trung tâm', keys: ['name', 'hotline', 'email', 'address', 'openingHours'], fallback: { hotline: DEFAULT_HOTLINE } }} />
                  <EditBtn label="Sửa poster" action={{ type: 'poster' }} />
                  <EditBtn label="Đổi ảnh" action={{ type: 'banner' }} />
                </div>
                <span className="fy-wm" aria-hidden="true">FREE TRIAL</span>
              </div>
              <div className="fy-join-photos">
                {shots.map((src) => <img key={src} src={src} alt="" loading="lazy" />)}
              </div>
            </div>
            <ul className="fy-calls">
              {contacts.map(([name, phone], i) => {
                const Icon = callIcons[i] || Phone;
                return (
                  <li key={name + phone}>
                    <a href={telHref(phone)}>
                      <span className="fy-ic"><Icon aria-hidden="true" /></span>
                      <span className="fy-ci"><span>{name}</span><strong>{phone}</strong></span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        </main>

        <footer className="fy-footer">
          <img className="fy-footer-ball" src={footerBall} alt="" aria-hidden="true" />
          <div className="fy-footer-body">
            <div className="fy-footer-brand">
              <a href="#top" className="fy-footer-logo" aria-label="FYFA, về đầu trang"><Brand /></a>
              <p>{texts.footerText}</p>
              {texts.socialFacebook.startsWith('https://') && (
                <a href={texts.socialFacebook} target="_blank" rel="noreferrer" className="fy-footer-connect" aria-label={`${texts.footerFacebook} (mở trang Facebook trong thẻ mới)`}>
                  <span className="fy-footer-fb"><SocialIcon name="socialFacebook" /></span>{texts.footerFacebook}<ArrowUpRight aria-hidden="true" />
                </a>
              )}
              <div className="fy-tools">
                <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa chân trang', keys: ['footerText', 'footerFacebook', 'footerHours', 'footerSlogan', 'socialFacebook'] }} />
                <EditBtn label="Link mạng xã hội" action={{ type: 'texts', title: 'Sửa link mạng xã hội', note: 'Dán link trang của trung tâm. Ô nào để trống thì biểu tượng đó không hiện.', keys: SOCIALS.map(([key]) => key) }} />
              </div>
            </div>
            <nav aria-label="Cuối trang" className="fy-footer-col">
              <h3><Trophy aria-hidden="true" />Khám phá</h3>
              <ul>{links.map(([href, label]) => <li key={href}>{href.startsWith('/') ? <Link to={href}><ChevronRight aria-hidden="true" />{label}</Link> : <a href={href}><ChevronRight aria-hidden="true" />{label}</a>}</li>)}</ul>
            </nav>
            {facilities.length > 0 && (
              <div className="fy-footer-col">
                <h3><BallIcon />Sân tập</h3>
                <ul>{facilities.slice(0, 8).map((f) => <li key={f.name}><button type="button" onClick={() => setPanel({ type: 'pitch', name: f.name })}><ChevronRight aria-hidden="true" />{f.name}</button></li>)}</ul>
              </div>
            )}
            <div className="fy-footer-col fy-footer-contact">
              <h3><Phone aria-hidden="true" />Liên hệ</h3>
              <a className="fy-footer-hotline" href={telHref(hotline)}>{hotline}</a>
              <ul>
                {(data?.openingHours || texts.footerHours) && <li><Clock aria-hidden="true" /><span>{data?.openingHours || texts.footerHours}</span></li>}
                {data?.address && <li><MapPin aria-hidden="true" /><span>{data.address}</span></li>}
                {data?.email && <li><Mail aria-hidden="true" /><a href={`mailto:${data.email}`}>{data.email}</a></li>}
              </ul>
              <div className="fy-footer-login">
                <UserRound aria-hidden="true" />
                <span><Link to={account.to}>{account.label}</Link>{!user && <Link to="/register">Phụ huynh tạo tài khoản</Link>}</span>
              </div>
            </div>
          </div>
          <div className="fy-copyright">
            <p>© {new Date().getFullYear()} FYFA - Fire Young Football Academy<span>All rights reserved.</span></p>
            {socials.length > 0 && (
              <div className="fy-socials">
                {socials.map(([key, name]) => <a key={key} href={texts[key]} target="_blank" rel="noreferrer" className={`fy-social-${key}`} aria-label={name} title={name}><SocialIcon name={key} /></a>)}
              </div>
            )}
            <p className="fy-footer-slogan">{texts.footerSlogan}</p>
            <a href="#top" className="fy-to-top" aria-label="Về đầu trang"><ArrowUp aria-hidden="true" /></a>
          </div>
        </footer>

        {pitch && <PitchDetail key={pitch.name} facility={pitch} hotline={hotline} texts={texts} onClose={closePanel} />}
        {panel?.type === 'class' && content.classes[panel.index] && <ClassDetail item={content.classes[panel.index]} hotline={hotline} onClose={closePanel} />}
        {panel?.type === 'library' && <Library title={texts.galleryTitle} items={gallery} Panel={Panel} Viewer={ImageViewer} onChanged={load} onClose={closePanel} />}
        {panel?.type === 'images' && <ImageViewer items={panel.items} start={panel.start} onClose={closePanel} />}
        {isAdmin && action && (
          <Suspense fallback={null}>
            <HomeEditor key={JSON.stringify(action)} action={action} data={data} content={content} onDone={saved} onClose={closeEditor} onError={(text) => { setAction(null); setToast({ text, error: true }); }} />
          </Suspense>
        )}
        {shopCtrl.ui}
        {toast && <p className={`he-toast ${toast.error ? 'is-error' : ''}`} role="status">{toast.text}</p>}
      </div>
    </EditContext.Provider>
  );
}
