import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { analyzeWasteImage } from './analyze.js';

const host = process.env.IMAGE_DETECTION_HOST || '127.0.0.1';
const port = Number(process.env.IMAGE_DETECTION_PORT || 8091);
// Match the API limit and leave room for multipart overhead below Vercel's
// request-body limit when this adapter is hosted behind a function.
const maxBytes = 4 * 1024 * 1024;
const acceptedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);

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
    send(response, 200, { data: { status: 'adapter_ready', model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' } });
    return;
  }
  if (request.method !== 'POST' || request.url !== '/analyze') {
    send(response, 404, { error: { message: 'Route not found.' } });
    return;
  }
  try {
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
    send(response, 200, { data: { ...result, model_version: process.env.GEMINI_MODEL || 'gemini-2.5-flash' } });
  } catch (error) {
    if (error instanceof Error && error.message === 'IMAGE_TOO_LARGE') {
      send(response, 413, { error: { message: 'Image must be smaller than 4 MB.' } });
      return;
    }
    const name = error instanceof Error ? error.name : 'UnknownError';
    const status = (error as { status?: number } | null)?.status;
    const upstream = name === 'ApiError' || typeof status === 'number' || name === 'TypeError';
    console.error('Waste analysis request failed:', upstream ? 'Gemini request failed' : name);
    send(response, upstream ? 502 : 500, { error: { message: upstream ? 'The configured Gemini model request failed. Check the key and model access, then try again.' : 'The model returned a result that could not be validated. Please try again.' } });
  }
});

server.listen(port, host, () => console.log(`Waste detection adapter listening on http://${host}:${port}`));
