# The Small Council

![JavaScript and Node.js](https://img.shields.io/badge/JavaScript-Node.js-blue)
![ChatGPT MCP](https://img.shields.io/badge/ChatGPT-MCP-412991)
![OpenRouter](https://img.shields.io/badge/Models-OpenRouter-6366f1)

**Ask several AI models one question. See where they disagree and what a person should check before acting.**

The Small Council puts a question to GPT, Claude, Gemini and Grok. Each answers, critiques the others and flags specific claims. They vote using code names, and GPT merges the best parts into one answer. A separate pass checks for concerns that remain and points the final answer missed. In ChatGPT, the answer, disagreements and audit appear in one result card.

One AI answer can be confident and wrong. The Small Council shows what was challenged, what held up and what is still in dispute, so a person can decide how far to trust it.

![A finished sample debate showing the question, peer scores, the final answer and the original web app’s live feed](docs/images/debate.png)

*A real run on a sample question in the original web app. It took 55 seconds and cost $0.25.*

I built this to test when a second opinion makes an AI-assisted decision better. In 13 blind
comparisons on the original web app, reviewers chose the best opening answer eight times and the
merged answer three times. Two comparisons had no clear preference. That result changed how I
asked the system to synthesize evidence and what I kept visible for the person making the decision.

[Small Council in ChatGPT](#small-council-in-chatgpt) · [The question behind it](#the-question-behind-it) · [What the numbers say](#what-the-numbers-say) · [How it works](#how-it-works) · [What keeps it honest](#what-keeps-it-honest) · [Where it fails](#where-it-fails) · [What I learned](#what-i-learned) · [A customer pilot](#a-customer-pilot)

## Small Council in ChatGPT

Ask a question in chat and open the result card to see the merged answer, disagreements and audit. Expand the underlying answers, critiques and votes to see how the council got there.

![The Small Council result card with a merged answer, a disagreement and two audit findings](docs/images/chatgpt-result.png)

*Local preview of the ChatGPT result card using a synthetic meeting-summary example.*

The [local demo](docs/SETUP.md#local-demo) runs without an API key. Live debates can be enabled with a spending-limited OpenRouter key. This edition is a local prototype.

## The question behind it

Any team moving from trying AI to relying on it has to answer the same questions. This app is a small, working version of them.

| Question | Answer here |
| --- | --- |
| What outcome matters? | An answer someone can act on, with its weak points in view |
| Which work deserves the extra effort? | Quick, Standard and Deep modes let a person choose how much scrutiny the question deserves |
| What does AI decide? | What to flag, how to rank the answers and what goes in the merged one |
| What does the person keep? | The final decision, with the opening answers and disagreements available for review |
| What evidence would justify doing more of it? | Errors avoided, points covered, cost, and which answer people prefer when they can't see its source |

## What the numbers say

From the original app’s records on December 26, 2026: 82 debates since November 9, some of them short tests. Full scoring was added later and covers 40 debates.

| Measure | Result |
| --- | --- |
| Serious errors confirmed in the 40 scored debates | 127, of which 114 were kept out of the final answer and 13 got through |
| Debates the app judged worth the extra cost | Standard 26 of 28, Deep 4 of 5, Quick 1 of 7 |
| Average cost of a debate | Quick $0.09, Standard $0.74, Deep $1.14 |
| How models scored their own answer, from 0 to 1 | 0.87 on average, compared with 0.33 for everyone else’s |
| Which answer people picked, blind | The best single answer 8 times, the merged answer 3 times, no difference twice |

The last row matters most. People chose the best opening answer more often even though the app's own measures showed fewer issues in the synthesis. The merged answer lost the first five comparisons. I changed how it was written, and it won three of the next eight. That sample is too small to settle whether the change helped.

The original app called an error confirmed when its author accepted it or two models flagged it independently. These are model judgments from the original web app. The ChatGPT edition has yet to rerun the comparisons.

## How it works

```mermaid
flowchart LR
    O["Opening answers"] --> D["Critique and revise"]
    D --> V["Blind peer vote"]
    V --> H["Merge"]
    O -->|Quick| H
    H --> C["Audit"]
    C --> P["You decide"]
```

| Mode | Advisors | Deliberation |
| --- | --- | --- |
| Quick | GPT and Claude | Independent answers, synthesis and audit |
| Standard | GPT, Claude and Gemini | One critique and revision round, then a peer vote |
| Deep | GPT, Claude, Gemini and Grok | Two critique and revision rounds, then a peer vote |

Quick skips peer voting because each advisor would have only one peer to rank.

![Original web app’s flagged claims, reply from the author and dispute status](docs/images/flagged-errors.png)

*In the original app, the model that wrote an answer could dispute a flag, and the person could record their own judgment. The ChatGPT card shows the claim and the concern so the person can inspect them.*

## What keeps it honest

| Risk | What the ChatGPT edition does |
| --- | --- |
| Models favor a brand or themselves | Answers get random code names and a voter only ranks peers |
| The first answer read gets an advantage | Each voter gets its own shuffled order |
| A critique sounds right but needs evidence | Advisors point to specific claims and explain their concerns |
| The merged answer repeats an error | GPT receives the flagged claims during synthesis and checks the result in a separate audit pass |
| Costs run away | Live mode is opt-in, one debate runs at a time, and the app limits calls, completion length and elapsed time |
| People share more context than needed | The tool accepts one text question; live mode sends it to OpenRouter and the selected providers, and the app keeps no server-side history |

## Where it fails

- Models can agree and all be wrong. The audit is another GPT pass, and claims that matter still need outside verification.
- A model may recognize a rival by its writing style, whatever the label says.
- Quick mode rarely earned its extra cost in the original data. The larger modes take longer and use more calls.
- A provider timeout or invalid reply can stop a live run. The local integration tests use mocked providers.
- The original web app has search, project files, saved history and a stats dashboard. The ChatGPT prototype focuses on the debate and its result card.

## What I learned

- **Match the effort to the stakes.** Choosing which work deserves the full process mattered more than improving the process.
- **Measure what people choose.** The blind comparison showed me that the merged answers needed work even when the app’s own verdict looked good.
- **Keep self-votes out of the score.** Every model tested scored its own answer above the average it gave the others.
- **Check what speed costs.** Giving one model less time to think saved about 13 seconds a round, and its peer score fell from 0.21 to 0.08. I put it back.
- **Show the work while people wait.** The original live feed let people see what was being challenged. The ChatGPT prototype brings that evidence into the result card.

## A customer pilot

I’d start with one decision the customer’s team makes often, such as whether a knowledge-base
article is ready to publish. The goal would be fewer serious defects with a review workload the
team can sustain. This is a proposed pilot.

1. **Agree on the baseline.** The executive sponsor and workflow owner pick a small set of approved
   sample articles. The people who review them define what counts as a serious defect and record
   the current review time, corrections, and defects that made it through.
2. **Compare on the same work.** Give reviewers a single-model answer and a council answer in
   random order. Track which they would act on, what needed correction, and how long review took.
   The workflow owner keeps publication approval.
3. **Decide whether to expand.** Agree on acceptable defect, time and cost thresholds before the
   trial. At the review, look at the failures with the team doing the work and choose whether to
   expand, revise the workflow, or stop.

## How it was built

I set the goals, made the product and risk decisions, and tested the original. I used AI to help
implement the software. The [MCP server](server.mjs) runs the [council workflow](council.mjs) through
OpenRouter and returns an [inline result card](widget.html).

## Run it

The [setup guide](docs/SETUP.md) covers the local home page, synthetic sample, live model configuration and ChatGPT connection.

## License

[Apache License 2.0](LICENSE) · [Notice and attribution](NOTICE)
