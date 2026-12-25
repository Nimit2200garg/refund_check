/* POST /api/batch {group: 1, 2 or 3}: ten of the 30 invented claims, read again by the AI.
   The claims are taken from the server's own copy, so this route cannot be used to send other text. */
import { post } from '../lib/http.js';
import { ask, config } from '../lib/provider.js';
import { batchPrompt } from '../lib/prompt.js';
import { BadRequest, readBatch } from '../lib/validate.js';
import { CASES } from '../public/shared/cases.js';

export default post('batch', async (body, { signal, spend, guard }) => {
  const g = body?.group;
  if (![1, 2, 3].includes(g)) throw new BadRequest('');
  guard();
  const cases = CASES.slice((g - 1) * 10, g * 10);
  const { value: answers, model } = await ask(batchPrompt(cases), (r) => readBatch(r, cases), { signal, spend, firstMs: 45_000 });
  return { source: config().mode, model, answers };
});
