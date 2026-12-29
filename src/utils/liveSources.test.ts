import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSearchQuery,
  decodeXmlEntities,
  formatEvidenceBlock,
  mergeReferences,
  parseDuckDuckGoAbstract,
  parseGoogleNewsRss,
  parseWikipediaSearch,
  stripHtmlTags,
} from './liveSources';

test('buildSearchQuery strips sensational prefixes, stopwords, and duplicates', () => {
  const q = buildSearchQuery(
    'BREAKING: Paris city officials have secretly approved plans to permanently dismantle the Eiffel Tower in 2027!',
  );
  assert.ok(!/breaking|secretly|the|have/i.test(q));
  assert.match(q, /Paris/i);
  assert.match(q, /Eiffel/i);
  assert.match(q, /Tower/i);
  assert.ok(q.split(' ').length <= 10);
});

test('decodeXmlEntities and stripHtmlTags safely flatten markup', () => {
  assert.equal(decodeXmlEntities('Tom &amp; Jerry &quot;Live&quot; &#39;26'), 'Tom & Jerry "Live" \'26');
  assert.equal(stripHtmlTags('<b>James</b> <span class="x">Webb</span> Telescope'), 'James Webb Telescope');
});

test('parseGoogleNewsRss extracts safe articles and strips trailing outlet names', () => {
  const xml = `
    <rss><channel>
      <item>
        <title>Eiffel Tower remains open amid hoax rumor - Reuters</title>
        <link>https://www.reuters.com/world/eiffel-rumor</link>
        <pubDate>Mon, 29 Dec 2026 10:00:00 GMT</pubDate>
        <source url="https://www.reuters.com">Reuters</source>
      </item>
      <item>
        <title>Unsafe Link - BadSource</title>
        <link>javascript:alert(1)</link>
        <pubDate>Mon, 29 Dec 2026 10:00:00 GMT</pubDate>
      </item>
    </channel></rss>
  `;
  const parsed = parseGoogleNewsRss(xml, 5);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].title, 'Eiffel Tower remains open amid hoax rumor');
  assert.equal(parsed[0].publication, 'Reuters');
  assert.equal(parsed[0].url, 'https://www.reuters.com/world/eiffel-rumor');
});

test('parseWikipediaSearch returns clean URLs and stripped snippets', () => {
  const entries = parseWikipediaSearch({
    query: {
      search: [
        {
          title: 'James Webb Space Telescope',
          snippet: 'The <span class="searchmatch">James Webb</span> launched in 2021.',
        },
      ],
    },
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].url, 'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope');
  assert.equal(entries[0].snippet, 'The James Webb launched in 2021.');
});

test('parseDuckDuckGoAbstract handles valid and empty payloads', () => {
  assert.equal(parseDuckDuckGoAbstract({}), null);
  const parsed = parseDuckDuckGoAbstract({
    Heading: 'JWST',
    Abstract: 'Infrared space observatory.',
    AbstractURL: 'https://en.wikipedia.org/wiki/JWST',
  });
  assert.equal(parsed?.heading, 'JWST');
  assert.equal(parsed?.url, 'https://en.wikipedia.org/wiki/JWST');
});

test('formatEvidenceBlock and mergeReferences combine articles and encyclopedia entries cleanly', () => {
  const articles = [
    {
      title: 'NASA confirms JWST orbit',
      publication: 'AP News',
      publishedAt: 'Dec 2026',
      url: 'https://apnews.com/jwst',
    },
  ];
  const wiki = [
    {
      title: 'James Webb Space Telescope',
      snippet: 'Launched December 25, 2021.',
      url: 'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope',
    },
  ];
  const block = formatEvidenceBlock(articles, wiki, null);
  assert.match(block, /Recent reporting:/);
  assert.match(block, /Reference records:/);

  const refs = mergeReferences(articles, wiki, 5);
  assert.equal(refs.length, 2);
  assert.equal(refs[0].publication, 'AP News');
  assert.equal(refs[1].publication, 'Wikipedia');
});
