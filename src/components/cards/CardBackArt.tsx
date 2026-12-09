import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export const CARD_BACK_IDS = ['classic', 'celestial', 'cosmic', 'botanical', 'amethyst'] as const;
export type CardBackId = (typeof CARD_BACK_IDS)[number];

// Every design is drawn on a 200 x 340 canvas, the card's aspect ratio, and scales to any size.
const W = 200;
const H = 340;
const CX = W / 2;
const CY = H / 2;

const GOLD = '#E9BD68';
const GOLD_DIM = '#C9A84C';

/** Points of a regular star polygon centred on (cx, cy). */
function star(cx: number, cy: number, outer: number, inner: number, points: number, rotate = -90): string {
  const out: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = ((rotate + (i * 180) / points) * Math.PI) / 180;
    out.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return out.join(' ');
}

/** Copies of a shape rotated evenly around (cx, cy). */
function Ring({ count, cx = CX, cy = CY, children }: { count: number; cx?: number; cy?: number; children: React.ReactNode }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <G key={i} rotation={(360 / count) * i} origin={`${cx}, ${cy}`}>
          {children}
        </G>
      ))}
    </>
  );
}

/** A crescent moon: a full circle masked by an offset circle in the background colour. */
function Crescent({ x, y, r, bg, color = GOLD, flip = false }: { x: number; y: number; r: number; bg: string; color?: string; flip?: boolean }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={color} />
      <Circle cx={x + (flip ? -r * 0.45 : r * 0.45)} cy={y - r * 0.1} r={r * 0.9} fill={bg} />
    </G>
  );
}

// Deterministic sprinkle of small stars, so every card back of a design looks identical.
const SPARKS = Array.from({ length: 26 }, (_, i) => ({
  x: 18 + ((i * 73) % 164),
  y: 20 + ((i * 131) % 300),
  r: 0.6 + ((i * 7) % 5) * 0.25,
}));

function Frame({ stroke, inset = 8, radius = 10, double = true }: { stroke: string; inset?: number; radius?: number; double?: boolean }) {
  return (
    <>
      <Rect x={inset} y={inset} width={W - inset * 2} height={H - inset * 2} rx={radius} fill="none" stroke={stroke} strokeWidth={1.4} />
      {double && (
        <Rect x={inset + 5} y={inset + 5} width={W - (inset + 5) * 2} height={H - (inset + 5) * 2} rx={radius - 4} fill="none" stroke={stroke} strokeOpacity={0.5} strokeWidth={0.8} />
      )}
    </>
  );
}

function Classic() {
  const bg = '#161B22';
  return (
    <>
      <Rect width={W} height={H} fill={bg} />
      <Frame stroke={GOLD_DIM} />
      <Rect x={38} y={56} width={124} height={228} rx={4} fill="none" stroke="#9B7FD4" strokeOpacity={0.6} />
      <Rect x={CX - 32} y={CY - 32} width={64} height={64} fill="none" stroke={GOLD_DIM} strokeOpacity={0.45} rotation={45} origin={`${CX}, ${CY}`} />
      <Polygon points={star(CX, CY, 20, 6, 4)} fill={GOLD} />
    </>
  );
}

