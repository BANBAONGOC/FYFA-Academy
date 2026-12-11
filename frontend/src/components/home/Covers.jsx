import React, { useEffect, useRef, useState } from 'react';
import SmartPhoto from './SmartPhoto.jsx';

const SLIDE_MS = 5000;
const SETTLE_MS = 700;

/**
 * Ảnh bìa: nhiều ảnh thì cứ 5 giây trượt từ phải sang trái; vuốt / kéo hoặc bấm chấm tròn để tự chuyển.
 * move = { to, dir, phase, dx }: ảnh "to" đang vào từ bên phải (dir = 1) hoặc bên trái (dir = -1).
 * focus = { [ảnh]: 0–100 }: tự đặt vị trí dọc cho ảnh mà máy căn chưa đúng.
 * phase: drag (theo tay) → go (trượt nốt) hoặc back (trả về chỗ cũ); ready: đặt ảnh sau vào chỗ trước khi trượt.
 */
export default function Covers({ slides, low, focus, label = 'Ảnh bìa', paused, onReady }) {
  const [index, setIndex] = useState(0);
  const [move, setMove] = useState(null);
  const startX = useRef(null);
  const ref = useRef(null);
  const count = slides.length;
  const now = index % count; // Admin vừa xóa bớt ảnh thì không bị lệch
  const near = (dir) => (now + dir + count) % count;

  useEffect(() => { // tự chuyển
    if (count < 2 || paused || move) return undefined;
    const t = setTimeout(() => setMove({ to: near(1), dir: 1, phase: 'ready' }), SLIDE_MS);
    return () => clearTimeout(t);
  }, [count, paused, move, now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (move?.phase === 'ready') {
      ref.current.getBoundingClientRect(); // để trình duyệt nhận vị trí ban đầu rồi mới trượt
      setMove((m) => ({ ...m, phase: 'go' }));
    }
    if (move?.phase !== 'go' && move?.phase !== 'back') return undefined;
    const t = setTimeout(() => {
      if (move.phase === 'go') setIndex(move.to);
      setMove(null);
    }, SETTLE_MS);
    return () => clearTimeout(t);
  }, [move]);

  const down = (e) => {
    if (count < 2 || move || e.button > 0) return;
    startX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    const dir = dx < 0 ? 1 : -1;
    setMove({ to: near(dir), dir, phase: 'drag', dx });
  };
  const drop = (e) => {
    if (startX.current === null) return;
    const far = Math.abs(e.clientX - startX.current) > Math.min(90, ref.current.clientWidth * 0.15);
    startX.current = null;
    setMove((m) => m && { ...m, phase: far && e.type === 'pointerup' ? 'go' : 'back' });
  };

  const styleOf = (i) => {
    const isNow = i === now;
    if (!isNow && i !== move?.to) return { visibility: 'hidden' };
    const shift = move?.phase === 'go' ? `${-move.dir * 100}%` : move?.phase === 'drag' ? `${move.dx}px` : '0px';
    return {
      transform: `translateX(calc(${isNow ? 0 : move.dir * 100}% + ${shift}))`,
      transition: move?.phase === 'go' || move?.phase === 'back' ? `transform ${SETTLE_MS}ms cubic-bezier(.4, 0, .2, 1)` : 'none',
    };
  };

  return (
    <div ref={ref} className={`fy-covers ${count > 1 ? 'is-many' : ''}`} onPointerDown={down} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop}>
      {slides.map((src, i) => <SmartPhoto low={low} focus={focus?.[src]} key={src} src={src} style={styleOf(i)} onReady={i === now ? onReady : undefined} />)}
      {count > 1 && !paused && (
        <div className="fy-dots" role="group" aria-label={label} onPointerDown={(e) => e.stopPropagation()}>
          {slides.map((src, i) => <button type="button" key={src} aria-label={`${label} ${i + 1}`} aria-current={i === (move?.phase === 'go' ? move.to : now) || undefined} onClick={() => { if (!move && i !== now) setMove({ to: i, dir: i > now ? 1 : -1, phase: 'ready' }); }} />)}
        </div>
      )}
    </div>
  );
}
