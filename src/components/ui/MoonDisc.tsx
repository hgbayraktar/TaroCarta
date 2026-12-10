import Svg, { Defs, RadialGradient, Stop, Circle, Path, G } from 'react-native-svg';

interface MoonDiscProps {
  /** Moon minus Sun longitude in degrees: 0 new, 90 first quarter, 180 full, 270 last quarter. */
  elongation: number;
  size: number;
}

const CRATERS: [number, number, number][] = [
  [-0.35, -0.3, 0.16], [0.25, -0.45, 0.1], [0.4, 0.15, 0.13], [-0.15, 0.35, 0.18], [0.05, 0.02, 0.08], [-0.55, 0.1, 0.07],
];

/** The Moon as seen from the northern hemisphere, lit side drawn from the real elongation. */
export function MoonDisc({ elongation, size }: MoonDiscProps) {
  const r = size / 2;
  const c = r;
  const e = (elongation * Math.PI) / 180;
  const rx = Math.abs(Math.cos(e)) * r;
  const crescent = Math.cos(e) > 0;
  const waxing = elongation < 180;
  const top = `${c},${c - r}`;
  const bottom = `${c},${c + r}`;
  const limb = `A ${r} ${r} 0 0 ${waxing ? 1 : 0} ${bottom}`;
  const terminatorSweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  const lit = `M ${top} ${limb} A ${rx} ${r} 0 0 ${terminatorSweep} ${top} Z`;

  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id="moonLit" cx="40%" cy="35%" r="75%">
          <Stop offset="0" stopColor="#FFFBEF" />
          <Stop offset="1" stopColor="#D9CDAE" />
        </RadialGradient>
        <RadialGradient id="moonDark" cx="50%" cy="50%" r="60%">
          <Stop offset="0" stopColor="#2D2650" />
          <Stop offset="1" stopColor="#18132E" />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={r} fill="url(#moonDark)" />
      <Path d={lit} fill="url(#moonLit)" />
      <G opacity={0.12}>
        {CRATERS.map(([x, y, s]) => (
          <Circle key={`${x}${y}`} cx={c + x * r} cy={c + y * r} r={s * r} fill="#3B3355" />
        ))}
      </G>
      <Circle cx={c} cy={c} r={r - 0.5} fill="none" stroke="#C9A84C" strokeOpacity={0.35} strokeWidth={1} />
    </Svg>
  );
}
