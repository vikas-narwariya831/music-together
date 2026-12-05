import React from 'react';
import './desert.css';

/* Order a camel lifts its feet: back, then front, on one side, then the other. [hip x, share of a stride, far side] */
const LEGS = [
  [74, 0.5, true],
  [164, 0.75, true],
  [62, 0, false],
  [152, 0.25, false],
];
const STRIDE = 2.2; // seconds

const Leg = ({ x, phase, far }) => (
  <g transform={`translate(${x} 110)`} stroke={far ? '#4a2116' : '#240d08'} strokeLinecap="round" fill="none">
    <g className="camel-thigh" style={{ animationDelay: `${(phase - 1) * STRIDE}s` }}>
      <path d="M0 0L2 38" strokeWidth="10" />
      <g transform="translate(2 38)">
        <g className="camel-shin" style={{ animationDelay: `${(phase - 1) * STRIDE}s` }}>
          <path d="M0 0L-1 36" strokeWidth="5.5" />
          <path d="M-3 37H7" strokeWidth="5" />
        </g>
      </g>
    </g>
  </g>
);

function Camel({ rider, className, style }) {
  return (
    <svg viewBox="0 0 240 192" className={`camel ${className}`} style={style}>
      {LEGS.filter(([, , far]) => far).map(([x, phase]) => <Leg key={x} x={x} phase={phase} far />)}
      <g className="camel-body" fill="#240d08">
        <path d="M44 98Q28 108 32 138" stroke="#240d08" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M42 112C34 94 42 80 62 76C76 72 84 44 104 42C122 40 132 66 146 76C158 84 170 84 178 70C186 54 186 38 197 32L200 22L206 31C216 30 222 37 233 44C238 51 233 57 225 55C216 54 210 52 205 55C198 64 198 86 185 101C176 113 164 119 150 119C122 129 84 129 63 120C52 119 45 119 42 112Z" />
        {/* warm light along the back, from the low sun */}
        <path d="M62 76C76 72 84 44 104 42C122 40 132 66 146 76C158 84 170 84 178 70C186 54 186 38 197 32" fill="none" stroke="#ffb066" strokeWidth="1.6" opacity="0.8" />
        {rider && (
          <>
            <path d="M82 58Q105 48 128 60L124 82Q104 90 86 80Z" fill="#5c1712" />
            <path d="M95 52Q93 24 106 20Q118 24 117 46L124 62L117 64L108 50Z" />
            <circle cx="108" cy="14" r="8" />
            <path d="M99 12Q108-1 118 10Q110 7 99 12ZM101 10L88 22L102 16Z" fill="#8a2a16" />
            <path d="M115 32L142 46L196 52" stroke="#240d08" strokeWidth="2.5" fill="none" />
          </>
        )}
      </g>
      {LEGS.filter(([, , far]) => !far).map(([x, phase]) => <Leg key={x} x={x} phase={phase} />)}
    </svg>
  );
}

/** Sunset desert with a caravan walking across it */
export default function Desert() {
  return (
    <div className="desert">
      <div className="desert-sun" />
      <div className="desert-dunes desert-far" />
      <div className="desert-dunes desert-mid" />
      <div className="desert-caravan">
        <Camel className="camel-third" />
        <Camel className="camel-second" style={{ '--offset': '-0.7s' }} />
        <Camel rider className="camel-lead" style={{ '--offset': '-1.3s' }} />
      </div>
      <div className="desert-dunes desert-near" />
      <div className="desert-sand" />
    </div>
  );
}
