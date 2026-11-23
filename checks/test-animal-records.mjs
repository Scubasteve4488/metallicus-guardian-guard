// Tests for the Animal records prototype's search and totals (assets/js/animal-records.js).
// Run: node checks/test-animal-records.mjs .
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const ROOT = path.resolve(process.argv[2] || '.');
const require = createRequire(import.meta.url);
const AR = require(path.join(ROOT, 'assets/js/animal-records.js'));
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/data/animal-records/co.json'), 'utf8'));
let pass = 0, fail = 0;
function ok(name, cond) { cond ? pass++ : (fail++, console.log('FAIL ' + name)); }

// norm and classLetter
ok('norm strips punctuation and case', AR.norm('  1-800-PET-Taxi, Denver!') === '1 800 pet taxi denver');
ok('classLetter breeder', AR.classLetter('Class A - Breeder') === 'A');
ok('classLetter empty', AR.classLetter('') === '');

// search on a tiny fixture
const fx = [
  { name: 'Alpha Kennels LLC', cert: '84-A-0001', type: 'Class A - Breeder', cities: ['Denver'], sites: ['Alpha Kennels'], insp: [
    { d: '2024-05-01', t: 'ROUTINE INSPECTION', dir: 1, crit: 0, non: 2, tm: 0 },
    { d: '2022-01-10', t: 'ATTEMPTED INSPECTION', dir: 0, crit: 0, non: 1, tm: 1 } ] },
  { name: 'Beta Zoo', cert: '84-C-0002', type: 'Class C - Exhibitor', cities: ['Pueblo'], sites: ['Beta Zoo'], insp: [] }
];
ok('search by city', AR.search(fx, 'denver', '').length === 1);
ok('search every word must match', AR.search(fx, 'alpha pueblo', '').length === 0);
ok('search by certificate', AR.search(fx, '84-C-0002', '')[0].name === 'Beta Zoo');
ok('type filter', AR.search(fx, '', 'C').length === 1 && AR.search(fx, '', 'R').length === 0);
ok('empty query returns all', AR.search(fx, '', '').length === 2);
const s = AR.summarise(fx[0]);
ok('summary counts', s.inspections === 2 && s.attempted === 1 && s.direct === 1 && s.critical === 0 && s.nonCritical === 3 && s.teachable === 1);
ok('summary dates', s.first === '2022-01-10' && s.last === '2024-05-01');
ok('summary of none', AR.summarise(fx[1]).inspections === 0 && AR.summarise(fx[1]).first === '');

// the real file: shape and the things we promised to leave out
ok('meta counts match', data.meta.licensees === data.licensees.length &&
  data.meta.inspections === data.licensees.reduce((n, g) => n + g.insp.length, 0));
const flat = JSON.stringify(data);
ok('no narrative text field', !/"narrative"/.test(flat));
ok('no address or zip field', !/"(addr|address|zip|pdf_customer_addr|web_zip)"/.test(flat));
const street = /\b\d{2,6}\s+\w+(\s\w+)?\s+(st|street|rd|road|ave|avenue|blvd|dr|drive|ln|lane|hwy|highway|ct|court)\b/i;
ok('no street-address-looking site name', !data.licensees.some(g => (g.sites || []).some(x => street.test(x))));
ok('every inspection has a date and type key', data.licensees.every(g => g.insp.every(i => 'd' in i && 't' in i)));
ok('links are https to known hosts', data.licensees.every(g => g.insp.every(i =>
  (!i.dc || i.dc.startsWith('https://www.documentcloud.org/')) &&
  (!i.pdf || /^https:\/\/aphis[a-z0-9.-]*\.(force|documentforce)\.com\//.test(i.pdf)))));
ok('all are Colorado sorted by name', data.meta.state === 'Colorado' &&
  data.licensees.every((g, i, a) => i === 0 || a[i - 1].name.toLowerCase() <= g.name.toLowerCase()));
ok('real search finds Denver rows', AR.search(data.licensees, 'denver', '').length > 5);

console.log(`animal-records: ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
