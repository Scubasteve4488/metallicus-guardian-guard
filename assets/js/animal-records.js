/* Animal records prototype (2026-11-23). Read-only.
   Loads one same-origin JSON file built from public USDA inspection records
   (docs/animal-records/build-data.py). Nothing typed here is stored or sent anywhere.
   Every string from the data file is written with textContent, never as HTML. */
(function (root) {
  'use strict';

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  /* "Class A - Breeder" -> "A". An empty type stays "". */
  function classLetter(type) {
    var m = /^Class\s+([A-Z])\b/.exec(String(type || ''));
    return m ? m[1] : '';
  }

  function haystack(g) {
    return norm([g.name, g.cert, (g.cities || []).join(' '), (g.sites || []).join(' ')].join(' '));
  }

  /* Every typed word must appear somewhere in the name, certificate, city or site name. */
  function search(licensees, query, letter) {
    var words = norm(query).split(' ').filter(Boolean);
    var out = [];
    for (var i = 0; i < licensees.length; i++) {
      var g = licensees[i];
      if (letter && classLetter(g.type) !== letter) continue;
      var h = haystack(g), ok = true;
      for (var w = 0; w < words.length; w++) if (h.indexOf(words[w]) === -1) { ok = false; break; }
      if (ok) out.push(g);
    }
    return out;
  }

  /* Plain totals of USDA's own counts. No score, no rating. */
  function summarise(g) {
    var s = { inspections: 0, attempted: 0, direct: 0, critical: 0, nonCritical: 0, teachable: 0, first: '', last: '' };
    var list = g.insp || [];
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      s.inspections++;
      if (/ATTEMPTED/i.test(x.t || '')) s.attempted++;
      s.direct += x.dir || 0; s.critical += x.crit || 0; s.nonCritical += x.non || 0; s.teachable += x.tm || 0;
      if (x.d) { if (!s.first || x.d < s.first) s.first = x.d; if (!s.last || x.d > s.last) s.last = x.d; }
    }
    return s;
  }

  var api = { norm: norm, classLetter: classLetter, search: search, summarise: summarise };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.AnimalRecords = api;

  var form = document.getElementById('ar-form');
  if (!form) return;
  var q = document.getElementById('ar-q');
  var typeSel = document.getElementById('ar-type');
  var status = document.getElementById('ar-status');
  var out = document.getElementById('ar-results');
  var metaBox = document.getElementById('ar-meta');
  var DATA_URL = '/assets/data/animal-records/co.json';
  var PAGE = 25;
  var data = null, shown = 0, current = [];

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text) {
    var a = el('a', null, text);
    a.href = href; a.rel = 'noopener noreferrer'; a.target = '_blank';
    return a;
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function inspectionRow(x) {
    var li = el('li', 'ar-insp');
    li.appendChild(el('div', 'ar-insp-h', (x.d || 'No date') + ' · ' + (x.t || 'Inspection type not recorded')));
    var counts = 'USDA’s counts: Direct ' + (x.dir || 0) + ' · Critical ' + (x.crit || 0) +
      ' · Non-critical ' + (x.non || 0) + ' · Teachable moments ' + (x.tm || 0);
    if (typeof x.animals === 'number') counts += ' · Animals counted: ' + x.animals;
    li.appendChild(el('div', 'ar-insp-c', counts));
    if (x.cit && x.cit.length) {
      var ul = el('ul', 'ar-cit');
      for (var i = 0; i < x.cit.length; i++) {
        var c = x.cit[i];
        var t = 'Section ' + c.code + ': ' + c.desc;
        if (c.kind) t += ' (' + c.kind + ')';
        if (c.repeat) t += ' (marked as a repeat)';
        ul.appendChild(el('li', null, t));
      }
      li.appendChild(ul);
    }
    if (x.sp && x.sp.length) {
      var sp = [];
      for (var k = 0; k < x.sp.length && k < 6; k++) sp.push(x.sp[k][1] + ' ' + String(x.sp[k][0]).toLowerCase());
      if (x.sp.length > 6) sp.push('and ' + (x.sp.length - 6) + ' more kinds');
      li.appendChild(el('div', 'ar-insp-s', 'Animals listed: ' + sp.join(', ')));
    }
    var links = el('div', 'ar-insp-l');
    if (x.dc) links.appendChild(link(x.dc, 'Read the full report (DocumentCloud copy)'));
    if (x.pdf) { if (x.dc) links.appendChild(document.createTextNode(' · ')); links.appendChild(link(x.pdf, 'USDA’s own link')); }
    if (!x.dc && !x.pdf) links.textContent = 'No report link on record.';
    li.appendChild(links);
    return li;
  }

  function card(g) {
    var s = summarise(g);
    var box = el('article', 'ac-block ar-item');
    box.appendChild(el('h3', null, g.name || 'Name not recorded'));
    var kind = g.type || 'Licence type not recorded';
    var where = (g.cities && g.cities.length) ? g.cities.join(', ') + ', Colorado' : 'Colorado';
    box.appendChild(el('p', 'ar-sub', kind + ' · ' + where + (g.cert ? ' · Certificate ' + g.cert : '')));
    var line = plural(s.inspections, 'inspection', 'inspections') + ' on record';
    if (s.first) line += ', ' + (s.first === s.last ? 'on ' + s.first : s.first + ' to ' + s.last);
    line += '.';
    if (s.attempted) line += ' ' + plural(s.attempted, 'of them was', 'of them were') + ' an attempted inspection.';
    box.appendChild(el('p', 'ar-line', line));
    box.appendChild(el('p', 'ar-line', 'USDA’s counts across those reports: Direct ' + s.direct + ' · Critical ' + s.critical +
      ' · Non-critical ' + s.nonCritical + ' · Teachable moments ' + s.teachable + '.'));
    var d = el('details', 'ar-more');
    d.appendChild(el('summary', null, 'Show each inspection'));
    var filled = false;
    d.addEventListener('toggle', function () {
      if (!d.open || filled) return;
      filled = true;
      var ul = el('ul', 'ar-insps');
      for (var i = 0; i < g.insp.length; i++) ul.appendChild(inspectionRow(g.insp[i]));
      d.appendChild(ul);
    });
    box.appendChild(d);
    return box;
  }

  function renderMore() {
    var end = Math.min(shown + PAGE, current.length);
    for (var i = shown; i < end; i++) out.insertBefore(card(current[i]), out.querySelector('.ar-morebtn'));
    shown = end;
    var btn = out.querySelector('.ar-morebtn');
    if (btn) btn.hidden = shown >= current.length;
  }

  function run() {
    if (!data) return;
    var text = q.value, letter = typeSel.value;
    out.textContent = '';
    if (!norm(text) && !letter) {
      status.textContent = 'Type a name or a city, or pick a licence type.';
      out.hidden = true;
      return;
    }
    current = search(data.licensees, text, letter);
    shown = 0;
    out.hidden = false;
    if (!current.length) {
      status.textContent = 'No Colorado licence holder in this file matches that. That is not a finding, good or bad: check the spelling, or search USDA’s own tool.';
      return;
    }
    status.textContent = plural(current.length, 'licence holder matches', 'licence holders match') + '.';
    var btn = el('button', 'btn btn-o ar-morebtn', 'Show more');
    btn.type = 'button';
    btn.addEventListener('click', renderMore);
    out.appendChild(btn);
    renderMore();
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
  typeSel.addEventListener('change', run);

  status.textContent = 'Loading the Colorado file…';
  fetch(DATA_URL, { credentials: 'omit' }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }).then(function (d) {
    data = d;
    var m = d.meta || {};
    metaBox.textContent = m.state + ': ' + m.licensees + ' licence holders and ' + m.inspections + ' inspections, dated ' +
      m.first_inspection + ' to ' + m.last_inspection + '. Copied on ' + m.source_commit_date +
      ' from the Data Liberation Project’s collection of USDA reports.';
    status.textContent = 'Type a name or a city, or pick a licence type.';
    if (norm(q.value) || typeSel.value) run();
  }).catch(function () {
    status.textContent = 'The records file did not load, so nothing can be shown. This is a failed load, not an empty record. Try again, or use USDA’s own tool.';
  });
})(typeof window !== 'undefined' ? window : this);
