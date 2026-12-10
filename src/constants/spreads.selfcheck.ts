import { SPREADS } from './spreads';
import en from '../i18n/locales/en.json';

// Cards are one grid cell wide and tall, so two slots overlap when both axes are closer than 1.
for (const s of SPREADS) {
  if (s.positionKeys.length !== s.cardCount) throw new Error(`${s.key}: positions`);
  const layout = s.layout ?? [];
  layout.forEach(([x1, y1], i) =>
    layout.slice(i + 1).forEach(([x2, y2], j) => {
      if (Math.abs(x1 - x2) < 1 && Math.abs(y1 - y2) < 1) throw new Error(`${s.key}: cards ${i} and ${i + j + 1} overlap`);
    })
  );
  const lookup = (key: string) => key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en);
  for (const key of [s.labelKey, s.descKey, ...s.positionKeys]) {
    if (typeof lookup(key) !== 'string') throw new Error(`${s.key}: missing text ${key}`);
  }
}
console.log(`spreads selfcheck ok (${SPREADS.length} spreads)`);
