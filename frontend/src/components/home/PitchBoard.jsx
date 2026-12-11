import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock, LandPlot, MapPin, Navigation, Phone, Search, Trophy, UserRound, Users } from 'lucide-react';
import flameBall from '../../assets/anh/bong-lua.png';
import { telHref } from '../../api/homeApi';
import { staffPhotoUrl } from '../../api/staffApi';
import { DAYS, DAY_SHORT, normalizeName } from '../../api/scheduleApi';
import { COVER_FOCUS } from '../../pages/home/homeDefaults';
import { EditBtn } from './EditContext.jsx';
import Panel from './Panel.jsx';
import SmartPhoto from './SmartPhoto.jsx';
import './pitchBoard.css';

const DAY_LABEL = Object.fromEntries(DAYS.map((d) => [d.key, d.label]));

/** Link Admin dán trong "Cơ sở tập luyện"; chưa có thì tìm theo địa chỉ (hoặc tên sân) tại Hà Nội */
const mapHref = (f) => {
  if (f.mapUrl) return f.mapUrl;
  const place = f.address || f.name;
  const full = normalizeName(place).includes('ha noi') ? place : `${place}, Hà Nội`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full)}`;
};
/** Bản đồ nhỏ nhúng trong khung chi tiết, tìm theo địa chỉ */
const mapEmbed = (f) => `https://www.google.com/maps?q=${encodeURIComponent(normalizeName(f.address).includes('ha noi') ? f.address : `${f.address}, Hà Nội`)}&hl=vi&z=15&output=embed`;
/** 0982827787 → 0982 827 787 */
const showPhone = (p) => p.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
const initials = (name) => name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();

/** Ảnh đại diện HLV / quản lý; chưa có ảnh thì hiện chữ cái tên */
export function Avatar({ person }) {
  return person.photoId
    ? <img className="fy-avatar" src={staffPhotoUrl(person.photoId)} alt="" loading="lazy" />
    : <span className="fy-avatar" aria-hidden="true">{initials(person.name)}</span>;
}

/** Gộp các ngày cùng giờ: [{ time: '16:30 – 18:00', days: ['T7', 'CN'] }] */
function timesOf(facility) {
  const out = new Map();
  facility.sessions.forEach((s) => {
    const time = `${s.start} – ${s.end}`;
    out.set(time, [...(out.get(time) || []), DAY_SHORT[s.day]]);
  });
  return [...out].map(([time, days]) => ({ time, days }));
}

/** Nhãn cam trên ảnh: ngày tập (T7 & CN); nhiều khung giờ khác ngày thì gộp hết ngày */
function daysOf(facility) {
  const keys = DAYS.filter((d) => facility.sessions.some((s) => s.day === d.key));
  return keys.length ? keys.map((d) => DAY_SHORT[d.key]).join(' & ') : 'Lịch đang cập nhật';
}
/** Dòng phụ dưới tên sân: loại sân (hoặc độ tuổi) · giờ tập */
function lineOf(facility, ages) {
  const times = timesOf(facility);
  const when = times.length === 1 ? times[0].time : times.length > 1 ? `${times.length} khung giờ tập` : '';
  return [facility.pitchType || ages, when].filter(Boolean).join(' · ');
}

/** Thẻ một sân: ảnh phủ kín, nhãn ngày tập và địa chỉ ở trên, khung trắng tên sân nổi ở dưới */
function PitchCard({ facility: f, ages, onOpen }) {
  return (
    <li>
      <button type="button" onClick={() => onOpen(f.name)} aria-label={`${f.name}: xem lịch tập, huấn luyện viên và bản đồ`}>
        <span className="fy-pitches-photo"><SmartPhoto src={f.images[0].src} focus={COVER_FOCUS[f.images[0].src]} loading="lazy" /></span>
        <span className="fy-pitches-days"><Trophy aria-hidden="true" />{daysOf(f)}</span>
        {f.address && <span className="fy-pitches-place"><MapPin aria-hidden="true" /><span>{f.address}</span></span>}
        <span className="fy-pitches-text">
          <span className="fy-pitches-name"><strong>{f.name}</strong><span>{lineOf(f, ages)}</span></span>
          <span className="fy-pitches-go" aria-hidden="true"><ArrowRight /></span>
        </span>
      </button>
      <EditBtn compact className="he-corner" label={`Sửa sân ${f.name}`} action={{ type: 'facility', name: f.name }} />
    </li>
  );
}

