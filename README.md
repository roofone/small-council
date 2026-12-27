# The Small Council for ChatGPT

**Ask several AI models one question. They critique each other, vote blind, and give you a merged answer with the remaining disagreements in view.**

I’m Jamison Roof. I built the original Small Council with AI assistance to explore how people can judge an AI answer before acting on it. This edition brings the same decision pattern into ChatGPT using a read-only sample tool, an opt-in live debate tool, and a result card.

## The question behind it

A single answer can sound confident while missing the most consequential point. The council makes the competing answers, critiques and rankings visible so a person can examine the evidence and make the call.

| Mode | Advisors | What runs |
| --- | --- | --- |
| Quick | GPT and Claude | Independent answers, synthesis, and audit |
| Standard | GPT, Claude, and Gemini | One critique and revision round, blind peer vote, synthesis, and audit |
| Deep | GPT, Claude, Gemini, and Grok | Two critique and revision rounds, blind peer vote, synthesis, and audit |

Quick skips voting because two advisors would each have only one peer to rank. In Standard and Deep, each voter sees their peers under randomly assigned names and in a shuffled order. The application calculates the peer scores from the ballots. GPT writes the merged answer and audits it in a separate pass. The card shows the audit, unresolved disagreements and original answers alongside the synthesis.

## What the numbers say

On the original web app, people made 13 blind comparisons. They preferred the best opening answer eight times, the merged answer three times, and saw no clear difference twice. The original scoring also marked 127 serious issues across 40 scored debates and found 114 absent from the merged answers. Those flags came from the models and their replies. Neither measure was rerun on this edition.

The preference results are why the card keeps the opening answers available. Models can agree and still be wrong, and a participant may recognize another model’s writing. A separate GPT audit helps surface concerns for a person to check.

## Run locally

Use Node.js 22.18 or newer.

```sh
npm ci
npm test
npm start
```

Open the [local home page](http://127.0.0.1:8787/) or the [sample result card](http://127.0.0.1:8787/preview). The sample uses synthetic data and makes no model requests. The server listens on loopback and exposes a Streamable HTTP endpoint at `http://127.0.0.1:8787/mcp`.

To try it in a supported ChatGPT workspace, connect that endpoint through a private Secure MCP Tunnel, then add it under **Add custom MCP server** and ask **“Preview The Small Council.”** Public hosting would require an authenticated access layer before enabling paid model calls. See [Connect and test your plugin](https://developers.openai.com/plugins/deploy/connect-chatgpt) and [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

### Enable live debates

Create a spending-limited OpenRouter key. Copy `.env.example` to `.env`, set `COUNCIL_ENABLE_LIVE=1` and set `OPENROUTER_API_KEY` locally. Start with:

```sh
node --env-file=.env server.mjs
```

Refresh the MCP connection to discover `run_small_council`. Try **“Run a Quick Small Council on how to test whether meeting summaries save time.”** This edition uses the original project’s OpenRouter model aliases. Provider routing asks for endpoints that deny data collection. Check OpenRouter and the selected providers’ policies before sending sensitive content.

## Data and safeguards

- Live runs send the submitted question and the material required for each round to OpenRouter and participating providers. The app keeps no database, history, or telemetry. The ChatGPT host and upstream providers have their own data-handling policies.
- The app accepts text-only questions up to 2,000 characters and limits request bodies and provider completion sizes. It runs one live debate at a time, with a 90-second limit and no automatic retries. Quick, Standard and Deep use at most 4, 11 and 18 model calls.
- The result card renders text as text. The server rejects requests with a foreign host or browser origin. Demo mode exposes no tool that can spend model credits.
- The current scope is opening answers, critiques and revisions, a peer vote, synthesis, and audit. Web search, attachments, saved projects, and the original Stats page require additional work.

[Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for attribution.
