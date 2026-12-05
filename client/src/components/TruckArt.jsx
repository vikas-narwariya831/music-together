import React from 'react';

const Wheel = ({ x }) => (
  <g transform={`translate(${x} 252)`}>
    <g className="mood-wheel">
      <circle r="36" fill="#17171a" />
      <circle r="20" fill="#d9d9de" />
      <path d="M-20 0H20M0-20V20M-14-14L14 14M-14 14L14-14" stroke="#7a7a82" strokeWidth="3" />
      <circle r="7" fill="#c0392b" />
    </g>
  </g>
);

/** Hand-drawn Indian highway truck, facing right */
export default function TruckArt() {
  return (
    <svg viewBox="0 0 640 292" className="block w-full overflow-visible" textAnchor="middle" fontWeight="800">
      <g className="mood-bounce">
        <rect x="30" y="218" width="570" height="20" rx="4" fill="#2b2b30" />
        <path d="M20 46 Q230 18 440 46 V222 H20 Z" fill="#e8710a" />
        <rect x="32" y="62" width="396" height="148" rx="6" fill="#1f7a4d" stroke="#ffd23f" strokeWidth="6" />
        <rect x="46" y="76" width="368" height="40" rx="4" fill="#ffd23f" />
        <text x="230" y="105" fontSize="28" fill="#b3201f">HORN OK PLEASE</text>
        {[84, 376].map((x) => (
          <g key={x}>
            <circle cx={x} cy="154" r="24" fill="#ff5d8f" stroke="#fff" strokeWidth="3" />
            <circle cx={x} cy="154" r="9" fill="#ffd23f" />
          </g>
        ))}
        <text x="230" y="152" fontSize="23" fill="#fff">बुरी नज़र वाले</text>
        <text x="230" y="184" fontSize="23" fill="#fff">तेरा मुँह काला</text>
        {Array.from({ length: 18 }, (_, i) => (
          <path key={i} d={`M${34 + i * 22} 211 l11 14 11-14z`} fill={i % 2 ? '#ffd23f' : '#b3201f'} />
        ))}
        <path d="M444 70 H556 Q580 72 590 96 L612 160 Q620 168 620 182 V226 H444 Z" fill="#c8232c" />
        <path d="M440 56 H566 L576 74 H440 Z" fill="#ffd23f" />
        <text x="506" y="70" fontSize="13" fill="#b3201f">भारत की शान</text>
        <path d="M458 86 H550 Q566 88 572 102 L590 150 H458 Z" fill="#bfe6ff" />
        <circle cx="530" cy="120" r="14" fill="#7a4b2a" />
        <path d="M508 150 Q512 132 530 134 Q550 134 552 150 Z" fill="#274690" />
        <path d="M516 112 Q530 96 546 112 Z" fill="#ff8c1a" />
        <rect x="458" y="164" width="104" height="46" rx="6" fill="none" stroke="#ffd23f" strokeWidth="4" />
        <text x="510" y="194" fontSize="18" fill="#fff">INDIA</text>
        <circle cx="607" cy="194" r="10" fill="#fff6b0" />
        <rect x="590" y="218" width="40" height="18" rx="4" fill="#d9d9de" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={446 + i * 11} cy={80 + Math.sin((i / 11) * Math.PI) * 14} r="5.5" fill={i % 2 ? '#ffb100' : '#ff6a00'} />
        ))}
      </g>
      <Wheel x={104} />
      <Wheel x={184} />
      <Wheel x={530} />
    </svg>
  );
}
