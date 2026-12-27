import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { modes, openRouter, runCouncil } from './council.mjs';
import { demo } from './sample.mjs';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const widget = read('widget.html');
const preview = widget.replace('</script>', () => '\nrender(' + JSON.stringify(demo).replace(/</g, '\\u003c') + ');\n</script>');
const home = read('home.html');
const uri = 'ui://small-council/result-v1.html';
const mimeType = 'text/html;profile=mcp-app';
const modeNames = Object.keys(modes);

function toolResponse(data) {
  const title = data.kind === 'demo' ? 'Synthetic example with no model calls.' : 'Council completed.';
  const notes = [...data.disagreements, ...data.audit.remainingConcerns];
  const text = [title, data.answer, ...notes.map((note) => 'Concern: ' + note)].join('\n\n');
  return { content: [{ type: 'text', text }], structuredContent: data };
}

export function createCouncilServer({ complete } = {}) {
  let busy = false;
  return createServer({ requestTimeout: 15_000, headersTimeout: 10_000, connectionsCheckingInterval: 1000 }, async (request, response) => {
    const port = request.socket.localPort;
    const acceptedHosts = [`127.0.0.1:${port}`, `localhost:${port}`];
    if (!acceptedHosts.includes(request.headers.host)
      || (request.headers.origin && !acceptedHosts.some((host) => request.headers.origin === 'http://' + host))) {
      response.writeHead(403).end();
      return;
    }

    if (request.url === '/' || request.url === '/preview') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      const html = request.url === '/' ? home : preview;
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map(([, source]) => "'sha256-" + createHash('sha256').update(source).digest('base64') + "'");
      response.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': [
          "default-src 'none'", "style-src 'unsafe-inline'",
          'script-src ' + (scripts.join(' ') || "'none'"), "base-uri 'none'", "frame-ancestors 'none'",
        ].join('; '),
        'Referrer-Policy': 'no-referrer',
        'X-Content-Type-Options': 'nosniff',
      }).end(request.method === 'HEAD' ? undefined : html);
      return;
    }

    if (request.url !== '/mcp') {
      response.writeHead(404).end();
      return;
    }
    if (request.method !== 'POST') {
      response.writeHead(405, { Allow: 'POST' }).end();
      return;
    }

    const maxBytes = 16 * 1024;
    const chunks = [];
    let size = 0;
    let body;
    try {
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > maxBytes) {
          response.writeHead(413, { Connection: 'close' }).end();
          return;
        }
        chunks.push(chunk);
      }
      body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      response.writeHead(400).end();
      return;
    }
    if (Array.isArray(body)) {
      response.writeHead(400).end();
      return;
    }

    const server = new McpServer({ name: 'small-council', version: '0.1.0' });
    const template = { ui: { resourceUri: uri } };
    server.registerResource('council-result', uri, { mimeType }, async () => ({
      contents: [{ uri, mimeType, text: widget }],
    }));
    server.registerTool('preview_small_council', {
      title: 'Preview The Small Council',
      description: 'Show a fixed synthetic example of a council result. It makes no model calls.',
      inputSchema: z.strictObject({}),
      annotations: { readOnlyHint: true, openWorldHint: false },
      _meta: template,
    }, async () => toolResponse(demo));

    if (complete) {
      server.registerTool('run_small_council', {
        title: 'Run The Small Council',
        description: 'Run only when the user asks for a real Small Council debate. Sends the supplied question to OpenRouter and participating model providers and incurs API charges. Supply only the question the user wants debated.',
        inputSchema: z.strictObject({
          question: z.string().trim().min(1).max(2000).describe('The standalone question the user authorized for debate'),
          mode: z.enum(modeNames).default('standard'),
        }),
        annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
        _meta: template,
      }, async (args, extra) => {
        if (busy) return { isError: true, content: [{ type: 'text', text: 'A council is already running. Try again after it finishes.' }] };
        busy = true;
        try {
          return toolResponse(await runCouncil(args, complete, extra.signal));
        } catch {
          return { isError: true, content: [{ type: 'text', text: 'The council did not finish. A provider timed out, returned an invalid result, or could not complete a request.' }] };
        } finally {
          busy = false;
        }
      });
    }

    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
    response.once('close', () => { void server.close(); });
    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, body);
    } catch {
      if (!response.headersSent) response.writeHead(500);
      response.end();
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT || 8787);
  const live = process.env.COUNCIL_ENABLE_LIVE === '1';
  if (live && !process.env.OPENROUTER_API_KEY?.trim()) throw new Error('Set OPENROUTER_API_KEY to enable live mode.');
  const complete = live ? openRouter(process.env.OPENROUTER_API_KEY.trim()) : undefined;
  createCouncilServer({ complete }).listen(port, '127.0.0.1', () => {
    console.log(`Small Council listening on http://127.0.0.1:${port} (${live ? 'live' : 'demo'} mode)`);
  });
}
