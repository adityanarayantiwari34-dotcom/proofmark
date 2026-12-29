import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampConfidence,
  deriveHeadline,
  extractCitationsFromSteps,
  extractJsonObject,
  filterHistory,
  formatPublicationName,
  formatSummaryForClipboard,
  isSafeHttpUrl,
  mapClaimStatus,
  mapVerdict,
  normalizeVerdictPayload,
  stripInternetMentions,
  validateClaimInput,
} from './verdict';

test('validateClaimInput rejects empty and overly short input', () => {
  assert.equal(validateClaimInput('').valid, false);
  assert.equal(validateClaimInput('   ').valid, false);
  assert.equal(validateClaimInput('Too short').valid, false);
  const ok = validateClaimInput('  NASA launched the James Webb telescope in 2021.  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'NASA launched the James Webb telescope in 2021.');
});

test('validateClaimInput rejects input exceeding max length', () => {
  const longText = 'a'.repeat(6001);
  const res = validateClaimInput(longText);
  assert.equal(res.valid, false);
  assert.match(res.error ?? '', /6,000/);
});

test('mapVerdict and mapClaimStatus normalize varied labels', () => {
  assert.equal(mapVerdict('LIKELY_TRUE'), 'verified');
  assert.equal(mapVerdict('fake'), 'false');
  assert.equal(mapVerdict('out of context'), 'misleading');
  assert.equal(mapVerdict('unknown'), 'unverified');

  assert.equal(mapClaimStatus('confirmed'), 'supported');
  assert.equal(mapClaimStatus('debunked'), 'contradicted');
  assert.equal(mapClaimStatus('partial'), 'lacks_context');
  assert.equal(mapClaimStatus('other'), 'unconfirmed');
});

test('clampConfidence bounds numbers cleanly to 0..100 integers', () => {
  assert.equal(clampConfidence(145.2), 100);
  assert.equal(clampConfidence(-12), 0);
  assert.equal(clampConfidence('84.6'), 85);
  assert.equal(clampConfidence(Number.NaN), 50);
});

test('extractJsonObject parses plain JSON and fenced JSON blocks', () => {
  assert.deepEqual(extractJsonObject('{"verdict":"false","confidence":91}'), {
    verdict: 'false',
    confidence: 91,
  });
  assert.deepEqual(
    extractJsonObject('Here is the result:\n```json\n{"verdict":"verified","confidence":88}\n```'),
    { verdict: 'verified', confidence: 88 },
  );
  assert.equal(extractJsonObject('not json at all'), null);
});

test('extractCitationsFromSteps deduplicates and filters unsafe URLs', () => {
  const steps = [
    {
      type: 'model_output',
      content: [
        {
          type: 'text',
          annotations: [
            { type: 'url_citation', url: 'https://www.reuters.com/world/story', title: 'Reuters Report' },
            { type: 'url_citation', url: 'https://www.reuters.com/world/story', title: 'Duplicate' },
            { type: 'url_citation', url: 'javascript:alert(1)', title: 'Unsafe' },
            { type: 'url_citation', url: 'https://apnews.com/article/123', title: 'AP Coverage' },
          ],
        },
      ],
    },
  ];
  const refs = extractCitationsFromSteps(steps);
  assert.equal(refs.length, 2);
  assert.equal(refs[0].publication, 'Reuters');
  assert.equal(refs[1].url, 'https://apnews.com/article/123');
});

test('isSafeHttpUrl and formatPublicationName handle valid and invalid URLs', () => {
  assert.equal(isSafeHttpUrl('https://www.nasa.gov/mission'), true);
  assert.equal(isSafeHttpUrl('data:text/html,hi'), false);
  assert.equal(formatPublicationName('https://www.bbc.co.uk/news'), 'BBC');
  assert.equal(formatPublicationName('https://www.nasa.gov/webb'), 'NASA');
  assert.equal(formatPublicationName('https://apnews.com/article/1'), 'AP News');
});

test('stripInternetMentions removes search phrasing from output copy', () => {
  assert.equal(
    stripInternetMentions('According to Google search results, the rumor is false.'),
    'the rumor is false.',
  );
  assert.equal(
    stripInternetMentions('I searched the internet and found that this quote is fabricated.'),
    'this quote is fabricated.',
  );
});

test('normalizeVerdictPayload produces complete record with defaults and clean summary', () => {
  const result = normalizeVerdictPayload(
    {
      verdict: 'false',
      confidence: 96,
      headline: 'Fabricated Eiffel Tower demolition rumor',
      summary: 'No official city announcement supports dismantling the landmark.',
      claims: [
        {
          claim: 'Paris approved permanent demolition in 2027.',
          status: 'contradicted',
          explanation: 'City authorities have issued no such approval.',
        },
      ],
      signals: {
        toneAndFraming: 'Sensationalist urgency ("BREAKING", "secretly").',
        sourceSpecificity: 'Cites unnamed officials.',
        factualConsistency: 'Contradicts public municipal plans.',
        redFlags: ['Uses urgent phrasing without named sources'],
      },
    },
    'BREAKING: Paris to dismantle Eiffel Tower.',
    [{ title: 'Official Notice', publication: 'Paris', url: 'https://www.paris.fr/' }],
    '2026-12-29T12:00:00.000Z',
    'chk-test-1',
  );

  assert.equal(result.verdictLabel, 'Likely False');
  assert.equal(result.confidence, 96);
  assert.equal(result.claims.length, 1);
  assert.equal(result.signals.redFlags.length, 1);
  assert.equal(result.references.length, 1);
  assert.match(formatSummaryForClipboard(result), /Likely False \(96% confidence\)/);
});

test('filterHistory filters by verdict and text query', () => {
  const itemA = normalizeVerdictPayload(
    { verdict: 'verified', confidence: 90, headline: 'NASA Webb orbit', summary: 'Accurate orbit data.' },
    'NASA Webb orbit',
    [],
    '2026-12-29T12:00:00.000Z',
    'a',
  );
  const itemB = normalizeVerdictPayload(
    { verdict: 'false', confidence: 95, headline: 'Miracle lemon cure', summary: 'Unproven medical hoax.' },
    'Miracle lemon cure',
    [],
    '2026-12-29T12:01:00.000Z',
    'b',
  );

  assert.equal(filterHistory([itemA, itemB], 'all').length, 2);
  assert.equal(filterHistory([itemA, itemB], 'false').length, 1);
  assert.equal(filterHistory([itemA, itemB], 'all', 'nasa')[0].id, 'a');
  assert.equal(filterHistory([itemA, itemB], 'verified', 'lemon').length, 0);
});

test('deriveHeadline trims long text on word boundaries', () => {
  const short = deriveHeadline('Short headline');
  assert.equal(short, 'Short headline');
  const long = deriveHeadline(
    'This is an intentionally long news article excerpt that exceeds the maximum single-line headline display threshold in the archive list.',
  );
  assert.ok(long.endsWith('…'));
  assert.ok(long.length <= 97);
});
