/* GET /api/health: says whether live checking is set up. Never says anything about the key itself. */
import { ERRORS, send, sendError } from '../lib/http.js';
import { config } from '../lib/provider.js';
import { dailyLeft } from '../lib/limits.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return sendError(res, 'method');
  const c = config();
  const off = c.mode === 'off' ? 'not_configured' : dailyLeft() ? '' : 'daily_limit';
  send(res, 200, { ok: true, mode: off ? 'off' : c.mode, message: off ? ERRORS[off][1] : '', missing: c.missing });
}
