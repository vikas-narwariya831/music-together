import React from 'react';
import TruckArt from './TruckArt';

// Fixed "random" numbers, so nothing jumps around on re-render
const noise = (i, salt) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const many = (count, make) => Array.from({ length: count }, (_, i) => make(i));

/* Particles: [how many, movement, glyph, seconds to cross] */
const PARTICLES = {
  rain: [110, 'fall', '', 1],
  snow: [70, 'fall', '', 11],
  petals: [32, 'fall', '❀', 12],
  leaves: [26, 'fall', '🍂', 11],
  confetti: [60, 'fall', '', 6],
  hearts: [26, 'rise', '♥', 10],
  notes: [26, 'rise', '♪', 9],
  bubbles: [38, 'rise', '', 11],
  embers: [55, 'rise', '', 6],
  lanterns: [16, 'rise', '🏮', 24],
  fireflies: [35, 'drift', '', 7],
  dust: [55, 'drift', '', 9],
};

function Particles({ kind }) {
  const [count, move, glyph, seconds] = PARTICLES[kind];
  return many(count, (i) => {
    const duration = seconds * (0.7 + noise(i, 2) * 0.6);
    return (
      <span
        key={i}
        className={`mood-bit mood-${move} mood-${kind}`}
        style={{
          left: `${noise(i, 1) * 100}%`,
          top: move === 'drift' ? `${noise(i, 3) * 85}%` : undefined,
          animationDuration: `${duration}s`,
          animationDelay: `${-noise(i, 4) * duration}s`,
          scale: String(0.6 + noise(i, 5) * 0.8),
          '--hue': Math.round(noise(i, 6) * 360),
        }}
      >
        {glyph}
      </span>
    );
  });
}

const Scenery = ({ children }) => (
  <svg viewBox="0 0 1600 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-[70%] w-full">
    {children}
  </svg>
);

function City() {
  return (
    <Scenery>
      {many(18, (b) => {
        const x = b * 90 - 10;
        const width = 66 + noise(b, 1) * 30;
        const height = 100 + noise(b, 2) * 230;
        return (
          <g key={b}>
            <rect x={x} y={400 - height} width={width} height={height} fill="#000" opacity={b % 2 ? 0.55 : 0.7} />
            {many(Math.floor(height / 28) * 3, (w) =>
              noise(w, b + 3) > 0.7 ? (
                <rect key={w} x={x + 10 + (w % 3) * ((width - 28) / 2)} y={412 - height + Math.floor(w / 3) * 28} width="8" height="12" fill="#ffd480" />
              ) : null
            )}
          </g>
        );
      })}
    </Scenery>
  );
}

const LAND = {
  city: City,
  hills: () => (
    <Scenery>
      <path d="M0 400V250Q220 90 470 240T980 200T1600 230V400Z" fill="#000" opacity="0.32" />
      <path d="M0 400V320Q300 200 640 320T1240 300T1600 330V400Z" fill="#000" opacity="0.55" />
    </Scenery>
  ),
  mountains: () => (
    <Scenery>
      <path d="M0 400L260 90L450 280L720 40L1010 300L1260 120L1600 350V400Z" fill="#000" opacity="0.4" />
      <path d="M205 156L260 90L318 148L282 138L256 158L236 140ZM655 105L720 40L790 112L748 100L718 124L690 100ZM1208 166L1260 120L1322 164L1286 156L1258 174L1236 156Z" fill="#fff" opacity="0.75" />
      <path d="M0 400V340Q400 270 800 345T1600 320V400Z" fill="#000" opacity="0.6" />
    </Scenery>
  ),
  forest: () => (
    <Scenery>
      <path d="M0 400V330Q500 290 900 340T1600 320V400Z" fill="#000" opacity="0.6" />
      {many(34, (i) => {
        const x = i * 49 + noise(i, 8) * 20;
        const h = 80 + noise(i, 9) * 130;
        return <path key={i} d={`M${x} ${350 - h}L${x + 38} 350H${x - 38}Z`} fill="#000" opacity={0.35 + (i % 3) * 0.15} />;
      })}
    </Scenery>
  ),
  desert: () => (
    <Scenery>
      <path d="M0 400V280Q300 170 700 300Q1100 190 1600 270V400Z" fill="#b5643a" />
      <path d="M0 400V350Q500 250 900 350Q1250 300 1600 345V400Z" fill="#7d3f26" />
    </Scenery>
  ),
  sea: () => (
    <div className="mood-sea">
      <div className="mood-waves" />
    </div>
  ),
  temple: () => (
    <Scenery>
      <g fill="#000" opacity="0.65">
        {[[300, 150], [800, 280], [1300, 170]].map(([x, h]) => (
          <g key={x}>
            <path d={`M${x - 90} 360Q${x - 80} ${360 - h * 0.7} ${x} ${360 - h}Q${x + 80} ${360 - h * 0.7} ${x + 90} 360Z`} />
            <path d={`M${x - 3} ${360 - h}v-50h6v50zM${x + 3} ${312 - h}l40 12-40 12z`} />
            <rect x={x - 140} y="330" width="280" height="70" />
          </g>
        ))}
        <rect y="360" width="1600" height="40" />
      </g>
    </Scenery>
  ),
  stage: () => (
    <>
      {many(6, (i) => (
        <span key={i} className="mood-beam" style={{ left: `${8 + i * 17}%`, animationDelay: `${-i * 0.7}s`, '--hue': i * 60 }} />
      ))}
      <Scenery>
        <g fill="#000" opacity="0.85">
          {many(46, (i) => <circle key={i} cx={i * 36} cy={355 + noise(i, 10) * 30} r={20 + noise(i, 11) * 8} />)}
          <rect y="370" width="1600" height="30" />
        </g>
      </Scenery>
    </>
  ),
  space: () => <span className="mood-planet" />,
  road: () => (
    <>
      <div className="mood-layer mood-far" />
      <div className="mood-layer mood-trees" />
      <div className="mood-road">
        <div className="mood-lane" />
      </div>
    </>
  ),
  none: () => null,
};

