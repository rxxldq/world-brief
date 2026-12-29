import { isLocalModel } from './config.mjs';
import { isDate, isUrl } from './validate.mjs';

const base = 'http://127.0.0.1:11434/api';

async function call(endpoint, { request, body, timeout }) {
  let reply;
  try {
    reply = await request(base + endpoint, {
      ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
      redirect: 'error', signal: AbortSignal.timeout(timeout),
    });
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('Local AI timed out; check that Ollama and the model are ready');
    throw new Error('Local AI is unavailable; open Ollama and try again');
  }
  if (!reply.ok) throw new Error('Ollama could not process the request (' + reply.status + ')');
  const reader = reply.body?.getReader();
  if (!reader) throw new Error('Ollama returned an empty response');
  const pieces = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 2 * 1024 * 1024) throw new Error('Provider output exceeds 2 MiB');
      pieces.push(value);
    }
    return JSON.parse(Buffer.concat(pieces).toString('utf8'));
  } finally { await reader.cancel().catch(() => {}); }
}

export async function checkLocalAi(provider, request = fetch) {
  if (provider.type === 'disabled') return { status: 'not_connected' };
  if (provider.type === 'command') return { status: 'configured', provider: 'command', note: 'Confirm account access in your local provider.' };
  const data = await call('/tags', { request, timeout: 5000 });
  const models = (Array.isArray(data.models) ? data.models : []).filter(model => model && isLocalModel(model.name)
    && !model.remote_host && !model.remote_model).map(model => model.name);
  const name = provider.model.split('/').at(-1).includes(':') ? provider.model : provider.model + ':latest';
  const matched = models.find(model => model === provider.model || model === name);
  if (!matched) throw new Error('Ollama is running but the selected local model is missing');
  return { status: 'ready', provider: 'ollama', model: matched };
}

export async function invokeOllama(cfg, task, request = fetch) {
  const generate = task.task === 'generate';
  const prompt = generate ? task.prompt : task.prompt + '\n' + JSON.stringify({ item: task.item, question: task.question, history: task.history });
  if (generate && Buffer.byteLength(prompt, 'utf8') > 11500) throw new Error('The local request is too long; shorten the public excerpts and try again');
  const { model } = await checkLocalAi(cfg.provider, request);
  const result = await call('/generate', {
    request, timeout: cfg.provider.timeoutMs,
    body: {
      model, prompt, stream: false, ...(generate ? { format: 'json' } : {}),
      options: { num_ctx: 16384, num_predict: !generate ? 1000 : task.detail === 'detailed' ? 3800 : task.detail === 'concise' ? 1600 : 3000 },
    },
  });
  if (result.done_reason === 'length') throw new Error('The local model reached its output limit; use a shorter detail level or fewer sources');
  if (typeof result.response !== 'string' || !result.response.trim()) throw new Error('Provider produced empty output');
  return result.response.trim();
}

export function sourcePacket(value, date) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 24) throw new Error('Sources JSON must contain 1 to 24 public source records');
  return value.map((entry, index) => {
    if (!entry || !isUrl(entry.url) || !isDate(entry.published) || entry.published > date ||
        ![entry.title, entry.publisher, entry.excerpt].every(text => typeof text === 'string' && text.trim())) {
      throw new Error('Invalid public source record at row ' + (index + 1));
    }
    return { url: entry.url, title: entry.title.trim().slice(0, 250), publisher: entry.publisher.trim().slice(0, 100),
      published: entry.published, excerpt: entry.excerpt.trim().slice(0, 500) };
  });
}

export function assertObservedSources(brief, evidence) {
  const known = new Set(evidence.map(item => new URL(item.url).href));
  for (const item of brief.sections.flatMap(section => section.items)) {
    const urls = [
      ...item.sources.map(source => source.url),
      ...(item.voices ?? []).flatMap(voice => [voice.url, ...(voice.funding?.sources ?? []).map(source => source.url)]),
      ...(item.images ?? []).flatMap(image => [image.source_url, image.remote_url].filter(Boolean)),
      ...(item.embeds ?? []).map(embed => embed.url),
    ];
    if (urls.some(url => !known.has(new URL(url).href))) throw new Error('AI output cited a URL that was not in the supplied sources');
  }
}
