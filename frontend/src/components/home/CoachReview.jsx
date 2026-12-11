import React, { useEffect, useMemo, useState } from 'react';
import { CircleCheck, Lock, MapPin, Phone, Send, Star, UserRound } from 'lucide-react';
import homeApi, { telHref } from '../../api/homeApi';
import parentApi from '../../api/parentApi';
import { DAY_SHORT, normalizeName } from '../../api/scheduleApi';
import { getErrorMessage } from '../../utils/errors';
import { ROLES } from '../../utils/roles';
import { EditBtn } from './EditContext.jsx';
import './coachReview.css';

const RATING_TEXT = ['', 'Rất không hài lòng', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];
const EMPTY = { facility: '', coach: '', rating: 0, comment: '', fullName: '', phone: '' };

/** Gợi ý bấm nhanh, thêm vào ô nhận xét; điểm cao và điểm thấp có gợi ý khác nhau */
const HINTS = { good: ['Nhiệt tình', 'Kiên nhẫn với trẻ', 'Dạy dễ hiểu', 'Con thích đi tập'], low: ['Cần quan tâm con hơn', 'Cần giảng kỹ hơn', 'Cần đúng giờ hơn', 'Muốn trao đổi thêm'] };

/** HLV của sân, mỗi người một lần, kèm ngày dạy: { name, photoId, days: ['T7', 'CN'] } */
const coachesOf = (f) => {
  const out = new Map();
  f.sessions.forEach((s) => s.coaches.forEach((c) => {
    const days = out.get(c.name)?.days || [];
    out.set(c.name, { ...c, days: days.includes(DAY_SHORT[s.day]) ? days : [...days, DAY_SHORT[s.day]] });
  }));
  return [...out.values()];
};

const Stars = ({ value }) => <span className="cr-card-stars" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <Star key={n} className={n <= value ? 'is-on' : undefined} />)}</span>;

