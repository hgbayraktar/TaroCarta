import { drawRunes, pendulumAnswer, RUNES } from './runes';

const three = drawRunes(3);
if (three.length !== 3 || new Set(three.map((r) => r[0])).size !== 3) throw new Error('runes must be distinct');
if (drawRunes(30).length !== RUNES.length) throw new Error('cannot draw more runes than exist');
if (pendulumAnswer(() => 0) !== 'yes' || pendulumAnswer(() => 0.5) !== 'no' || pendulumAnswer(() => 0.99) !== 'later') {
  throw new Error('pendulum buckets');
}
console.log('runes selfcheck ok');
