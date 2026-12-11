import { useEffect, useRef } from 'react';

// Vị trí viên trên màn hình lúc rời trang, để trang sau (Trang chủ ↔ Cửa hàng) trượt tiếp từ đó.
let lastLeft = null;
let lastWidth = null;

/**
 * Một viên chỉ mục duy nhất dưới menu chính:
 * - Đứng yên: viên đỏ đặc dưới mục đang đứng, chữ trắng.
 * - Nhấn giữ / kéo: viên thành kính trong, phồng lên, đi theo con trỏ, giãn theo tốc độ.
 * - Thả ra: hút vào mục gần nhất, nảy nhẹ, đặc lại thành đỏ.
 * - Trang chủ: tự trượt theo mục đang cuộn tới.
 * Chỉ chạy khi menu nằm ngang; menu thả xuống trên màn hình hẹp giữ nguyên.
 */
export default function useLiquidGlass(navRef, activeHref) {
  const glassRef = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    const nav = navRef.current;
    const glass = glassRef.current;
    if (!nav || !glass) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const K = 420; // độ cứng lò xo
    const C = 28; // độ hãm (dưới mức tới hạn ≈ 41 nên có nảy nhẹ)
    const s = {
      x: 0, w: 0, vx: 0, vw: 0, tx: 0, tw: 0, y: 0, h: 0,
      p: 0, vp: 0, tp: 0,
      shown: false, pressed: false, moved: false, startX: 0,
      sel: null, lit: null, downLink: null, raf: 0, last: 0, lockUntil: 0,
    };

    const horizontal = () => getComputedStyle(nav).position !== 'absolute';
    const links = () => [...nav.querySelectorAll(':scope > a')].filter((a) => a.offsetWidth > 0);
    const linkAt = (clientX) => {
      const left = nav.getBoundingClientRect().left;
      let best = null; let dist = Infinity;
      for (const a of links()) {
        const d = Math.abs(left + a.offsetLeft + a.offsetWidth / 2 - clientX);
        if (d < dist) { dist = d; best = a; }
      }
      return best;
    };

    // Chữ trắng chỉ khi viên đỏ đã phủ phần lớn mục đó (không có cảnh chữ trắng trên nền trắng).
    const light = () => {
      let hit = null;
      if (s.shown && !s.pressed && s.p < 0.35) {
        for (const a of links()) {
          const over = Math.min(s.x + s.w, a.offsetLeft + a.offsetWidth) - Math.max(s.x, a.offsetLeft);
          if (over / a.offsetWidth > 0.6) { hit = a; break; }
        }
      }
      if (hit === s.lit) return;
      s.lit?.classList.remove('is-glass');
      hit?.classList.add('is-glass');
      s.lit = hit;
    };

    const draw = () => {
      const stretch = Math.min(Math.abs(s.vx) / 2600, 0.22);
      const sx = 1 + 0.08 * s.p + stretch;
      const sy = 1 + 0.14 * s.p - stretch * 0.45;
      glass.style.width = `${s.w}px`;
      glass.style.height = `${s.h}px`;
      glass.style.transform = `translate3d(${s.x}px, ${s.y}px, 0) scale(${sx}, ${sy})`;
      glass.classList.toggle('is-pressed', s.pressed);
      light();
    };

    const tick = (now) => {
      const dt = Math.min((now - (s.last || now)) / 1000, 1 / 30) || 1 / 60;
      s.last = now;
      const step = (pos, vel, target) => {
        const v = s[vel] + (K * (s[target] - s[pos]) - C * s[vel]) * dt;
        s[vel] = v; s[pos] += v * dt;
      };
      step('x', 'vx', 'tx');
      step('w', 'vw', 'tw');
      step('p', 'vp', 'tp');
      const still = Math.abs(s.vx) < 2 && Math.abs(s.vw) < 2 && Math.abs(s.vp) < 0.01
        && Math.abs(s.tx - s.x) < 0.3 && Math.abs(s.tw - s.w) < 0.3 && Math.abs(s.tp - s.p) < 0.005;
      if (still && !s.pressed) {
        s.x = s.tx; s.w = s.tw; s.p = s.tp; s.vx = s.vw = s.vp = 0;
        draw(); s.raf = 0; s.last = 0;
        return;
      }
      draw();
      s.raf = requestAnimationFrame(tick);
    };
    const run = () => {
      if (reduce.matches) { s.x = s.tx; s.w = s.tw; s.p = s.tp; s.vx = s.vw = s.vp = 0; draw(); return; }
      if (!s.raf) s.raf = requestAnimationFrame(tick);
    };

    const appear = () => {
      if (s.shown) return;
      s.shown = true;
      glass.classList.add('is-shown');
    };
    const select = (a, instant = false) => {
      s.sel = a || null;
      if (!a) { s.shown = false; glass.classList.remove('is-shown'); draw(); return; }
      s.tx = a.offsetLeft; s.tw = a.offsetWidth; s.y = a.offsetTop; s.h = a.offsetHeight;
      if (!s.shown || instant) { s.x = s.tx; s.w = s.tw; s.vx = s.vw = 0; }
      appear();
      if (instant) draw(); else run();
    };
    const follow = (clientX) => {
      const all = links();
      if (!all.length) return;
      const near = linkAt(clientX);
      const left = nav.getBoundingClientRect().left;
      const min = all[0].offsetLeft;
      const max = all[all.length - 1].offsetLeft + all[all.length - 1].offsetWidth;
      s.tw = near.offsetWidth; s.y = near.offsetTop; s.h = near.offsetHeight;
      s.tx = Math.max(min, Math.min(max - s.tw, clientX - left - s.tw / 2));
      if (!s.shown) { s.x = s.tx; s.w = s.tw; appear(); }
    };

    // ---- Theo mục đang cuộn tới (chỉ các mục "#..." trong cùng trang) ----
    const spyLinks = () => links().filter((a) => a.getAttribute('href')?.startsWith('#'));
    const spy = () => {
      if (!horizontal() || s.pressed || performance.now() < s.lockUntil) return;
      const list = spyLinks();
      if (!list.length) return;
      const headBottom = nav.closest('header')?.getBoundingClientRect().bottom ?? 0;
      const line = headBottom + window.innerHeight * 0.3;
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      let pick = null; let bestTop = -Infinity;
      for (const a of list) {
        const id = a.getAttribute('href').slice(1);
        if (id === 'top') continue;
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        if (top <= line && top > bestTop) { bestTop = top; pick = a; }
      }
      if (atEnd) pick = list[list.length - 1];
      if (window.scrollY < 40) pick = null;
      if (!pick) pick = list.find((a) => a.getAttribute('href') === '#top') || null;
      if (pick && pick !== s.sel) select(pick);
    };
    let spyRaf = 0;
    const onScroll = () => {
      if (!spyRaf) spyRaf = requestAnimationFrame(() => { spyRaf = 0; spy(); });
      // Đang cuộn mượt sau khi bấm: giữ khoá tới khi cuộn dừng hẳn.
      if (s.lockUntil > performance.now()) s.lockUntil = performance.now() + 180;
    };
    const lock = () => { s.lockUntil = performance.now() + 900; };

    // ---- Nhấn, kéo, thả ----
    const onDown = (e) => {
      if (e.button !== 0 || !horizontal()) return;
      const a = e.target.closest('a');
      if (!a || a.parentElement !== nav) return;
      s.pressed = true; s.moved = false; s.startX = e.clientX; s.downLink = a; s.tp = 1;
      follow(e.clientX);
      run();
    };
    const onMove = (e) => {
      if (!s.pressed) return;
      if (Math.abs(e.clientX - s.startX) > 6) s.moved = true;
      follow(e.clientX);
      run();
    };
    const onUp = (e) => {
      if (!s.pressed) return;
      s.pressed = false; s.tp = 0;
      const target = s.moved ? linkAt(e.clientX) : s.downLink;
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('a');
      lock();
      select(target);
      // Kéo sang mục khác rồi thả: trình duyệt không tự bấm, nên bấm hộ để chuyển mục.
      if (target && s.moved && under !== s.downLink) target.click();
    };
    const onCancel = () => {
      if (!s.pressed) return;
      s.pressed = false; s.tp = 0;
      select(s.sel);
    };
    const onClick = (e) => {
      const a = e.target.closest('a');
      if (!a || a.parentElement !== nav || !horizontal()) return;
      lock();
      if (a !== s.sel) select(a);
      const r = glass.getBoundingClientRect();
      lastLeft = r.left; lastWidth = r.width;
    };
    const noDrag = (e) => { if (e.target.closest('a')) e.preventDefault(); };

    // ---- Màn hình đổi cỡ: bật/tắt theo kiểu menu, đặt lại vị trí ----
    const sync = () => {
      const on = horizontal();
      nav.classList.toggle('has-glass', on);
      if (on && s.sel) select(s.sel, true);
      if (on && !s.sel) spy();
      if (!on) { s.lit?.classList.remove('is-glass'); s.lit = null; }
    };

    nav.addEventListener('pointerdown', onDown);
    nav.addEventListener('click', onClick);
    nav.addEventListener('dragstart', noDrag);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(nav);
    document.fonts?.ready.then(sync);
    nav.classList.toggle('has-glass', horizontal());

    api.current = {
      links,
      spyOn: () => spyLinks().length > 0,
      spy,
      // Vào trang mới: trượt từ chỗ viên đứng ở trang trước (nếu có) tới mục của trang này.
      enter: (a) => {
        if (!a) return;
        if (lastLeft != null && horizontal() && !reduce.matches) {
          const left = nav.getBoundingClientRect().left;
          select(a, true);
          s.x = lastLeft - left; s.w = lastWidth;
          draw();
          run();
        } else {
          select(a, true);
        }
      },
    };
    return () => {
      const r = glass.getBoundingClientRect();
      if (s.shown && r.width) { lastLeft = r.left; lastWidth = r.width; }
      cancelAnimationFrame(s.raf);
      cancelAnimationFrame(spyRaf);
      ro.disconnect();
      nav.removeEventListener('pointerdown', onDown);
      nav.removeEventListener('click', onClick);
      nav.removeEventListener('dragstart', noDrag);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('scroll', onScroll);
      nav.classList.remove('has-glass');
      s.lit?.classList.remove('is-glass');
      api.current = null;
    };
  }, [navRef]);

  // Mục đang đứng: trang có mục "#..." thì theo cuộn trang (và #hash trên địa chỉ); trang khác theo prop active.
  useEffect(() => {
    const a = api.current;
    if (!a) return;
    const all = a.links();
    const byHref = (h) => all.find((el) => el.getAttribute('href') === h);
    if (a.spyOn()) {
      const fromHash = window.location.hash && byHref(window.location.hash);
      a.enter(fromHash || byHref(activeHref) || all[0]);
      requestAnimationFrame(() => a.spy());
    } else {
      a.enter(byHref(activeHref));
    }
  }, [activeHref]);

  return glassRef;
}
