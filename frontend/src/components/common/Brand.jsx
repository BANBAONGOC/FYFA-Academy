import React from 'react';
import ball from '../../assets/anh/bong-lua.png';

/** Chữ FYFA vẽ theo poster của trung tâm; màu theo chữ xung quanh */
export function Wordmark(props) {
  return (
    <svg viewBox="88 44 1224 303" fill="currentColor" role="img" aria-label="FYFA" {...props}>
      <path d="M188 45h242l16 15-26 65H272l-17 47h138l-23 68H234l-29 106H90zM452 45h126l20 105 70-90-6-15h121L633 240l-26 106H488l34-106zM812 45h248l15 15-25 65H902l-17 47h145l-25 68H862l-27 106H718z" />
      <path fillRule="evenodd" d="M1100 45h208l2 301h-105v-54h-103l-32 54h-98l153-271zm106 80-61 97h61z" />
    </svg>
  );
}

/** Logo ngang: quả bóng lửa và chữ FYFA. Chỉnh cỡ bằng font-size. */
export default function Brand({ className = '' }) {
  return (
    <span className={`brand ${className}`}>
      <img src={ball} alt="" />
      <span><Wordmark /><small>Fire Young Football Academy</small></span>
    </span>
  );
}
