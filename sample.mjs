export const demo = {
  kind: 'demo',
  mode: 'standard',
  question: 'How should a small team test whether meeting summaries save time?',
  answer: 'Run a two-week trial on a small set of recurring meetings. Measure total time spent drafting, checking and correcting summaries against a baseline. Assign a human reviewer and sample whether decisions and action items match the meeting record. Expand only if time saved exceeds review time and accuracy stays within a threshold agreed before the trial.',
  disagreements: ['Whether to start with one team for a clearer baseline or two teams for a broader view.'],
  audit: { remainingConcerns: ['Two weeks may be too short to observe rare mistakes.'], missedPoints: ['Decide how reviewers will escalate a harmful error.'] },
  ranking: [{ model: 'GPT', score: 1 }, { model: 'Claude', score: 0.5 }, { model: 'Gemini', score: 0 }],
  votes: [
    { voter: 'GPT', ranking: ['Claude', 'Gemini'] },
    { voter: 'Claude', ranking: ['GPT', 'Gemini'] },
    { voter: 'Gemini', ranking: ['GPT', 'Claude'] },
  ],
  critiques: [{
    author: 'GPT', round: 1, revised: 'Include time spent checking and correcting summaries.',
    flags: [{ target: 'Gemini', claim: 'Drafting time alone shows time savings.', concern: 'Review and correction time can offset the apparent benefit.' }],
  }],
  advisors: [
    { model: 'GPT', opening: 'Measure time saved and sample accuracy.', final: 'Measure drafting and review time and sample accuracy.' },
    { model: 'Claude', opening: 'Define a failure threshold in advance.', final: 'Define a failure threshold and assign a reviewer.' },
    { model: 'Gemini', opening: 'Track drafting time on recurring meetings.', final: 'Track drafting and review time on recurring meetings.' },
  ],
};
