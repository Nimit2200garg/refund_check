/* POST /api/check: one claim in, the final result out. */
import { post } from '../lib/http.js';
import { ask, config } from '../lib/provider.js';
import { checkPrompt } from '../lib/prompt.js';
import { judge, readAnswer, readRequest } from '../lib/validate.js';

export default post('check', async (body, { signal, spend, guard }) => {
  const req = readRequest(body);
  guard();
  const { value: ai, model } = await ask(checkPrompt(req), (r) => readAnswer(r, req.order), { signal, spend });
  const photos = req.turns.reduce((n, t) => n + t.photos.length, 0);
  return { source: config().mode, model, ai, result: judge(ai, req.order, photos), corrections_used: req.corrections.length };
});
