import { classify } from './classify.js';

const WEBSITE = /\b(?:build|create|develop|implement|scaffold|make|design)\b[^\n]{0,100}\b(?:website|web app|web portal|full[- ]stack app|front[- ]?end and back[- ]?end)\b/i;
const REVIEW = /\b(?:code review|review (?:this|the|my) (?:code|diff|patch|pull request|changes)|audit (?:this|the|my) (?:code|repository))\b/i;
const TEST = /\b(?:add|write|generate|expand|improve)\b[^\n]{0,50}\b(?:tests?|test coverage)\b/i;
const MIGRATION = /\b(?:schema migration|database migration|migrate (?:this|the|my) (?:database|schema)|data backfill)\b/i;
const CONTINUE = /^(?:(?:yes|ok(?:ay)?)[, ]+)?(?:continue|keep going|go on|proceed|finish it|try again)[.!?]*$/i;

const SKILLS = Object.freeze({
  'frontier-website': Object.freeze({
    title: 'Build a full-stack website', task: 'coding', level: 4,
    example: 'build a booking website with available time slots and persistent reservations',
    steps: [
      'Define the main user journey and its observable acceptance checks. Inspect the existing stack and reuse its components, API conventions, authentication and database helpers. For a new project choose the smallest working stack that meets the brief.',
      'Build in working slices. First define data ownership, validation and the UI/API contract. Implement persistence and an actual server route, then connect the primary UI flow to that route. Verify one save-and-reload flow before adding secondary functionality.',
      'Design the responsive interface around the main user action. Reuse the project’s typography, spacing and color tokens. Plan loading, empty, error and success states. Use visible focus, accessible names and touch targets. Add mock data only as labeled development fixtures.',
      'Use motion to communicate state changes. Prefer short opacity and transform transitions and preserve every action with reduced motion. Keep layouts stable while content loads and expose validation errors beside the relevant fields.',
      'Verify backend success, invalid input and authorization cases with isolated tests. Check the edited interface on phones, tablets and desktops using available browser tools. Exercise the main flow with keyboard and touch, review contrast, overflow, and reduced motion, and fix failures before rerunning the checks.'
    ]
  }),
  'frontier-code': Object.freeze({
    title: 'Implement a code change', task: 'coding', level: 2,
    example: 'add cursor pagination to our orders API',
    steps: [
      'Trace the normal entry point and affected callers. Turn the request into concrete acceptance checks before editing.',
      'Implement the smallest complete change using existing contracts. Handle legacy data, retries and relevant failure paths. Run a focused check through the real entry point before reporting completion.'
    ]
  }),
  'frontier-debug': Object.freeze({
    title: 'Diagnose and fix a regression', task: 'debugging', level: 3,
    example: 'trace why the checkout shows success before the order is saved',
    steps: [
      'Collect the exact failure and identify the smallest local or sandboxed reproduction for the functional bug. Compare a failing and a passing path.',
      'Trace inputs and outputs at boundaries. Test competing explanations against observed evidence. Fix the root cause, rerun the failing case and check an adjacent regression.'
    ]
  }),
  'frontier-review': Object.freeze({
    title: 'Review a patch', task: 'coding', level: 3,
    example: 'review the pagination pull request for correctness and regression risk',
    steps: [
      'Inspect the diff and its callers. Check data ownership, error paths, race conditions, existing contracts and test gaps using repository evidence.',
      'Give actionable findings ordered by impact with file locations and observed consequences. Keep the workspace read-only for review-only requests.'
    ]
  }),
  'frontier-test': Object.freeze({
    title: 'Write and verify regression tests', task: 'coding', level: 3,
    example: 'write tests for duplicate booking submissions',
    steps: [
      'Use the project’s existing test harness and public entry points. Select inputs that distinguish correct behavior from the reported regression.',
      'Cover meaningful boundaries and failure cases. Run the targeted tests, then the relevant surrounding checks. Distinguish fixture results from verification against live dependencies.'
    ]
  }),
  'frontier-migration': Object.freeze({
    title: 'Plan and verify a database migration', task: 'coding', level: 4,
    example: 'prepare a migration that adds tenant ownership to bookings',
    steps: [
      'Inspect schema, data shape, permissions and existing callers. Plan compatibility across old and new deployments. Include staged validation and a bounded backfill where needed.',
      'Prepare migration files and isolated checks for empty and populated databases. Explain rollback or forward recovery. Stop before any live schema, permission or data change without explicit approval.'
    ]
  })
});

export function codingSkillFor({ command, message, auto, history = [], attachments = [] }) {
  if (command && Object.hasOwn(SKILLS, command.command)) {
    return { ...SKILLS[command.command], id: command.command, help: command.rest || attachments.length ? '' : 'Try /' + command.command + ' ' + SKILLS[command.command].example + '.' };
  }
  if (!auto || command) return null;
  const previous = history.filter((item) => item.role === 'user').slice(0, -1)
    .findLast((item) => !CONTINUE.test(item.content.trim()))?.content || '';
  const goal = CONTINUE.test(message.trim()) && previous ? previous : message;
  const priorSkillId = /^\/([a-z0-9-]+)\s/i.exec(goal)?.[1]?.toLowerCase();
  if (priorSkillId && Object.hasOwn(SKILLS, priorSkillId)) return { ...SKILLS[priorSkillId], id: priorSkillId, help: '' };
  const brief = goal.split('\n', 1)[0].slice(0, 400);
  const { task } = classify({ message: goal, attachments });
  const id = WEBSITE.test(brief) ? 'frontier-website'
    : REVIEW.test(brief) ? 'frontier-review'
      : MIGRATION.test(brief) ? 'frontier-migration'
        : TEST.test(brief) ? 'frontier-test'
          : task === 'debugging' ? 'frontier-debug'
            : task === 'coding' ? 'frontier-code' : null;
  return id ? { ...SKILLS[id], id, help: '' } : null;
}

export function codingSkillPrompt(skill) {
  if (!skill || skill.help) return '';
  return '\n\nNasrinAI coding workflow: ' + skill.title + '\n'
    + skill.steps.map((step, i) => (i + 1) + '. ' + step).join('\n')
    + '\nAfter each tool result, select the next action using the current goal and the evidence returned. '
    + 'Use authorized reversible actions within the existing limits and approval rules. Never claim that a change, test or preview ran without evidence. '
    + 'If execution is unavailable, give the actual implementation or patch and identify the checks that remain.';
}