/** Đánh giá HLV ngay trên trang chủ; con tập sân nào chỉ đánh giá được HLV sân đó (backend đối chiếu hồ sơ học viên). Chỉ gửi đi, không hiện đánh giá của ai; Admin xem ở trang Đánh giá. */
export default function CoachReview({ facilities, texts, user, hotline, Avatar }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState('');
  const isParent = user?.role === ROLES.PARENT;
  const [mine, setMine] = useState(null); // phụ huynh đã đăng nhập: các sân con đang tập
  const all = useMemo(() => facilities.map((f) => ({ name: f.name, coaches: coachesOf(f) })), [facilities]);
  const options = useMemo(() => (isParent ? all.filter((f) => mine?.some((m) => normalizeName(m) === normalizeName(f.name))) : all), [all, isParent, mine]);

  useEffect(() => {
    if (!isParent) return undefined;
    let alive = true;
    parentApi.reviewFacilities().then((list) => { if (alive) setMine(list); }).catch(() => { if (alive) setMine([]); });
    return () => { alive = false; };
  }, [isParent]);
  useEffect(() => { // chỉ có một sân thì chọn sẵn
    if (isParent && options.length === 1) setForm((f) => (f.facility ? f : { ...f, facility: options[0].name }));
  }, [isParent, options]);

  const coaches = options.find((f) => f.name === form.facility)?.coaches || [];
  const coach = coaches.find((c) => c.name === form.coach);
  const empty = !!form.facility && !coaches.length; // sân chưa xếp HLV
  const hints = form.rating ? HINTS[form.rating > 3 ? 'good' : 'low'] : [];
  const addHint = (text) => set('comment', form.comment.trim() ? `${form.comment.trim().replace(/[.,]$/, '')}, ${text.toLowerCase()}` : text);

  const set = (key, value) => {
    setError('');
    setForm((f) => ({ ...f, [key]: value, ...(key === 'facility' ? { coach: '' } : {}) }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = (!form.facility && 'Vui lòng chọn sân con đang tập')
      || (!form.coach && 'Vui lòng chọn huấn luyện viên')
      || (!form.rating && 'Vui lòng chọn số sao')
      || (!isParent && !form.fullName.trim() && 'Vui lòng nhập họ tên')
      || (!isParent && !/^0\d{9}$/.test(form.phone) && 'Số điện thoại gồm 10 số, bắt đầu bằng 0');
    if (problem) {
      setError(problem);
      return;
    }
    setSending(true);
    setError('');
    try {
      await homeApi.sendReview({ facilityName: form.facility, coachName: form.coach, rating: form.rating, comment: form.comment.trim(), ...(isParent ? {} : { fullName: form.fullName.trim(), phone: form.phone }) });
      setDone(form.coach);
      setForm((f) => ({ ...EMPTY, facility: f.facility, fullName: f.fullName, phone: f.phone }));
    } catch (err) {
      setError(getErrorMessage(err, 'Gửi đánh giá thất bại'));
    } finally {
      setSending(false);
    }
  };

  if (!all.length) return null;
  return (
    <section id="danh-gia" className="cr">
      <div className="cr-head">
        <div>
          <p className="fy-board-label">{texts.reviewLabel}</p>
          <h2>{texts.reviewTitle}</h2>
          <p>{texts.reviewText}</p>
        </div>
        <EditBtn label="Sửa chữ" action={{ type: 'texts', title: 'Sửa phần đánh giá HLV', keys: ['reviewLabel', 'reviewTitle', 'reviewText'] }} />
      </div>

      <div className="cr-body">
        {/* Thẻ HLV đổi theo lựa chọn trong form */}
        <div className="cr-card">
          <div key={form.coach || 'trong'}>
            {coach ? <Avatar person={coach} /> : <span className="fy-avatar is-empty" aria-hidden="true"><UserRound /></span>}
            <strong>{coach?.name || done || 'Huấn luyện viên'}</strong>
            <p>{coach ? `Dạy ${coach.days.join(', ')} tại sân ${form.facility}` : done ? 'Đã nhận đánh giá của bạn' : 'Chọn sân và huấn luyện viên của con'}</p>
          </div>
          <Stars value={form.rating} />
          <b>{RATING_TEXT[form.rating] || 'Chưa chấm điểm'}</b>
          <p className="cr-private"><Lock aria-hidden="true" />Đánh giá được gửi kín, chỉ ban quản trị trung tâm xem được.</p>
        </div>

        {isParent && mine && !options.length ? (
          <div className="cr-form cr-done">
            <h3>Chưa tìm thấy sân con đang tập</h3>
            <p>Hồ sơ học viên chưa khớp với số điện thoại của bạn. Hãy gọi trung tâm để cập nhật, sau đó bạn sẽ đánh giá được huấn luyện viên của con.</p>
            <a className="fy-btn" href={telHref(hotline)}><span><Phone aria-hidden="true" />Gọi {hotline}</span></a>
          </div>
        ) : done ? (
          <div className="cr-form cr-done" role="status">
            <CircleCheck aria-hidden="true" />
            <h3>Cảm ơn bạn đã gửi đánh giá</h3>
            <p>Trung tâm đã nhận được ý kiến của bạn về huấn luyện viên {done}.</p>
            <button type="button" className="fy-btn" onClick={() => setDone('')}><span>Đánh giá HLV khác</span></button>
          </div>
        ) : (
          <form className="cr-form" onSubmit={submit} noValidate>
            <fieldset>
              <legend>Con đang tập ở sân nào?</legend>
              <div className="cr-pills">
                {options.map((f) => (
                  <label key={f.name}><input type="radio" name="facility" checked={form.facility === f.name} onChange={() => set('facility', f.name)} /><MapPin aria-hidden="true" />{f.name}</label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Huấn luyện viên của con</legend>
              {coaches.length > 0 ? (
                <div className="cr-coaches">
                  {coaches.map((c) => (
                    <label key={c.name}>
                      <input type="radio" name="coach" checked={form.coach === c.name} onChange={() => set('coach', c.name)} />
                      <Avatar person={c} /><span>{c.name}<small>Dạy {c.days.join(', ')}</small></span>
                    </label>
                  ))}
                </div>
              ) : <p className="cr-hint" aria-live="polite">{empty ? <>Sân {form.facility} chưa cập nhật huấn luyện viên. Bạn gọi <a href={telHref(hotline)}>{hotline}</a> để góp ý trực tiếp.</> : 'Chọn sân trước, danh sách huấn luyện viên sẽ hiện ở đây.'}</p>}
            </fieldset>

            <fieldset>
              <legend>Bạn hài lòng ở mức nào?</legend>
              <div className="cr-stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className={n <= form.rating ? 'is-on' : undefined}>
                    <input type="radio" name="rating" checked={form.rating === n} onChange={() => set('rating', n)} aria-label={`${n} sao, ${RATING_TEXT[n]}`} />
                    <Star aria-hidden="true" />
                  </label>
                ))}
                <b>{RATING_TEXT[form.rating]}</b>
              </div>
            </fieldset>

            <div>
              <label className="cr-field">
                <span>Nhận xét (không bắt buộc)</span>
                <textarea name="comment" rows={3} maxLength={1000} value={form.comment} onChange={(e) => set('comment', e.target.value)} />
              </label>
              {hints.length > 0 && <div className="cr-hints" role="group" aria-label="Gợi ý nhận xét">{hints.map((h) => <button type="button" key={h} disabled={form.comment.toLowerCase().includes(h.toLowerCase())} onClick={() => addHint(h)}>{h}</button>)}</div>}
            </div>

            {!isParent && (
              <div className="cr-pair">
                <label className="cr-field"><span>Họ tên của bạn</span><input name="fullName" autoComplete="name" maxLength={100} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} /></label>
                <label className="cr-field"><span>SĐT đã đăng ký với trung tâm</span><input name="phone" type="tel" inputMode="numeric" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} /></label>
              </div>
            )}

            {error && <p className="cr-error" role="alert">{error}</p>}
            <button type="submit" className="fy-btn" disabled={sending || empty}><span><Send aria-hidden="true" />{sending ? 'Đang gửi...' : 'Gửi đánh giá'}</span></button>
          </form>
        )}
      </div>
    </section>
  );
}
