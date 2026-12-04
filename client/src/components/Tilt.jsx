import React from 'react';
import { cx } from '../lib/utils';

/** Button that leans towards the pointer. Touch and reduced-motion users get a flat card */
export default function Tilt({ className, style, children, strength = 10, ...props }) {
  const move = (e) => {
    if (e.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    el.style.setProperty('--rx', `${(0.5 - y) * strength}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * strength}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  };
  const reset = (e) => {
    e.currentTarget.style.setProperty('--rx', '0deg');
    e.currentTarget.style.setProperty('--ry', '0deg');
  };

  return (
    <button type="button" onPointerMove={move} onPointerLeave={reset} style={style} className={cx('tilt relative', className)} {...props}>
      {children}
    </button>
  );
}
