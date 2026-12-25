/* Talks to one AI provider, chosen by environment variables. The key never leaves the server.
   Every failure becomes an AiError with a short code. Nothing here logs a key, a message or an image. */
import { mockAnswer } from './mock.js';
import { parseJson } from './validate.js';

const CALL_MS = 45_000; // one request to the provider
const FIRST_MS = 20_000; // the main model, when a fallback model is ready to take over
const TOTAL_MS = 90_000; // everything for one claim, retries included
const MAX_OUTPUT = 16_384; // room for models that think before they answer

export class AiError extends Error {
  constructor(code, detail = '') {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export function config(env = process.env) {
  const provider = (env.AI_PROVIDER || '').trim().toLowerCase();
  const key = (env.AI_API_KEY || '').trim();
  const model = (env.AI_MODEL || '').trim();
  if (provider === 'mock') return { mode: 'test', provider, model: 'mock', fallback: (env.AI_FALLBACK_MODEL || '').trim(), missing: [] };
  const missing = [];
  if (!Object.hasOwn(ADAPTERS, provider)) missing.push('AI_PROVIDER');
  if (!key) missing.push('AI_API_KEY');
  if (!model) missing.push('AI_MODEL');
  return { mode: missing.length ? 'off' : 'live', provider, key, model, fallback: (env.AI_FALLBACK_MODEL || '').trim(), missing };
}

/* ---------- one adapter per provider: how to ask, and how to read the reply ---------- */
const ADAPTERS = {
  gemini: {
    request({ key, model }, p, jsonMode) {
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.replace(/^models\//, ''))}:generateContent`,
        headers: { 'x-goog-api-key': key },
        body: {
          system_instruction: { parts: [{ text: p.system }] },
          contents: [
            { role: 'user', parts: [...p.images.map((i) => ({ inline_data: { mime_type: i.type, data: i.data } })), { text: p.user }] },
          ],
          generationConfig: {
            maxOutputTokens: MAX_OUTPUT,
            // the default level is slow on the big models and too shallow on the Lite ones
            ...(/^(models\/)?gemini-3/.test(model) ? { thinkingConfig: { thinkingLevel: /lite/.test(model) ? 'medium' : 'low' } } : {}),
            ...(jsonMode ? { responseMimeType: 'application/json', ...(p.schema ? { responseSchema: p.schema } : {}) } : {}),
          },
        },
      };
    },
    read(r) {
      if (r.promptFeedback?.blockReason) throw new AiError('refused', r.promptFeedback.blockReason);
      const c = r.candidates?.[0];
      if (['SAFETY', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'RECITATION', 'IMAGE_SAFETY'].includes(c?.finishReason))
        throw new AiError('refused', c.finishReason);
      return (c?.content?.parts ?? [])
        .filter((x) => !x.thought && typeof x.text === 'string')
        .map((x) => x.text)
        .join('');
    },
  },
  anthropic: {
    request({ key, model }, p) {
      return {
        url: 'https://api.anthropic.com/v1/messages',
        headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: {
          model,
          max_tokens: MAX_OUTPUT,
          system: p.system,
          messages: [
            {
              role: 'user',
              content: [
                ...p.images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.type, data: i.data } })),
                { type: 'text', text: p.user },
              ],
            },
          ],
        },
      };
    },
    read(r) {
      if (r.stop_reason === 'refusal') throw new AiError('refused');
      return (r.content ?? [])
        .filter((x) => x.type === 'text')
        .map((x) => x.text)
        .join('');
    },
  },
  openai: {
    request({ key, model }, p, jsonMode) {
      return {
        url: 'https://api.openai.com/v1/chat/completions',
        headers: { authorization: `Bearer ${key}` },
        body: {
          model,
          max_completion_tokens: MAX_OUTPUT,
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
          messages: [
            { role: 'system', content: p.system },
            {
              role: 'user',
              content: [
                ...p.images.map((i) => ({ type: 'image_url', image_url: { url: `data:${i.type};base64,${i.data}` } })),
                { type: 'text', text: p.user },
              ],
            },
          ],
        },
      };
    },
    read(r) {
      const c = r.choices?.[0];
      if (c?.message?.refusal || c?.finish_reason === 'content_filter') throw new AiError('refused');
      return typeof c?.message?.content === 'string' ? c.message.content : '';
    },
  },
};

