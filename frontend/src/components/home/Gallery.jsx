import React, { useContext, useEffect, useRef, useState } from 'react';
import { ImagePlus, Play } from 'lucide-react';
import homeApi from '../../api/homeApi';
import { getErrorMessage } from '../../utils/errors';
import { makePhotoFiles } from '../../utils/imageResize';
import { isVideoFile, makeVideoThumb, MAX_VIDEO_BYTES } from '../../utils/video';
import { EditBtn, EditContext } from './EditContext.jsx';
import './gallery.css';

const STEP = 24;
const FRONT = 5;

/** Một ô ảnh / video. big: ô lớn nên dùng ảnh gốc */
function Tile({ item, big, onOpen }) {
  const { video } = item;
  // Ảnh nhỏ lỗi thì thử ảnh gốc, vẫn lỗi thì hiện ô màu
  const sources = video ? [video.thumb] : big ? [item.src] : [item.thumb, item.src];
  const [failed, setFailed] = useState(0);
  const src = sources[failed];
  const name = item.caption || (video ? 'video hoạt động' : 'hoạt động tại FYFA');
  return (
    <div className="ga-tile">
      <button type="button" onClick={onOpen} aria-label={`${video ? 'Xem video' : 'Phóng to'}: ${name}`}>
        {src ? <img src={src} alt="" loading="lazy" onError={() => setFailed((n) => n + 1)} /> : <span className="ga-blank">{video?.name}</span>}
        {video && <span className="ga-play"><Play aria-hidden="true" /></span>}
        {item.caption && <span className="ga-caption">{item.caption}</span>}
      </button>
      <EditBtn className="he-corner" compact label={`Sửa: ${name}`} action={item.edit} />
    </div>
  );
}

/** Mảng ảnh trên trang chủ: một ảnh lớn và bốn ảnh nhỏ; xem thêm thì mở thư viện */
export function GalleryWall({ items, onOpen }) {
  if (!items.length) return null;
  const shown = items.slice(0, items.length < FRONT ? Math.min(items.length, 3) : FRONT);
  return (
    <div className={`ga-wall is-${shown.length}`}>
      {shown.map((item, i) => <Tile key={item.key} item={item} big onOpen={() => onOpen(i)} />)}
    </div>
  );
}

/** Admin chọn nhiều ảnh và video trong máy một lúc; file lỗi được bỏ qua và báo lại */
function UploadFiles({ onChanged }) {
  const ref = useRef(null);
  const [status, setStatus] = useState(null); // { done, total, percent } | { text, error }
  const busy = !!status?.total;

  useEffect(() => { // đang tải mà đóng tab thì trình duyệt hỏi lại
    if (!busy) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const pick = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    let failed = 0;
    let reason = '';
    for (let i = 0; i < files.length; i += 1) {
      setStatus({ done: i, total: files.length });
      try {
        if (isVideoFile(files[i])) {
          if (files[i].size > MAX_VIDEO_BYTES) throw new Error(`Video "${files[i].name}" nặng hơn 200MB.`);
          const thumb = await makeVideoThumb(files[i]);
          await homeApi.uploadVideo(files[i], thumb, (p) => setStatus({ done: i, total: files.length, percent: Math.round(p * 100) }));
        } else {
          await homeApi.uploadPhoto(await makePhotoFiles(files[i]));
        }
      } catch (err) {
        failed += 1;
        reason = err.isAxiosError ? getErrorMessage(err, 'Tải lên thất bại') : err.message;
      }
      if (i % 10 === 9) onChanged();
    }
    onChanged();
    setStatus(failed ? { text: `Đã thêm ${files.length - failed} mục, ${failed} mục lỗi. ${reason}`, error: true } : { text: `Đã thêm ${files.length} ảnh, video` });
  };

  return (
    <>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden onChange={pick} />
      <button type="button" className="he-btn" disabled={busy} onClick={() => ref.current?.click()}><ImagePlus aria-hidden="true" />{busy ? `Đang tải ${status.done + 1}/${status.total}${status.percent === undefined ? '' : ` (${status.percent}%)`}` : 'Thêm ảnh, video từ máy'}</button>
      {status?.text && <p className={status.error ? 'ga-status is-error' : 'ga-status'} role="status">{status.text}</p>}
    </>
  );
}

const FILTERS = [['all', 'Tất cả'], ['photo', 'Ảnh'], ['video', 'Video']];

/** Toàn bộ ảnh và video, cuộn tới đâu hiện tới đó. Viewer: khung xem lớn của trang chủ */
export function Library({ title, items, Panel, Viewer, onChanged, onClose }) {
  const isAdmin = !!useContext(EditContext);
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(STEP);
  const [viewing, setViewing] = useState(null);
  const endRef = useRef(null);
  const scrollRef = useRef(null);
  const count = { all: items.length, video: items.filter((x) => x.video).length };
  count.photo = count.all - count.video;
  const rows = filter === 'all' ? items : items.filter((x) => !!x.video === (filter === 'video'));
  const hasMore = limit < rows.length;

  useEffect(() => {
    if (!hasMore) return undefined;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimit((n) => n + STEP); }, { root: scrollRef.current, rootMargin: '400px' });
    io.observe(endRef.current);
    return () => io.disconnect();
  }, [hasMore, limit]);

  return (
    <Panel label={title} onClose={onClose} className="fy-finder ga-library">
      <div className="ga-head">
        <h2>{title}</h2>
        <div className="ga-tools">
          <div className="fy-days" role="group" aria-label="Lọc ảnh và video">
            {FILTERS.map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setLimit(STEP); scrollRef.current.scrollTo(0, 0); }}>{label} ({count[key]})</button>)}
          </div>
          {isAdmin && <><UploadFiles onChanged={onChanged} /><EditBtn kind="add" label="Dán link video" action={{ type: 'video' }} /></>}
        </div>
      </div>
      <div className="ga-scroll" ref={scrollRef}>
        {rows.length ? (
          <div className="ga-grid">{rows.slice(0, limit).map((item, i) => <Tile key={item.key} item={item} onOpen={() => setViewing(i)} />)}</div>
        ) : <p className="ga-empty">{filter === 'video' ? 'Chưa có video nào.' : 'Chưa có ảnh nào.'}</p>}
        {hasMore && <div ref={endRef} className="ga-end">Đang hiện thêm...</div>}
      </div>
      {viewing !== null && rows[viewing] && <Viewer items={rows} start={viewing} onClose={() => setViewing(null)} />}
    </Panel>
  );
}
