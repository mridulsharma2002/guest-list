import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCode, normCode, cleanTitle, checkVote, tally } from '../src/poll.js';

globalThis.localStorage = { getItem: () => null, setItem() {} };
const { isOn, nextChange, DEFAULTS } = await import('../public/settings.js');

test('codes are 6 chars, no lookalikes, and normalise', () => {
  for (let i = 0; i < 200; i++) { const c = newCode(); assert.match(c, /^[A-HJKMNP-Z2-9]{6}$/); assert.equal(normCode(c.toLowerCase()), c); }
  assert.equal(normCode('ABC10O'), null);
  assert.equal(normCode('../x'), null);
});

test('titles are trimmed, stripped and capped', () => {
  assert.equal(cleanTitle('  <b>hi</b>  there '), 'bhi/b there');
  assert.equal(cleanTitle(''), 'What should be on the list?');
  assert.equal(cleanTitle('x'.repeat(99)).length, 60);
});

test('votes are validated', () => {
  const voter = '0f3c2a4e-1111-4222-8333-944455556666';
  assert.equal(checkVote({ voter, role: 'student', apps: ['phone', 'maps', 'phone'] }).vote.apps.join(), 'maps,phone');
  assert.equal(checkVote({ voter, role: 'principal', apps: [] }).ok, false);
  assert.equal(checkVote({ voter, role: 'student', apps: ['hack'] }).ok, false);
  assert.equal(checkVote({ voter: 'x', role: 'student', apps: [] }).ok, false);
  assert.equal(checkVote({ voter, role: 'student', apps: 'phone' }).ok, false);
  assert.equal(checkVote(null).ok, false);
});

test('tally finds what every group agrees on', () => {
  const t = tally([
    { role: 'student', apps: ['phone', 'messages', 'music'] },
    { role: 'student', apps: ['phone', 'music'] },
    { role: 'parent', apps: ['phone', 'messages'] },
  ]);
  assert.equal(t.total, 3);
  assert.equal(t.roles.student.apps.music, 2);
  assert.deepEqual(t.agreed, ['phone']); // messages: 50% of students is not more than half
  assert.equal(t.rolesVoted, 2);
  assert.deepEqual(tally([{ role: 'student', apps: ['phone'] }]).agreed, []); // needs two groups
});

test('school hours: same day and overnight windows', () => {
  const s = { ...DEFAULTS, start: '08:30', end: '15:00', days: [1, 2, 3, 4, 5] };
  const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi);
  assert.equal(isOn(s, at(2026, 11, 26, 9, 0)), true);   // Thu 9:00
  assert.equal(isOn(s, at(2026, 11, 26, 15, 0)), false); // end is exclusive
  assert.equal(isOn(s, at(2026, 11, 28, 10, 0)), false); // Sat
  assert.equal(nextChange(s, at(2026, 11, 26, 9, 0)).getHours(), 15);
  const fri = nextChange(s, at(2026, 11, 27, 16, 0));      // Fri after school -> Mon 8:30
  assert.equal(fri.getDay(), 1); assert.equal(fri.getHours(), 8); assert.equal(fri.getMinutes(), 30);
  const night = { ...s, start: '22:00', end: '07:00', days: [0, 1, 2, 3, 4] };
  assert.equal(isOn(night, at(2026, 11, 26, 23, 0)), true);  // Thu night
  assert.equal(isOn(night, at(2026, 11, 27, 6, 0)), true);   // Fri early = Thu's window
  assert.equal(isOn(night, at(2026, 11, 28, 6, 0)), false);  // Sat early = Fri's window, Fri not listed
  assert.equal(isOn({ ...s, start: '09:00', end: '09:00' }, at(2026, 11, 26, 9, 0)), false);
});

test('day labels', async () => {
  const { fmtDays } = await import('../public/settings.js');
  assert.equal(fmtDays([1, 2, 3, 4, 5]), 'Mon to Fri');
  assert.equal(fmtDays([6, 1, 2, 3, 4, 5]), 'Mon to Sat');
  assert.equal(fmtDays([0, 1, 2, 3, 4, 5, 6]), 'every day');
  assert.equal(fmtDays([1, 3]), 'Mon, Wed');
  assert.equal(fmtDays([6, 0]), 'Sat, Sun');
  assert.equal(fmtDays([0, 1, 2, 3, 4]), 'Sun to Thu');
});
