import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { analyzeWasteImage, answerCitizenQuestion, getGeminiConfig, type ChatTurn } from './analyze.js';

const host = process.env.IMAGE_DETECTION_HOST || '127.0.0.1';
const port = Number(process.env.IMAGE_DETECTION_PORT || 8091);
// Match the API limit and leave room for multipart overhead below Vercel's
// request-body limit when this adapter is hosted behind a function.
const maxBytes = 4 * 1024 * 1024;
const acceptedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
const adapterApiKey = process.env.AI_ADAPTER_API_KEY?.trim() || '';

function send(response: ServerResponse, code: number, body: unknown) {
  response.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(body));
}

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const data = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += data.length;
    if (size > maxBytes + 64 * 1024) throw new Error('IMAGE_TOO_LARGE');
    chunks.push(data);
  }
  return Buffer.concat(chunks);
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    const { model, keyConfigured } = getGeminiConfig();
    send(response, 200, {
      data: {
        status: keyConfigured ? 'adapter_ready' : 'key_missing',
        model,
        key_configured: keyConfigured
      }
    });
    return;
  }
  if (request.method !== 'POST' || !['/analyze', '/chat'].includes(request.url || '')) {
    send(response, 404, { error: { message: 'Route not found.' } });
    return;
  }
  if (adapterApiKey) {
    const authHeader = String(request.headers.authorization || '');
    if (authHeader !== `Bearer ${adapterApiKey}`) {
      send(response, 401, { error: { message: 'Unauthorized adapter request.' } });
      return;
    }
  }
  try {
    const { model, keyConfigured } = getGeminiConfig();
    if (!keyConfigured) {
      send(response, 503, { error: { message: 'GEMINI_API_KEY is not configured on the AI adapter service.' } });
      return;
    }
    if (request.url === '/chat') {
      const body = await readBody(request);
      let payload: unknown;
      try { payload = JSON.parse(body.toString('utf8')); } catch {
        send(response, 400, { error: { message: 'Send a valid JSON chat request.' } });
        return;
      }
      const chat = payload as { message?: unknown; history?: unknown; context?: unknown };
      if (typeof chat.message !== 'string' || !chat.message.trim() || chat.message.length > 2000 || !Array.isArray(chat.history) || chat.history.length > 12 || !chat.context || typeof chat.context !== 'object') {
        send(response, 422, { error: { message: 'Chat message or private account context is invalid.' } });
        return;
      }
      const history = chat.history as ChatTurn[];
      if (history.some((turn) => !turn || !['user', 'assistant'].includes(turn.role) || typeof turn.content !== 'string' || turn.content.length > 2000)) {
        send(response, 422, { error: { message: 'Chat history is invalid.' } });
        return;
      }
      const answer = await answerCitizenQuestion(chat.message, history, chat.context as Record<string, unknown>);
      send(response, 200, { data: { answer, model_version: model } });
      return;
    }
    const body = await readBody(request);
    const webRequest = new Request(`http://${host}:${port}/analyze`, {
      method: 'POST',
      headers: { 'content-type': String(request.headers['content-type'] || '') },
      body: new Uint8Array(body)
    });
    const form = await webRequest.formData();
    const upload = form.get('file');
    if (!(upload instanceof File)) {
      send(response, 400, { error: { message: 'Upload an image in the file field.' } });
      return;
    }
    if (!acceptedMime.has(upload.type)) {
      send(response, 415, { error: { message: 'Use a JPEG, PNG, or WebP image.' } });
      return;
    }
    if (upload.size === 0 || upload.size > maxBytes) {
      send(response, 413, { error: { message: 'Image must be between 1 byte and 4 MB.' } });
      return;
    }
    const result = await analyzeWasteImage(Buffer.from(await upload.arrayBuffer()), upload.type);
    send(response, 200, {
      data: {
        ...result,
        model_version: model,
        human_verified: false,
        disclaimer: 'AI-assisted prediction for human review only. Not an official municipal decision.'
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'IMAGE_TOO_LARGE') {
      send(response, 413, { error: { message: 'Image must be smaller than 4 MB.' } });
      return;
    }
    const name = error instanceof Error ? error.name : 'UnknownError';
    if (name === 'MissingApiKeyError') {
      send(response, 503, { error: { message: 'GEMINI_API_KEY is not configured on the AI adapter service.' } });
      return;
    }
    const providerStatus = (error as { status?: number } | null)?.status;
    const causeCode = (error as { cause?: { code?: string } } | null)?.cause?.code;
    const transportFailure = name === 'TypeError' || Boolean(causeCode);
    const credentialFailure = providerStatus === 401 || providerStatus === 403;
    const rateLimited = providerStatus === 429;
    const upstreamFailure = name === 'ApiError' || typeof providerStatus === 'number';
    console.error('Waste analysis request failed:', {
      kind: transportFailure ? 'provider_transport' : upstreamFailure ? 'provider_response' : 'response_validation',
      status: providerStatus,
      networkCode: causeCode,
      errorType: name,
    });
    const responseStatus = transportFailure || credentialFailure || rateLimited ? 503 : upstreamFailure ? 502 : 500;
    send(response, responseStatus, {
      error: {
        message: transportFailure
          ? 'The Gemini provider could not be reached from the AI service. Check network access and try again.'
          : credentialFailure
            ? 'Gemini rejected the configured key or project access. Verify GEMINI_API_KEY and Gemini API access.'
            : rateLimited
              ? 'Gemini rate limit reached. Wait briefly and try again.'
              : upstreamFailure
                ? 'Gemini rejected the analysis request. Check model availability and request configuration.'
                : 'The model returned a result that could not be validated. Please try again.'
      }
    });
  }
});

server.listen(port, host, () => {
  const { model, keyConfigured } = getGeminiConfig();
  console.log(`Waste detection adapter listening on http://${host}:${port} (model=${model}, key_configured=${keyConfigured})`);
});
