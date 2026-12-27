import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createCouncilServer } from '../server.mjs';

async function start(t, options) {
  const server = createCouncilServer(options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  const base = new URL('http://127.0.0.1:' + server.address().port);
  const client = new Client({ name: 'council-test', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', base)));
  t.after(() => client.close());
  return { base, client };
}

test('serves the home page and a keyless MCP demo; rejects foreign browser origins and oversized requests', async (t) => {
  const { base, client } = await start(t);
  assert.match(await (await fetch(base)).text(), /The Small Council/);
  const preview = await fetch(new URL('/preview', base));
  assert.match(preview.headers.get('content-security-policy'), /script-src 'sha256-/);
  assert.match(await preview.text(), /Synthetic example/);

  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(({ name }) => name), ['preview_small_council']);
  const widget = (await client.readResource({ uri: tools[0]._meta.ui.resourceUri })).contents[0];
  assert.equal(widget.mimeType, 'text/html;profile=mcp-app');
  assert.match(widget.text, /textContent/);
  const demo = await client.callTool({ name: 'preview_small_council', arguments: {} });
  assert.equal(demo.structuredContent.kind, 'demo');

  const mcp = new URL('/mcp', base);
  assert.equal((await fetch(mcp, { method: 'POST', headers: { Origin: 'https://example.org' }, body: '{}' })).status, 403);
  assert.equal((await fetch(mcp, { method: 'POST', body: ' '.repeat(16_385) })).status, 413);
});

test('runs Standard through the real MCP entry point with a mock provider and excludes self votes', async (t) => {
  const calls = [];
  async function complete({ instruction, data, model }) {
    calls.push({ instruction, data, model });
    if (instruction.includes('Answer the question independently')) return 'An opening answer.';
    if (instruction.includes('Review the other candidates')) return JSON.stringify({ revised: 'A revised answer.', flags: [
      { target: data.candidates[0].label, claim: 'One claim', concern: 'Needs evidence' },
    ] });
    if (instruction.includes('Rank every candidate')) return JSON.stringify({ ranking: data.candidates.map(({ label }) => label) });
    if (instruction.includes('Synthesize')) return JSON.stringify({ answer: 'A merged answer.', disagreements: ['A question remains.'] });
    return JSON.stringify({ remainingConcerns: ['Verify a claim.'], missedPoints: [] });
  }
  const { client } = await start(t, { complete });
  const run = await client.callTool({
    name: 'run_small_council', arguments: { question: 'How should we test a new workflow?', mode: 'standard' },
  });
  assert.equal(run.isError, undefined);
  const result = run.structuredContent;
  assert.equal(result.kind, 'live');
  assert.equal(result.advisors.length, 3);
  assert.equal(result.critiques.length, 3);
  assert.equal(result.votes.length, 3);
  assert.equal(result.answer, 'A merged answer.');
  assert.deepEqual(result.audit.remainingConcerns, ['Verify a claim.']);
  assert.equal(calls.length, 11);
  for (const vote of result.votes) assert.ok(!vote.ranking.includes(vote.voter));
  for (const call of calls) {
    for (const candidate of call.data.candidates ?? []) assert.deepEqual(Object.keys(candidate).sort(), ['answer', 'label']);
  }
});

test('redacts provider errors from the MCP response', async (t) => {
  const { client } = await start(t, { complete: async () => { throw new Error('private upstream message'); } });
  const result = await client.callTool({
    name: 'run_small_council', arguments: { question: 'How should we test a new workflow?', mode: 'quick' },
  });
  assert.equal(result.isError, true);
  assert.doesNotMatch(result.content[0].text, /private upstream message/);
});
