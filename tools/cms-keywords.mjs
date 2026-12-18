// Custom keywords used by content.schema.json, which the CMS generates. This is the site-side copy of
// the CMS's keyword logic (CMS/vela/src/lib/config/{rules,jsonSchema}.ts) and must behave the same.

const isRecord = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Only the object's own keys count: names like "constructor" must not read Object.prototype. */
const own = (obj, key) => (Object.hasOwn(obj, key) ? obj[key] : undefined);

const WORD_CHAR = /[\p{L}\p{M}\p{N}]/u;
const isWordChar = (ch) => ch !== undefined && WORD_CHAR.test(ch);

/** The prefix ends on a word boundary: "At Vela" fits "At Vela Dental", "At Vel" does not. */
function endsOnWordBoundary(prefix, text) {
  const last = [...prefix].at(-1);
  const next = [...text.slice(prefix.length)][0];
  return !isWordChar(last) || !isWordChar(next);
}

function checkPrefixOf(obj, rule) {
  const value = own(obj, rule.field);
  if (value === undefined) return [];
  const target = own(obj, rule.target);
  if (typeof value !== 'string' || typeof target !== 'string' || !target.startsWith(value) || !endsOnWordBoundary(value, target)) {
    return [{ path: [rule.field], message: `must be exactly the first words of "${rule.target}"` }];
  }
  return [];
}

function checkContainedIn(obj, rule) {
  const value = own(obj, rule.field);
  if (value === undefined) return [];
  const target = own(obj, rule.target);
  const isList = Array.isArray(value);
  const phrases = isList ? value : [value];
  const skip = rule.afterField === undefined ? undefined : own(obj, rule.afterField);
  let searchIn;
  if (typeof target === 'string') searchIn = typeof skip === 'string' && target.startsWith(skip) ? target.slice(skip.length) : target;
  return phrases.flatMap((phrase, index) => {
    const path = isList ? [rule.field, index] : [rule.field];
    if (typeof phrase !== 'string' || phrase.trim() === '') return [{ path, message: 'cannot be empty' }];
    if (searchIn === undefined || !searchIn.includes(phrase)) {
      return [{ path, message: `"${phrase}" must appear word for word in "${rule.target}"` }];
    }
    return [];
  });
}

/** Same contract as the CMS: every violation, never throws. */
export function checkObjectRules(obj, rules) {
  return rules.flatMap((rule) => (rule.type === 'prefixOf' ? checkPrefixOf(obj, rule) : checkContainedIn(obj, rule)));
}

export function isCalendarDate(value) {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function rulesKeyword(rules, data) {
  const issues = isRecord(data) ? checkObjectRules(data, rules) : [];
  rulesKeyword.errors = issues.map((issue) => ({ keyword: 'x-cms-rules', message: issue.message, params: { path: issue.path } }));
  return issues.length === 0;
}

function uniqueKeyKeyword(key, data) {
  const keys = data.map((entry) => (isRecord(entry) ? entry[key] : undefined));
  const unique = new Set(keys).size === keys.length; // same rule as the CMS
  const duplicate = keys.find((k, i) => keys.indexOf(k) !== i);
  uniqueKeyKeyword.errors = unique ? [] : [{ keyword: 'x-cms-unique-key', message: `"${String(duplicate)}" is used by more than one item`, params: {} }];
  return unique;
}

export const CMS_KEYWORDS = [
  { keyword: 'x-cms-files', schemaType: 'object' },
  { keyword: 'x-cms-rules', type: 'object', schemaType: 'array', errors: true, validate: rulesKeyword },
  { keyword: 'x-cms-unique-key', type: 'array', schemaType: 'string', errors: true, validate: uniqueKeyKeyword },
  {
    keyword: 'x-cms-calendar-date',
    type: 'string',
    schemaType: 'boolean',
    validate: (enabled, data) => !enabled || isCalendarDate(data),
  },
];

export function registerCmsKeywords(ajv) {
  for (const keyword of CMS_KEYWORDS) ajv.addKeyword(keyword);
  return ajv;
}