function Celestial() {
  const bg = '#101A33';
  return (
    <>
      <Defs>
        <RadialGradient id="celGlow" cx="50%" cy="50%" r="60%">
          <Stop offset="0" stopColor="#243A6B" />
          <Stop offset="1" stopColor={bg} />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#celGlow)" />
      {SPARKS.map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={GOLD} opacity={0.7} />
      ))}
      <Frame stroke={GOLD} />
      {/* Mandala */}
      <Circle cx={CX} cy={CY} r={62} fill="none" stroke={GOLD} strokeWidth={1} />
      <Circle cx={CX} cy={CY} r={56} fill="none" stroke={GOLD} strokeOpacity={0.5} strokeDasharray="2 3" />
      <Ring count={12}>
        <Ellipse cx={CX} cy={CY - 34} rx={7} ry={20} fill="none" stroke={GOLD} strokeWidth={0.9} />
      </Ring>
      <Ring count={12}>
        <Path d={`M ${CX} ${CY - 56} L ${CX + 4} ${CY - 48} L ${CX} ${CY - 44} L ${CX - 4} ${CY - 48} Z`} fill={GOLD} />
      </Ring>
      <Circle cx={CX} cy={CY} r={13} fill={bg} stroke={GOLD} strokeWidth={1.2} />
      <Polygon points={star(CX, CY, 10, 4, 8)} fill={GOLD} />
      {/* Moon phases above and below */}
      <Circle cx={CX} cy={62} r={9} fill={GOLD} />
      <Crescent x={CX - 30} y={66} r={7} bg={bg} />
      <Crescent x={CX + 30} y={66} r={7} bg={bg} flip />
      <Circle cx={CX} cy={H - 62} r={9} fill="none" stroke={GOLD} strokeWidth={1.4} />
      <Crescent x={CX - 30} y={H - 66} r={7} bg={bg} />
      <Crescent x={CX + 30} y={H - 66} r={7} bg={bg} flip />
      {/* Corner suns */}
      {[
        [30, 30],
        [W - 30, 30],
        [30, H - 30],
        [W - 30, H - 30],
      ].map(([x, y], i) => (
        <Polygon key={i} points={star(x!, y!, 7, 3, 8)} fill={GOLD} opacity={0.85} />
      ))}
    </>
  );
}

function Cosmic() {
  const bg = '#1B0B4A';
  const rainbow = ['#EC4899', '#F97316', '#FACC15', '#22D3EE', '#8B5CF6'];
  return (
    <>
      <Rect width={W} height={H} fill={bg} />
      <Frame stroke="#F472B6" double={false} />
      {/* Rainbow arcs top and bottom */}
      {rainbow.map((c, i) => (
        <G key={c}>
          <Path d={`M ${30 + i * 7} 112 A ${70 - i * 7} ${70 - i * 7} 0 0 1 ${170 - i * 7} 112`} stroke={c} strokeWidth={6} fill="none" />
          <Path d={`M ${30 + i * 7} ${H - 112} A ${70 - i * 7} ${70 - i * 7} 0 0 0 ${170 - i * 7} ${H - 112}`} stroke={c} strokeWidth={6} fill="none" />
        </G>
      ))}
      {/* Sun */}
      <Polygon points={star(CX, CY, 38, 24, 14)} fill="#FACC15" />
      <Circle cx={CX} cy={CY} r={20} fill="#FDE047" />
      <Circle cx={CX} cy={CY} r={6} fill="#EC4899" />
      {/* Bright stars */}
      {[
        [40, CY - 40, '#22D3EE'],
        [W - 40, CY - 40, '#A855F7'],
        [40, CY + 40, '#A855F7'],
        [W - 40, CY + 40, '#22D3EE'],
        [CX, 36, '#FACC15'],
        [CX, H - 36, '#FACC15'],
      ].map(([x, y, c], i) => (
        <Polygon key={i} points={star(x as number, y as number, 10, 4, 6)} fill={c as string} />
      ))}
      {[
        [30, 160],
        [170, 180],
        [62, 200],
        [138, 140],
      ].map(([x, y], i) => (
        <Polygon key={i} points={star(x!, y!, 5, 1.6, 4)} fill="#FBCFE8" />
      ))}
    </>
  );
}

function Leaf({ x, y, angle, size = 1, color }: { x: number; y: number; angle: number; size?: number; color: string }) {
  return (
    <G rotation={angle} origin={`${x}, ${y}`}>
      <Path
        d={`M ${x} ${y} Q ${x + 9 * size} ${y - 9 * size} ${x} ${y - 24 * size} Q ${x - 9 * size} ${y - 9 * size} ${x} ${y} Z`}
        fill={color}
        stroke="#D6E9D2"
        strokeOpacity={0.5}
        strokeWidth={0.6}
      />
    </G>
  );
}

function Flower({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <>
      <Ring count={6} cx={x} cy={y}>
        <Ellipse cx={x} cy={y - r} rx={r * 0.55} ry={r} fill={color} opacity={0.9} />
      </Ring>
      <Circle cx={x} cy={y} r={r * 0.5} fill={GOLD} />
    </>
  );
}