/** Các sân: hàng thẻ trượt ngang có chấm chuyển trang; "Xem tất cả sân tập" mở dạng lưới có lọc ngày và tìm quận */
export default function PitchBoard({ facilities, texts, message, onOpen }) {
  const [all, setAll] = useState(false);
  const [day, setDay] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState({ at: 0, count: 1, start: true, end: true });
  const list = useRef(null);
  const days = DAYS.filter((d) => facilities.some((f) => f.sessions.some((s) => s.day === d.key)));
  const q = normalizeName(query);
  const rows = all ? facilities.filter((f) => normalizeName(`${f.name} ${f.address || ''}`).includes(q) && (!day || f.sessions.some((s) => s.day === day))) : facilities;

  const measure = () => {
    const el = list.current;
    if (!el || all) return;
    const count = Math.max(1, Math.round(el.scrollWidth / el.clientWidth));
    const max = el.scrollWidth - el.clientWidth;
    const at = max > 0 ? Math.round((el.scrollLeft / max) * (count - 1)) : 0;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft > max - 8;
    setPage((p) => (p.at === at && p.count === count && p.start === start && p.end === end ? p : { at, count, start, end }));
  };
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [rows.length, all]);
  const goTo = (i) => {
    const el = list.current;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: page.count > 1 ? (max * i) / (page.count - 1) : 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  /** Trượt đúng một thẻ sang trái (-1) hoặc phải (1) */
  const slide = (step) => {
    const el = list.current;
    const [a, b] = el.children;
    el.scrollBy({ left: step * (b ? b.offsetLeft - a.offsetLeft : el.clientWidth), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const toggleAll = () => {
    setAll((v) => !v);
    setDay(''); setQuery('');
    if (all) document.getElementById('lich-tap')?.scrollIntoView({ block: 'start' });
  };

  return (
    <section id="lich-tap" className={`fy-board ${all ? 'is-all' : ''}`}>
      <div className="fy-board-head">
        <img className="fy-board-ball" src={flameBall} alt="" aria-hidden="true" />
        <div>
          <h2>{texts.scheduleTitle}</h2>
          <p>{texts.scheduleText}</p>
        </div>
        {facilities.length > 0 && (
          <button type="button" className="fy-board-all" aria-expanded={all} onClick={toggleAll}>
            {all ? 'Thu gọn' : `${texts.scheduleAll} (${facilities.length})`}<ArrowRight aria-hidden="true" />
          </button>
        )}
        <div className="fy-tools">
          <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa phần sân tập', keys: ['scheduleTitle', 'scheduleText', 'scheduleAll'] }} />
          <EditBtn kind="add" label="Thêm sân" action={{ type: 'facility' }} />
        </div>
      </div>

      {all && (
        <div className="fy-board-filter">
          {days.length > 1 && (
            <div role="group" aria-label="Lọc theo ngày tập">
              <button type="button" aria-pressed={!day} onClick={() => setDay('')}>Cả tuần</button>
              {days.map((d) => <button type="button" key={d.key} aria-pressed={day === d.key} onClick={() => setDay(d.key)}>{d.label}</button>)}
            </div>
          )}
          <label className="fy-search"><Search aria-hidden="true" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm theo quận..." aria-label="Tìm sân theo quận hoặc tên sân" /></label>
        </div>
      )}

      {message || (rows.length ? (
        <div className="fy-pitches">
          <ul ref={list} onScroll={measure}>
            {rows.map((f) => <PitchCard key={f.name} facility={f} ages={texts.factAges} onOpen={onOpen} />)}
          </ul>
          {!all && page.count > 1 && (
            <>
              <button type="button" className="fy-pitches-arrow is-prev" disabled={page.start} onClick={() => slide(-1)} aria-label="Các sân trước"><ArrowLeft aria-hidden="true" /></button>
              <button type="button" className="fy-pitches-arrow is-next" disabled={page.end} onClick={() => slide(1)} aria-label="Các sân tiếp theo"><ArrowRight aria-hidden="true" /></button>
            </>
          )}
          {!all && page.count > 1 && (
            <div className="fy-pitches-dots" role="group" aria-label="Chuyển trang danh sách sân">
              {Array.from({ length: page.count }, (_, i) => (
                <button type="button" key={i} aria-label={`Trang ${i + 1}`} aria-current={i === page.at ? 'true' : undefined} onClick={() => goTo(i)} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="fy-note">Không có sân phù hợp. <button type="button" onClick={() => { setQuery(''); setDay(''); }}>Xem tất cả sân</button></p>
      ))}
    </section>
  );
}

/** Các HLV của sân, mỗi người một lần, kèm những ngày đứng lớp */
function coachesOf(facility) {
  const out = new Map();
  facility.sessions.forEach((s) => s.coaches.forEach((c) => {
    const known = out.get(c.name) || { ...c, days: [] };
    if (!known.days.includes(DAY_LABEL[s.day])) known.days.push(DAY_LABEL[s.day]);
    out.set(c.name, known);
  }));
  return [...out.values()];
}

/** Một người: ảnh đại diện lớn, tên và dòng phụ; chưa nhập thì hiện hình người */
function PersonCard({ person, note, children }) {
  return (
    <div className="fy-person">
      {person ? <Avatar person={person} /> : <span className="fy-avatar is-empty" aria-hidden="true"><UserRound /></span>}
      <p><strong>{person?.name || 'Đang cập nhật'}</strong>{note}</p>
      {children}
    </div>
  );
}

/** Chi tiết một sân: ảnh, quản lý sân, lịch tập, HLV và bản đồ. Nút gọi dùng số của quản lý sân; chưa nhập số thì gọi hotline trung tâm. */
export function PitchDetail({ facility, hotline, texts, onClose }) {
  const [shown, setShown] = useState(0);
  const thumbs = useRef(null);
  const total = facility.images.length;
  const image = facility.images[shown] || facility.images[0];
  const go = (step) => setShown((i) => (i + step + total) % total);
  // Phím mũi tên trái/phải để xem ảnh trước/sau; ảnh nhỏ đang chọn luôn nằm trong tầm nhìn
  useEffect(() => {
    if (total < 2) return undefined;
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);
  useEffect(() => {
    thumbs.current?.children[shown]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }, [shown]);
  const swipe = useRef(null);
  const { manager, managerPhone, sessions } = facility;
  const coaches = coachesOf(facility);
  const facts = [
    [Users, texts.factAges],
    facility.pitchType && [LandPlot, facility.pitchType],
    facility.openingHours && [Clock, facility.openingHours],
  ].filter(Boolean);
  return (
    <Panel label={facility.name} onClose={onClose} className="fy-pitch">
      <div
        className="fy-pitch-photo"
        onTouchStart={(e) => { swipe.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (swipe.current ?? e.changedTouches[0].clientX);
          if (Math.abs(dx) > 40 && total > 1) go(dx < 0 ? 1 : -1);
          swipe.current = null;
        }}
      >
        <SmartPhoto key={image.src} src={image.src} focus={COVER_FOCUS[image.src]} alt={image.sample ? '' : image.caption} />
        {total > 1 && (
          <>
            <span className="fy-pitch-count" aria-live="polite">{shown + 1} / {total}</span>
            <button type="button" className="fy-pitch-nav is-prev" onClick={() => go(-1)} aria-label="Ảnh trước"><ChevronLeft aria-hidden="true" /></button>
            <button type="button" className="fy-pitch-nav is-next" onClick={() => go(1)} aria-label="Ảnh sau"><ChevronRight aria-hidden="true" /></button>
          </>
        )}
        <div className="fy-pitch-name">
          <b>{facility.code}</b>
          <h2>{facility.name}</h2>
          <p><MapPin aria-hidden="true" />{facility.address || 'Địa chỉ đang cập nhật'}</p>
          {facility.images.length > 1 ? (
            <div className="fy-thumbs" ref={thumbs}>
              {facility.images.map((p, i) => (
                <button type="button" key={p.src} aria-current={i === shown || undefined} aria-label={`Xem ảnh ${i + 1}: ${p.caption}`} onClick={() => setShown(i)}><img src={p.src} alt="" loading="lazy" /></button>
              ))}
            </div>
          ) : <small>{image.caption}</small>}
        </div>
        <EditBtn className="he-corner" label="Sửa ảnh" action={{ type: 'photos', facilityName: facility.name }} />
      </div>
      <div className="fy-pitch-info">
        <div className="fy-pitch-scroll">
          <ul className="fy-facts">{facts.map(([Icon, text]) => <li key={text}><Icon aria-hidden="true" />{text}</li>)}</ul>
          <div className="fy-tools"><EditBtn label="Sửa sân và quản lý" action={{ type: 'facility', name: facility.name }} /><EditBtn kind="add" label="Thêm buổi" action={{ type: 'shift', facilityName: facility.name }} /></div>

          <h3>Quản lý sân</h3>
          <div className="fy-manager">
            <PersonCard person={manager} note={managerPhone ? showPhone(managerPhone) : 'Số điện thoại đang cập nhật'}>
              {manager
                ? <EditBtn compact label={`Sửa hồ sơ và ảnh của ${manager.name}`} action={{ type: 'staff', name: manager.name, position: 'MANAGER' }} />
                : <EditBtn kind="add" label="Thêm quản lý" action={{ type: 'facility', name: facility.name }} />}
              {managerPhone && <a href={telHref(managerPhone)} aria-label={`Gọi quản lý sân ${showPhone(managerPhone)}`}><Phone aria-hidden="true" /></a>}
            </PersonCard>
          </div>

          <h3>Lịch tập</h3>
          {sessions.length ? (
            <ul className="fy-sessions">
              {sessions.map((s) => (
                <li key={s.day + s.start + s.end}>
                  <CalendarDays aria-hidden="true" />
                  <p>{DAY_LABEL[s.day]}<b>{s.start} – {s.end}</b></p>
                  <EditBtn compact label="Sửa giờ tập và HLV" action={{ type: 'shift', facilityName: facility.name, session: s }} />
                  <EditBtn compact kind="remove" label="Xóa buổi tập" action={{ type: 'removeShift', facilityName: facility.name, session: s }} />
                </li>
              ))}
            </ul>
          ) : <p className="fy-muted">Chưa có lịch tập. Gọi trung tâm để biết ngày mở lớp.</p>}

          <h3>Huấn luyện viên</h3>
          <div className="fy-coaches">
            {coaches.map((c) => (
              <PersonCard key={c.name} person={c} note={`Dạy ${c.days.join(', ')}`}>
                <EditBtn compact label={`Sửa hồ sơ và ảnh của ${c.name}`} action={{ type: 'staff', name: c.name, position: 'COACH' }} />
              </PersonCard>
            ))}
            {!coaches.length && (
              <PersonCard note="Huấn luyện viên của sân">
                {sessions.length > 0 && <EditBtn kind="add" label="Thêm HLV" action={{ type: 'shift', facilityName: facility.name, session: sessions[0] }} />}
              </PersonCard>
            )}
          </div>

          <h3>Đường tới sân</h3>
          <div className="fy-map">
            {facility.address && <iframe src={mapEmbed(facility)} title={`Bản đồ sân ${facility.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
            <a href={mapHref(facility)} target="_blank" rel="noreferrer"><Navigation aria-hidden="true" />Mở Google Maps để chỉ đường</a>
          </div>
        </div>
        <div className="fy-pitch-bar">
          <p>{texts.trialNote}<EditBtn compact label="Sửa dòng này" action={{ type: 'texts', title: 'Sửa dòng cạnh nút gọi', keys: ['trialNote'] }} /></p>
          <a className="fy-btn" href={telHref(managerPhone || hotline)}><span><Phone aria-hidden="true" />{managerPhone ? `Gọi quản lý sân ${showPhone(managerPhone)}` : `Gọi trung tâm ${hotline}`}</span></a>
        </div>
      </div>
    </Panel>
  );
}