function Train() {
  return (
    <svg viewBox="0 0 640 200" className="block w-full overflow-visible">
      <g className="mood-bounce">
        {[0, 210].map((x) => (
          <g key={x}>
            <rect x={x} y="50" width="200" height="100" rx="12" fill="#1f5f9e" />
            <rect x={x} y="112" width="200" height="12" fill="#ffd23f" />
            {[18, 78, 138].map((w) => <rect key={w} x={x + w} y="66" width="44" height="34" rx="5" fill="#ffe9a8" />)}
          </g>
        ))}
        <path d="M420 40H560Q630 60 636 150H420Z" fill="#b3201f" />
        <rect x="440" y="58" width="60" height="42" rx="5" fill="#ffe9a8" />
        <rect x="522" y="12" width="30" height="34" fill="#2b2b30" />
      </g>
      {[40, 160, 250, 370, 460, 580].map((x) => (
        <g key={x} transform={`translate(${x} 164)`}>
          <g className="mood-wheel">
            <circle r="22" fill="#17171a" />
            <path d="M-14 0H14M0-14V14" stroke="#d9d9de" strokeWidth="4" />
          </g>
        </g>
      ))}
    </svg>
  );
}

const PROPS = {
  truck: () => <div className="mood-vehicle"><TruckArt /></div>,
  train: () => <div className="mood-vehicle"><Train /></div>,
  camel: () => <span className="mood-emoji mood-bounce" style={{ left: '44%', bottom: '9%' }}>🐪</span>,
  boat: () => <span className="mood-emoji mood-sway" style={{ left: '20%', bottom: '14%' }}>⛵</span>,
  chai: () => <span className="mood-emoji" style={{ right: '8%', bottom: '3%' }}>☕</span>,
  fire: () => <span className="mood-emoji mood-flicker" style={{ left: '46%', bottom: '4%' }}>🔥</span>,
  diya: () => <span className="mood-emoji mood-flicker" style={{ left: '46%', bottom: '4%' }}>🪔</span>,
};

/** Sky, scenery and objects for a theme. `children` (the visualizer) sits between scenery and weather */
export default function MoodScene({ theme, children }) {
  const Land = LAND[theme.land];
  const Prop = theme.prop && PROPS[theme.prop];
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(${theme.sky[0]}, ${theme.sky[1]} 55%, ${theme.sky[2]})` }}>
      <div aria-hidden="true">
        {theme.orb !== 'sun' && <div className="mood-stars" />}
        {theme.orb && <div className={`mood-orb mood-${theme.orb}`} />}
        <Land />
      </div>
      {children}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {Prop && <Prop />}
        {theme.particles && <Particles kind={theme.particles} />}
      </div>
    </div>
  );
}
