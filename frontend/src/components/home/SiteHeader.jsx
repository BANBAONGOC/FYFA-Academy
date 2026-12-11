import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Phone, UserRound, X } from 'lucide-react';
import { telHref } from '../../api/homeApi';
import Brand from '../common/Brand.jsx';
import { CartButton } from './Shop.jsx';
import useLiquidGlass from './useLiquidGlass.js';
import './liquidNav.css';
import './headerGlass.css';

/**
 * Thanh menu trắng ngang trang, đi theo khi cuộn. Dùng cho trang chủ và trang Cửa hàng.
 * links: [[href, nhãn]] — "#..." là mục trong cùng trang, "/..." là trang khác. active: href của mục đang đứng.
 * cart: { count, open } để hiện nút giỏ hàng; null thì ẩn.
 * overlay: đầu trang trong suốt đè lên ảnh bìa khi ở đỉnh trang, cuộn xuống thì thành kính trắng.
 */
export default function SiteHeader({ links, active, account, hotline, button, buttonHref = '#lien-he', logoHref = '#top', cart, overlay = false }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);
  const glassRef = useLiquidGlass(navRef, active);
  const [atTop, setAtTop] = useState(overlay);
  useEffect(() => {
    if (!overlay) return undefined;
    const check = () => setAtTop(window.scrollY < 12);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, [overlay]);
  const headCls = ['fy-header', overlay && 'is-overlay', overlay && atTop && !open && 'is-over'].filter(Boolean).join(' ');
  const close = () => setOpen(false);
  const item = ([href, label]) => {
    const cls = [['#danh-gia', '#thong-bao'].includes(href) && 'fy-nav-more', href === active && 'is-active'].filter(Boolean).join(' ') || undefined;
    const current = href === active ? 'page' : undefined;
    return href.startsWith('/')
      ? <Link key={href} to={href} className={cls} aria-current={current} onClick={close}>{label}</Link>
      : <a key={href} href={href} className={cls} aria-current={current} onClick={close}>{label}</a>;
  };
  const Logo = logoHref.startsWith('/') ? Link : 'a';
  return (
    <header className={headCls}>
      <Logo {...(logoHref.startsWith('/') ? { to: logoHref } : { href: logoHref })} className="fy-logo" aria-label="FYFA, về trang chủ"><Brand /></Logo>
      <nav ref={navRef} id="fy-nav" className={open ? 'is-open' : ''} aria-label="Menu chính">
        <span ref={glassRef} className="fy-nav-glass" aria-hidden="true" />
        {links.map(item)}
        <Link to={account.to} className="fy-nav-more fy-nav-account">{account.label}</Link>
      </nav>
      <a href={telHref(hotline)} className="fy-header-phone" aria-label={`Gọi ${hotline}`} title={`Gọi ${hotline}`}><Phone aria-hidden="true" /><span>{hotline}</span></a>
      {cart && <CartButton count={cart.count} onClick={cart.open} />}
      <Link to={account.to} className="fy-header-account"><UserRound aria-hidden="true" />{account.label}</Link>
      <button type="button" className="fy-menu" aria-expanded={open} aria-controls="fy-nav" aria-label={open ? 'Đóng menu' : 'Mở menu'} onClick={() => setOpen((v) => !v)}>{open ? <X /> : <Menu />}</button>
    </header>
  );
}
