class ComicRecovery {
  description = {
    displayName: 'Veloura Comic Response', name: 'comicRecovery', group: ['transform'], version: 1,
    description: 'Unwrap the planner response or schedule its bounded retry',
    defaults: {name: 'Veloura Comic Response'}, inputs: ['main'], outputs: ['main'], properties: []
  };
  async execute() {
    const proxy = this.getWorkflowDataProxy(0);
    return [await handle(proxy.$input, proxy.$)];
  }
}
module.exports = {ComicRecovery};
async function handle($input, $) {
// This function is embedded in both n8n recovery nodes by configure-recovery.py.
function recovery(error, retryIndex, random = Math.random, now = Date.now()) {
  const details = [];
  const pending = [error];
  const visited = new Set();
  const headers = {};
  let status;
  while (pending.length && visited.size < 24) {
    const entry = pending.shift();
    if (typeof entry === "string") {
      details.push(entry.slice(0, 2000));
      continue;
    }
    if (!entry || typeof entry !== "object" || visited.has(entry)) continue;
    visited.add(entry);
    for (const key of ["statusCode", "httpCode", "status", "code"]) {
      const candidate = Number(entry[key]);
      if (Number.isInteger(candidate) && candidate >= 400 && candidate <= 599) {
        status ??= candidate;
      }
    }
    for (const [key, value] of Object.entries(entry.headers || {})) {
      headers[key.toLowerCase()] ??= Array.isArray(value) ? value[0] : value;
    }
    for (const key of ["message", "description", "error", "cause", "response", "body", "code"]) {
      if (entry[key] != null) pending.push(entry[key]);
    }
  }
  const message = details.join(" ");
  const isRateLimit = status === 429 || (
    status == null && /\b429\b|rate.limit|too many requests|receiving too many requests/i.test(message)
  );
  const temporary = isRateLimit || [500, 502, 503, 504].includes(status) ||
    (status == null && /ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|timed?\s*out/i.test(message));
  if (!temporary) return { kind: "fatal", status };

  const raw = headers["retry-after"];
  const date = typeof raw === "string" && /GMT$/i.test(raw) ? Date.parse(raw) : NaN;
  const headerSeconds = Number.isFinite(date) ? (date - now) / 1000 : Number(raw);
  const messageDelay = message.match(/\b(?:try again in|retry after)\s*(?:(\d+(?:\.\d+)?)h\s*)?(?:(\d+(?:\.\d+)?)m(?!s)\s*)?(?:(\d+(?:\.\d+)?)s\b)?/i);
  const hinted = messageDelay
    ? 3600 * Number(messageDelay[1] || 0) + 60 * Number(messageDelay[2] || 0) + Number(messageDelay[3] || 0)
    : 0;
  const dailyExhausted = isRateLimit && (
    String(headers["x-ratelimit-remaining-requests"]) === "0" ||
    /\bRPD\b|\bTPD\b|requests per day|tokens per day|daily quota/i.test(message)
  );
  const floor = Math.max(Number.isFinite(headerSeconds) ? headerSeconds : 0, hinted);
  if (dailyExhausted || floor > 180) {
    return { kind: "quota", status: isRateLimit ? 429 : status };
  }
  if (retryIndex >= 3) return { kind: "exhausted", status: isRateLimit ? 429 : status };
  const base = Math.max(floor, Math.min(60, 8 * (2 ** retryIndex)));
  return { kind: "retry", waitSeconds: Math.ceil(base + 2 * random()) };
}

const item = $input.first();
const response = item.json;
const status = Number(response.statusCode);
if (status >= 200 && status < 300) {
  return [{ json: response.body, pairedItem: { item: 0 } }];
}
const request = $('Track Groq request - comic planner').itemMatching(0).json;
const retryIndex = request._groqRetryIndex || 0;
const result = recovery(response, retryIndex);
if (result.kind !== 'retry') {
  throw new Error(`Comic planner request failed (${result.kind}${result.status ? ', HTTP ' + result.status : ''}).`);
}
return [{ json: { ...request, _groqRetryIndex: retryIndex + 1,
  _groqWaitSeconds: result.waitSeconds, _groqRetryRequested: true }, pairedItem: { item: 0 } }];

}
