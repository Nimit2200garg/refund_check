/* node scripts/make-recorded.js : writes public/shared/recorded.js from lib/examples.js */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CASES } from '../public/shared/cases.js';
import { hours } from '../lib/amount.js';
import { EXAMPLES } from '../lib/examples.js';
import { judge, readAnswer } from '../lib/validate.js';

export function build() {
  const out = {};
  for (const [id, raw] of Object.entries(EXAMPLES)) {
    const c = CASES.find((x) => x.id === id);
    const order = { ...c.order, hours: hours(c) };
    const ai = readAnswer(raw, order);
    out[id] = { ai, result: judge(ai, order, 1) };
  }
  return `/* Made by scripts/make-recorded.js. Shown only when live checking is off or fails, always labelled recorded. */\nexport const EXAMPLE_ANSWERS = ${JSON.stringify(out, null, 2)};\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  writeFileSync(fileURLToPath(new URL('../public/shared/recorded.js', import.meta.url)), build());