function Botanical() {
  const bg = '#0F2A22';
  const leaf = '#2F6B4F';
  const leafLight = '#4C8F6C';
  return (
    <>
      <Defs>
        <LinearGradient id="botBg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#163A2F" />
          <Stop offset="0.5" stopColor={bg} />
          <Stop offset="1" stopColor="#163A2F" />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#botBg)" />
      <Frame stroke="#B9D6B0" />
      {/* Central stem with mirrored leaves */}
      <Path d={`M ${CX} 40 L ${CX} ${H - 40}`} stroke="#B9D6B0" strokeOpacity={0.6} strokeWidth={1.2} />
      {[70, 110, 150, 190, 230, 270].map((y, i) => (
        <G key={y}>
          <Leaf x={CX} y={y} angle={-55} size={1.3} color={i % 2 ? leaf : leafLight} />
          <Leaf x={CX} y={y} angle={55} size={1.3} color={i % 2 ? leafLight : leaf} />
        </G>
      ))}
      {/* Side vines */}
      {[0, 1].map((side) => {
        const x = side ? W - 36 : 36;
        const dir = side ? -1 : 1;
        return (
          <G key={side}>
            <Path
              d={`M ${x} 40 C ${x + 18 * dir} 110, ${x - 14 * dir} 170, ${x} 230 S ${x + 16 * dir} 290, ${x} ${H - 40}`}
              stroke="#B9D6B0"
              strokeOpacity={0.45}
              fill="none"
            />
            {[80, 150, 220, 290].map((y, i) => (
              <Leaf key={y} x={x} y={y} angle={(i % 2 ? 40 : -40) * dir + (side ? 180 : 0)} size={0.9} color={leafLight} />
            ))}
          </G>
        );
      })}
      <Flower x={CX} y={CY} r={14} color="#E8F1E4" />
      <Flower x={CX} y={46} r={7} color="#E8F1E4" />
      <Flower x={CX} y={H - 46} r={7} color="#E8F1E4" />
    </>
  );
}

function Amethyst() {
  const r = 22;
  // Seed of life: one circle plus six around it, each through the centre.
  const seed = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [r * Math.cos((i * Math.PI) / 3), r * Math.sin((i * Math.PI) / 3)])];
  return (
    <>
      <Defs>
        <LinearGradient id="amBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#3B1A6E" />
          <Stop offset="0.55" stopColor="#1E1240" />
          <Stop offset="1" stopColor="#5B1E5E" />
        </LinearGradient>
        <RadialGradient id="amGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#EC4899" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#EC4899" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#amBg)" />
      <Circle cx={CX} cy={CY} r={90} fill="url(#amGlow)" />
      <Frame stroke={GOLD} />
      <Circle cx={CX} cy={CY} r={r * 2} fill="none" stroke={GOLD} strokeWidth={1.2} />
      {seed.map(([dx, dy], i) => (
        <Circle key={i} cx={CX + dx!} cy={CY + dy!} r={r} fill="none" stroke={GOLD} strokeWidth={0.9} />
      ))}
      <Polygon points={star(CX, CY, 70, 70, 3)} fill="none" stroke="#F9A8D4" strokeOpacity={0.7} strokeWidth={0.9} />
      <Polygon points={star(CX, CY, 70, 70, 3, 90)} fill="none" stroke="#F9A8D4" strokeOpacity={0.7} strokeWidth={0.9} />
      <Polygon points={star(CX, 52, 12, 4, 4)} fill={GOLD} />
      <Polygon points={star(CX, H - 52, 12, 4, 4)} fill={GOLD} />
      {SPARKS.filter((_, i) => i % 2 === 0).map((s, i) => (
        <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FBCFE8" opacity={0.75} />
      ))}
    </>
  );
}

const DESIGNS: Record<CardBackId, () => React.JSX.Element> = {
  classic: Classic,
  celestial: Celestial,
  cosmic: Cosmic,
  botanical: Botanical,
  amethyst: Amethyst,
};

/** Face-down card artwork; fills its parent. */
export function CardBackArt({ design }: { design: CardBackId }) {
  const Design = DESIGNS[design] ?? Classic;
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <Design />
    </Svg>
  );
}
