import { useId } from "react";
export function Botanical({ small = false }: { small?: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const grad = (s: string) => "url(#" + id + s + ")";
  return (
    <svg
      className={small ? "mini-plant" : "garden-art"}
      viewBox="0 0 480 470"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        {(
          [
            ["pot", "#ffd8bd", "#ef9374"],
            ["jade", "#3a9177", "#145658"],
            ["green", "#a0d891", "#418c6d"],
            ["teal", "#71cda8", "#246966"],
          ] as const
        ).map(([k, l, r]) => (
          <linearGradient key={k} id={id + k} x1="0%" y1="0%" x2="95%" y2="70%">
            <stop stopColor={l} />
            <stop offset="1" stopColor={r} />
          </linearGradient>
        ))}
      </defs>
      {!small && (
        <>
          <circle cx="233" cy="237" r="198" fill="var(--tint)" />
          <circle
            cx="233"
            cy="237"
            r="214"
            stroke="var(--accent)"
            strokeOpacity=".27"
            strokeDasharray="2 9"
            strokeWidth="2"
          />
          <circle cx="348" cy="101" r="48" fill="var(--sun)" />
          {[
            [78, 136, 1],
            [393, 211, 0.8],
            [323, 47, 0.55],
            [106, 311, 0.52],
            [415, 291, 1.1],
            [153, 67, 0.6],
          ].map(([x, y, r]) => (
            <path
              key={x}
              d="M0 -15 Q1 -1 12 0 Q1 1 0 15 Q-1 1 -12 0 Q-1 -1 0 -15"
              transform={`translate(${x} ${y}) scale(${r})`}
              fill="var(--accent)"
            />
          ))}
        </>
      )}
      <ellipse
        cx="241"
        cy="424"
        rx="123"
        ry="15"
        fill="#193333"
        opacity=".13"
      />
      {(
        [
          [230, 324, 198, 172, -23, 1.02, "teal"],
          [237, 335, 283, 177, 34, 1.05, "jade"],
          [228, 330, 166, 219, -66, 0.97, "green"],
          [245, 334, 314, 244, 64, 0.94, "teal"],
          [238, 335, 236, 232, 9, 0.93, "green"],
          [227, 325, 163, 282, -93, 0.78, "jade"],
          [246, 339, 285, 296, 72, 0.73, "green"],
        ] as const
      ).map(([x, y, a, b, angle, r, color], i) => (
        <g key={i}>
          <path
            d={`M${x} ${y} Q${(x + a) / 2} ${b + 28} ${a} ${b}`}
            stroke="#246555"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <g transform={`translate(${a} ${b}) rotate(${angle}) scale(${r})`}>
            <path
              d="M0 0 C-63 3 -81 -49 -19 -36 Q-79 -56 -39 -95 Q-31 -75 -14 -74 Q-44 -96 0 -148 Q22 -115 32 -98 Q25 -78 12 -72 Q38 -83 39 -90 Q66 -62 42 -44 L15 -33 Q64 -51 50 -22 Q41 -1 0 0"
              fill={grad(color)}
            />
            <path
              d="M0 0 Q-6 -59 0 -144 M-2 -24 Q-21 -21 -36 -27 M-3 -56 Q-24 -58 -41 -75 M-3 -88 L-16 -111 M-2 -13 Q18 -15 33 -26 M-2 -48 Q26 -56 38 -72 M-1 -88 L16 -108"
              stroke="#e5fad7"
              opacity=".56"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}
      <path
        d="M154 327 L176 400 Q178 425 240 426 Q302 425 305 400 L326 327"
        fill={grad("pot")}
      />
      <path
        d="M159 344 Q235 373 320 344 L326 324 H154"
        fill="#a53e35"
        opacity=".25"
      />
      <path
        d="M147 313 V335 C147 361 333 361 333 335 V313"
        fill={grad("pot")}
      />
      <ellipse cx="240" cy="313" rx="93" ry="18" fill="#ffd6b6" />
      <ellipse cx="240" cy="313" rx="82" ry="12" fill="#6b4741" />
      <path
        d="M229 320 L217 290 M240 320 L240 277 M252 319 L261 291"
        stroke="#28665a"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {[190, 210, 230, 250, 270, 290].map((x) => (
        <path
          key={x}
          d={`M${x} 367 l${(240 - x) / 9} 34`}
          stroke="#ffe9c9"
          strokeWidth="4"
          opacity=".76"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
