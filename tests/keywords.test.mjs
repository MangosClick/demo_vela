// The site-side copy of the CMS rule keywords must give the CMS's verdicts (run: npm test).
// Cases mirror CMS/vela tests/unit/config/verdicts.test.ts (A-C3 own keys, A-C4 word boundary).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkObjectRules } from '../tools/cms-keywords.mjs';

const prefix = [{ type: 'prefixOf', field: 'lead', target: 'text' }];
const contained = [{ type: 'containedIn', field: 'serif', target: 'text', afterField: 'lead' }];

test('a lead must end on a word boundary, as in the CMS', () => {
  assert.equal(checkObjectRules({ text: 'At Vela Dental', lead: 'At Vel' }, prefix).length, 1);
  assert.deepEqual(checkObjectRules({ text: 'At Vela Dental', lead: 'At Vela' }, prefix), []);
  assert.deepEqual(checkObjectRules({ text: 'At Vela, we care', lead: 'At Vela,' }, prefix), []);
  assert.deepEqual(checkObjectRules({ text: 'At Vela', lead: 'At Vela' }, prefix), []);
});

test('only the object’s own keys count, never Object.prototype', () => {
  const ownOnly = [{ type: 'prefixOf', field: 'constructor', target: 'text' }];
  assert.deepEqual(checkObjectRules({ text: 'At Vela' }, ownOnly), []);
  const targetFromPrototype = [{ type: 'containedIn', field: 'serif', target: 'toString' }];
  assert.equal(checkObjectRules({ serif: ['x'] }, targetFromPrototype).length, 1);
});

test('serif phrases are searched after the lead', () => {
  const obj = { text: 'Veneers enhance the shape', lead: 'Veneers', serif: ['enhance the shape'] };
  assert.deepEqual(checkObjectRules(obj, contained), []);
  assert.equal(checkObjectRules({ ...obj, serif: ['Veneers'] }, contained).length, 1);
});

test('a combining accent belongs to the word before it', () => {
  assert.equal(checkObjectRules({ text: 'Cafe\u0301 Vela', lead: 'Cafe' }, prefix).length, 1);
  assert.deepEqual(checkObjectRules({ text: 'Cafe\u0301 Vela', lead: 'Cafe\u0301' }, prefix), []);
});
