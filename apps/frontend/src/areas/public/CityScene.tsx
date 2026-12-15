import { Recycle } from 'lucide-react';

function Tree({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}>
      <path
        d="M-5 -25C-54 -24 -40 -63 -31 -84C-25 -117 -20 -155 1 -155C23 -155 28 -113 34 -83C48 -42 33 -25 -5 -25Z"
        fill="var(--grove)"
      />
      <path
        d="M0 0V-114M0 -70L-20 -92M0 -50L22 -80"
        stroke="var(--pine)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}
export function CityScene() {
  return (
    <svg className="city-scene" viewBox="0 0 560 320" aria-hidden="true" focusable="false">
      <circle cx="320" cy="161" r="155" fill="var(--sky)" />
      <circle cx="390" cy="66" r="34" fill="var(--sun)" />
      <path
        fill="var(--surface)"
        d="M167 72q6-18 22-11c5-29 45-23 45 3q15-6 23 8zM366 104q6-18 20-12q17-37 42-5q15-5 18 9q18-5 25 8z"
      />
      <g stroke="var(--pine)" fill="none" strokeWidth="2.5" strokeLinecap="round">
        <path d="M275 45q8 0 12 7q4-7 12-7M307 31q6 0 9 5q3-5 9-5M109 91q7 0 11 6q4-6 11-6" />
      </g>
      {[
        [91, 145, 56],
        [146, 117, 48],
        [205, 138, 65],
        [272, 96, 47],
        [325, 78, 39],
        [365, 140, 63],
        [427, 119, 38],
      ].map(([x = 0, y = 0, w = 0], i) => (
        <g key={x}>
          <rect
            x={x}
            y={y}
            width={w}
            height={248 - y}
            rx="3"
            fill="var(--grove)"
            opacity={i % 2 ? 0.23 : 0.36}
          />
          {Array.from({ length: 6 }, (_, j) => (
            <rect
              key={j}
              x={x + 9 + (j % 2) * 13}
              y={y + 12 + Math.floor(j / 2) * 17}
              width="6"
              height="9"
              rx="1"
              fill="var(--surface)"
              opacity=".8"
            />
          ))}
        </g>
      ))}
      <path d="M20 269Q79 180 217 214T426 209Q517 185 545 269Z" fill="var(--sky)" />
      <Tree x={81} y={269} size={0.88} />
      <Tree x={134} y={269} size={1.2} />
      <Tree x={467} y={269} size={1.37} />
      <Tree x={516} y={269} size={0.7} />
      <path
        fill="var(--pine)"
        d="M33 269q-12-32 19-19q6-34 29-12q25-14 32 10q40-36 55 21zM396 269q5-30 28-27q35-36 54 6q34-21 36 10q31-21 32 11z"
      />
      <path stroke="var(--pine)" strokeWidth="3" strokeLinecap="round" d="M15 269H553" />
      <ellipse cx="289" cy="280" rx="168" ry="12" fill="var(--pine)" opacity=".15" />
      <path d="M155 167L204 132H433L390 167Z" fill="var(--pine)" />
      <path d="M155 167H390L352 281H192Z" fill="var(--bin)" />
      <path d="M390 167L433 132L398 254L352 281Z" fill="var(--pine)" />
      <path d="M147 161H392V176H147Z" fill="var(--grove)" />
      <path d="M392 161L440 126V141L392 176Z" fill="var(--bin)" />
      <path d="M147 161L197 126H440L429 135H201L163 161Z" fill="var(--grove)" />
      <path
        d="M180 183L208 271M365 183L337 271M217 183L231 271M328 183L314 271"
        fill="none"
        stroke="var(--pine)"
        strokeWidth="7"
        opacity=".5"
      />
      <g fill="var(--sun)">
        <path d="M161 165h18v7h-18zM363 165h18v7h-18zM391 190l22-16-4 14-22 16z" />
      </g>
      <g transform="translate(243 191) scale(2.5)">
        <Recycle style={{ width: 24, height: 24 }} strokeWidth={1.8} color="var(--paper)" />
      </g>
    </svg>
  );
}
