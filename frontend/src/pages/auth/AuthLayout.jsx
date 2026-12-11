import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, Eye, EyeOff, House, Phone, Star, Trophy, Users } from 'lucide-react';
import homeApi, { DEFAULT_HOTLINE, telHref } from '../../api/homeApi';
import Brand from '../../components/common/Brand.jsx';
import photo from '../../assets/anh/cup-nhi.jpg';
import ball from '../../assets/anh/bong-lua.png';
import './auth.css';

const FEATURES = [
  { icon: Trophy, text: ['Phát triển', 'toàn diện'] },
  { icon: Users, text: ['Đồng hành', 'chuyên nghiệp'] },
  { icon: Star, text: ['Vươn tới', 'ước mơ'] },
];

/**
 * Ô nhập có biểu tượng bên trái, chữ gợi ý bên trong và lỗi bên dưới.
 * Nhãn vẫn có cho trình đọc màn hình nhưng ẩn đi, giống thiết kế.
 * type="password" có nút hiện / ẩn; có options thì là ô chọn.
 */
export function AuthField({ label, icon: Icon, error, type = 'text', options, placeholder, ...input }) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const common = { id: input.name, 'aria-invalid': !!error, 'aria-describedby': error ? `${input.name}-error` : undefined, ...input };
  return (
    <div className="au-field">
      <label htmlFor={input.name} className="au-sr">{label}</label>
      <div className={error ? 'has-error' : ''}>
        <Icon aria-hidden="true" />
        {options ? (
          <>
            <select {...common} className={input.value ? '' : 'is-empty'}>
              <option value="">{placeholder || label}</option>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            <ChevronDown className="au-caret" aria-hidden="true" />
          </>
        ) : <input type={isPassword && show ? 'text' : type} placeholder={placeholder || label} {...common} />}
        {isPassword && (
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>{show ? <Eye /> : <EyeOff />}</button>
        )}
      </div>
      {error && <p id={`${input.name}-error`}>{error}</p>}
    </div>
  );
}

export function AuthSubmit({ loading, loadingText, children }) {
  return (
    <button type="submit" className="au-submit" disabled={loading}>
      {loading ? loadingText : <>{children}<span className="au-arrow"><ArrowRight aria-hidden="true" /></span></>}
    </button>
  );
}

/**
 * Khung chung của trang Đăng nhập và Đăng ký.
 * title là node, phần cần tô đỏ bọc trong <em>. onInfo nhận dữ liệu trang chủ (hotline, danh sách sân).
 */
export default function AuthLayout({ title, welcome, intro, wide, onInfo, children }) {
  const [hotline, setHotline] = useState(DEFAULT_HOTLINE);
  useEffect(() => {
    let alive = true;
    homeApi.get().then((d) => {
      if (!alive) return;
      if (d.hotline) setHotline(d.hotline);
      onInfo?.(d);
    }).catch(() => {});
    return () => { alive = false; };
  }, [onInfo]);

  // Khóa cuộn cả trang khi đang ở Đăng nhập / Đăng ký (máy tính); rời trang thì trả lại như cũ
  useEffect(() => {
    document.documentElement.classList.add('au-lock');
    return () => document.documentElement.classList.remove('au-lock');
  }, []);

  return (
    <div className={`au ${wide ? 'is-wide' : ''}`}>
      <div className="au-bg" aria-hidden="true"><img src={photo} alt="" /></div>
      <span className="au-swoosh" aria-hidden="true" />

      <header className="au-top">
        <Link to="/" aria-label="FYFA, về trang chủ"><Brand /></Link>
        <Link to="/" className="au-home"><House aria-hidden="true" />Về trang chủ</Link>
      </header>

      <aside className="au-hero">
        <div>
          <h2>Ươm mầm<br /><em>tài năng</em> bóng đá</h2>
          <p>Cùng FYFA kiến tạo thế hệ cầu thủ nhí với đam mê và bản lĩnh!</p>
        </div>
        <ul>
          {FEATURES.map(({ icon: Icon, text }) => (
            <li key={text[1]}><span><Icon aria-hidden="true" /></span><p>{text[0]}<br />{text[1]}</p></li>
          ))}
        </ul>
      </aside>

      <main className="au-card">
        <img className="au-watermark" src={ball} alt="" aria-hidden="true" />
        <div className="au-head">
          <Brand />
          <h1>{title}</h1>
          {welcome && <p className="au-welcome">{welcome}</p>}
          {intro && <p className="au-intro">{intro}</p>}
        </div>
        {children}
        <a className="au-hotline" href={telHref(hotline)}><Phone aria-hidden="true" /><span>Cần giúp đỡ?</span> Gọi {hotline}</a>
      </main>
    </div>
  );
}

/** Hotline hiện tại, cho trang con cần dùng (vd. Quên mật khẩu) */
export { DEFAULT_HOTLINE, telHref };