/* turns the provider's HTTP error into one of our codes */
function errorCode(status, body) {
  const e = body?.error ?? {};
  const text = `${e.status ?? ''} ${e.code ?? ''} ${e.type ?? ''} ${e.message ?? ''} ${JSON.stringify(e.details ?? '')}`;
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid|API key expired/i.test(text)) return 'bad_key';
  if (status === 402 || status === 429 || /credit balance|billing|spend limit|insufficient_quota/i.test(text)) return 'quota';
  if (status === 404) return 'bad_model';
  if (status === 408 || status === 504) return 'timeout';
  if (status >= 500) return 'busy';
  if (status === 400 && /response_?mime_?type|response_?schema|response_?format|json mode/i.test(text)) return 'no_json_mode';
  if (/image/i.test(text)) return 'bad_image';
  return 'rejected';
}

/* one line per failed request: model, reason and time, never the key or anything from the claim */
function note(line) {
  if (process.env.NODE_ENV !== 'test') console.log(JSON.stringify({ ai: line }));
}

async function callOnce(cfg, prompt, { signal, deadline, jsonMode, most = CALL_MS }) {
  const wait = Math.min(most, deadline - Date.now());
  if (wait < 1000) throw new AiError('timeout');
  const adapter = ADAPTERS[cfg.provider];
  const { url, headers, body } = adapter.request(cfg, prompt, jsonMode);
  const timer = AbortSignal.timeout(wait);
  let res, data;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, timer]) : timer,
    });
    data = await res.json().catch((e) => {
      if (timer.aborted || signal?.aborted) throw e;
      return null;
    });
  } catch {
    if (signal?.aborted) throw new AiError('stopped');
    throw new AiError(timer.aborted ? 'timeout' : 'busy');
  }
  if (!res.ok) throw new AiError(errorCode(res.status, data), `${res.status} ${data?.error?.status ?? ''}`.trim());
  return data ? adapter.read(data) : '';
}

const MOST_TRIES = 8;
const pause = (ms, signal) =>
  new Promise((done) => {
    const end = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', end);
      done();
    };
    const timer = setTimeout(end, ms);
    signal?.addEventListener('abort', end);
  });

/* Asks the AI and returns {value, model}. `read` checks the parsed JSON and returns null if it is not usable.
   AI_FALLBACK_MODEL can name several models, separated by commas. They take turns:
   - too busy, too slow, or an answer that cannot be used: the next model is asked, and after a full round
     there is a short wait before the main model is asked again
   - out of quota, or a fallback model that does not exist: that model is left out from then on
   `spend` is called before every request, so retries count towards the daily limit too. */
export async function ask(prompt, read, { signal, spend = () => {}, firstMs = FIRST_MS, waitMs = process.env.NODE_ENV === 'test' ? 0 : 1500 } = {}) {
  const cfg = config();
  if (cfg.mode === 'off') throw new AiError('not_configured');
  const deadline = Date.now() + TOTAL_MS;
  let models = [...new Set([cfg.model, ...cfg.fallback.split(',').map((m) => m.trim())].filter(Boolean))];
  let at = 0;
  let jsonMode = true;
  let badAnswers = 0;
  let last = new AiError('busy');
  for (let tries = 0; tries < MOST_TRIES && models.length; tries++) {
    if (at >= models.length) {
      at = 0;
      await pause(waitMs, signal);
      if (signal?.aborted) throw new AiError('stopped');
    }
    if (tries && deadline - Date.now() < 3000) break;
    const model = models[at];
    const began = Date.now();
    spend();
    let text;
    try {
      text =
        cfg.mode === 'test'
          ? await mockAnswer(prompt, model, signal)
          : await callOnce({ ...cfg, model }, prompt, { signal, deadline, jsonMode, most: models.length > 1 ? firstMs : CALL_MS });
    } catch (e) {
      if (!(e instanceof AiError)) throw e;
      note({ model, failed: e.code, status: e.detail, ms: Date.now() - began });
      last = e.code === 'no_json_mode' ? new AiError('rejected') : e;
      if (e.code === 'no_json_mode' && jsonMode) {
        jsonMode = false; // the prompt asks for JSON anyway
        continue;
      }
      if (e.code === 'quota' || (e.code === 'bad_model' && model !== cfg.model)) {
        models = models.filter((m) => m !== model);
        continue;
      }
      if (e.code === 'busy' || (e.code === 'timeout' && models.length > 1)) {
        at++;
        continue;
      }
      throw last;
    }
    const value = read(parseJson(text));
    if (value) return { value, model };
    note({ model, failed: 'unusable_answer', ms: Date.now() - began });
    last = new AiError('bad_answer');
    if (++badAnswers > 1) break;
    if (models.length > 1) at++;
  }
  throw last;
}
