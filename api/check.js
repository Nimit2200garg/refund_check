/* POST /api/check: one claim in, the final result out.
   With photos the AI is asked twice: first what is in the photos, without the claim, then about the whole claim. */
import { post } from '../lib/http.js';
import { ask, config, TOTAL_MS } from '../lib/provider.js';
import { checkPrompt, lookPrompt } from '../lib/prompt.js';
import { judge, readAnswer, readLook, readRequest } from '../lib/validate.js';

export default post('check', async (body, { signal, spend, guard }) => {
  const req = readRequest(body);
  guard();
  const how = { signal, spend, deadline: Date.now() + TOTAL_MS };
  const look = req.images.length ? (await ask(lookPrompt(req), (r) => readLook(r, req.order), how)).value : null;
  const { value: ai, model } = await ask(checkPrompt(req, look), (r) => readAnswer(r, req.order), how);
  const photos = req.turns.reduce((n, t) => n + t.photos.length, 0);
  // once the customer has replied, the reply can explain what the photo does not show
  const result = judge(ai, req.order, photos, req.turns.length === 1 && look?.units.length ? look : null);
  return { source: config().mode, model, ai, result, corrections_used: req.corrections.length };
});
