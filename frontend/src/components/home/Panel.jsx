import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/** Khung nổi dùng chung; dùng thẻ dialog nên Esc để đóng */
export default function Panel({ label, onClose, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className={`fy-panel ${className}`} aria-label={label} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="fy-panel-body">
        <button type="button" className="fy-close" onClick={() => ref.current.close()} aria-label="Đóng"><X /></button>
        {children}
      </div>
    </dialog>
  );
}

/** Xem lớn ảnh và video; bấm mũi tên trên bàn phím để chuyển */
export function ImageViewer({ items, start = 0, onClose }) {
  const [i, setI] = useState(start);
  const go = (step) => setI((v) => (v + step + items.length) % items.length);
  return (
    <Panel label="Xem ảnh" onClose={onClose} className="fy-viewer">
      <div onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}>
        {items[i].video?.file ? (
          <video key={items[i].key} src={items[i].video.file} poster={items[i].video.thumb} controls autoPlay playsInline />
        ) : items[i].video ? (
          <iframe key={items[i].key} className={items[i].video.tall ? 'is-tall' : ''} src={items[i].video.embed} title={items[i].caption || `Video ${items[i].video.name}`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : <img src={items[i].src} alt={items[i].caption || 'Hoạt động tại FYFA'} />}
        <div className="fy-viewer-bar">
          <p>{items[i].caption}</p>
          {items.length > 1 && <span>{i + 1} / {items.length}</span>}
          {items.length > 1 && (
            <>
              <button type="button" className="fy-arrow" onClick={() => go(-1)} aria-label="Ảnh trước"><ChevronLeft /></button>
              <button type="button" className="fy-arrow" onClick={() => go(1)} aria-label="Ảnh sau"><ChevronRight /></button>
            </>
          )}
        </div>
      </div>
    </Panel>
  );
}
