'use strict';
const E = Engine,
  $ = (id) => document.getElementById(id);
const icons = {
  shield: '<path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z"/><path d="m8.5 11.5 2.5 2.4 4.5-5"/>',
  book: '<path d="M12 6c-3-2-6-2.5-10-2v15c4-.5 7 0 10 2 3-2 6-2.5 10-2V4c-4-.5-7 0-10 2v15"/>',
  upload: '<path d="M12 16V3M6.5 8.5 12 3l5.5 5.5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  download: '<path d="M12 3v13m-5.5-5.5L12 16l5.5-5.5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  tune: '<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.25"/><circle cx="15" cy="17" r="2.25"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.2"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  compare: '<rect x="4" y="3" width="14" height="18" rx="2"/><path d="M8 8h6m-6 4h3m2 4 3 3 6-7"/>',
  trend: '<path d="m2 6 8 8 4-4 8 8m0-7v7h-7"/>',
  reset: '<path d="M3 5v5h5m-5 0a9 9 0 1 1 2 8m7-11v6l4 2"/>',
  coins:
    '<ellipse cx="10" cy="6" rx="7" ry="3"/><path d="M3 6v5c0 2 3 3 7 3M3 11v5c0 2 3 3 6 3M17 6v3"/><circle cx="16.5" cy="16" r="5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4"/>',
  database:
    '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
};
function icon(k, n = 16) {
  return (
    '<i aria-hidden="true"><svg width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">' +
    icons[k] +
    '</svg></i>'
  );
}
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)));

const number = (n) => (n == null ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: 6 }));
const pct = (n) => (n == null ? '—' : number(n) + '%');
let offset = 8;
const stamp = (t) => (t == null ? '' : new Date(t + offset * 3600000).toISOString());
const fmt = (t, from = 5, to = 16) =>
  t == null ? '—' : stamp(t).slice(from, to).replace('T', ' ');
const hm = (t) => fmt(t, 11, 16),
  zone = () => (offset ? 'UTC+8' : 'UTC');
const elapsed = (a, b) => {
  const s = Math.round((b.timestamp - a.timestamp) / 1000);
  return s < 60
    ? s + t('seconds')
    : s < 3600
      ? E.round(Math.round(s / 6) / 10) + t('minutes')
      : Math.round(s / 360) / 10 + t('hours');
};
const tone = (k) =>
  k === 'drop'
    ? ['coral', 'trend']
    : k === 'balance'
      ? ['amber', 'coins']
      : ['iris', k === 'compare' || k === 'conflict' ? 'compare' : 'reset'];
const glyph = (color, name) => '<span class="glyph ' + color + '">' + icon(name, 19) + '</span>';
// pack holds all imported readings. points and result only include the current
// window and time interval. Table filters and paging never affect the report.
let pack,
  mode,
  meter = 10080,
  points,
  result,
  threshold = 15,
  minutes = 15,
  manual = [],
  page = 0,
  reverse = true,
  toastTimer;
let flagPage = 0,
  bySample = false,
  range = null;
const pageSize = 10;
function toast(t) {
  $('toast').textContent = t;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4100);
}
function closeModal() {
  $('modal').close();
}
function modal(title, html) {
  $('dialog-title').textContent = title;
  $('content').innerHTML = html;
  if (!$('modal').open) $('modal').showModal();
  $('modal').scrollTop = 0;
}
$('close').onclick = closeModal;
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal')) {
    const b = e.target.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      closeModal();
  }
});
// Replace the active dataset only after the entire batch has passed validation.
function loadData(next, kind) {
  pack = next;
  mode = kind;
  manual = [];
  range = null;
  const span = next.data.at(-1).timestamp - next.data[0].timestamp;
  bySample =
    span > 6 * 3600000 &&
    next.data.some((p, i) => i > 0 && p.timestamp - next.data[i - 1].timestamp > span / 5);
  meter = pack.data.some((p) => p.windowMinutes === 10080) ? 10080 : 300;
  reverse = true;
  $('filter').value = 'all';
  closeModal();
  render();
}
/** Recompute the analysis when the window, selection, or rules change. */
function render() {
  page = 0;
  flagPage = 0;
  points = pack.data.filter(
    (p) =>
      p.windowMinutes === meter && (!range || (p.timestamp >= range[0] && p.timestamp <= range[1])),
  );
  result = E.analyze(
    points,
    threshold,
    minutes,
    manual.filter(
      (v) =>
        v.windowMinutes === meter &&
        (!range || (v.timestamp >= range[0] && v.timestamp <= range[1])),
    ),
  );
  paint();
}

// Language changes only repaint the view. Keep the active range, pages and comparisons.
function paint() {
  const first = points[0],
    last = points.at(-1);
  $('source').innerHTML =
    (mode === 'sample'
      ? t('sample')
      : mode === 'case'
        ? t('case')
        : mode === 'manual'
          ? t('manual')
          : t('imported')) + icon('down', 13);
  $('source').classList.toggle('live', mode === 'import' || mode === 'manual');
  $('period').innerHTML =
    icon('calendar', 15) +
    fmt(first.timestamp, 0) +
    ' – ' +
    (fmt(first.timestamp, 0, 10) === fmt(last.timestamp, 0, 10)
      ? hm(last.timestamp)
      : fmt(last.timestamp, 0)) +
    ' <button id="tz" title="' +
    t('zone') +
    '">' +
    zone() +
    '</button> · ' +
    number(points.length) +
    (points.length === 1 ? t('singleSample') : t('samples')) +
    ' <button id="range">' +
    (range ? t('rangeOn') : t('range')) +
    '</button>';
  $('range').onclick = chooseRange;
  $('tz').onclick = () => {
    offset = offset ? 0 : 8;
    render();
  };
  $('notice').hidden = mode === 'sample';
  const s = pack.stats;
  $('notice').innerHTML =
    mode === 'case'
      ? t('caseIntro') + '<button id="clear">' + t('returnDemo') + '</button>'
      : (mode === 'manual' ? t('manualCount') : t('importCount')) +
        number(pack.data.length) +
        (pack.data.length === 1 ? t('singleAcross') : t('across')) +
        s.duplicate +
        t('endSentence') +
        (s.invalid + s.skipped + s.badOptional > 0 ? t('invalidImport') : '') +
        '<button id="details">' +
        t('details') +
        '</button><button id="clear">' +
        t('clear') +
        '</button>';
  $('clear').onclick = () => loadData(sample(), 'sample');
  if ($('details')) {
    if (mode === 'manual') {
      $('details').textContent = t('edit');
      $('details').onclick = () => pairDialog(true);
    } else $('details').onclick = importStats;
  }
  document.querySelectorAll('[data-meter]').forEach((btn) => {
    btn.disabled = !pack.data.some((p) => p.windowMinutes === +btn.dataset.meter);
    btn.setAttribute('aria-pressed', +btn.dataset.meter === meter);
    btn.onclick = () => {
      meter = +btn.dataset.meter;
      range = null;
      $('filter').value = 'all';
      render();
    };
  });
  function stat(name, value, unit = '') {
    return (
      '<div class="stat"><small>' +
      name +
      '</small><strong>' +
      value +
      '<span class="unit">' +
      unit +
      '</span></strong></div>'
    );
  }
  let max = null;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (
      !a.ambiguous &&
      !b.ambiguous &&
      a.timestamp !== b.timestamp &&
      a.resetAt === b.resetAt &&
      b.timestamp - a.timestamp <= minutes * 60000 &&
      !(a.resetAt && a.timestamp < a.resetAt && b.timestamp >= a.resetAt)
    )
      max = Math.max(max ?? 0, E.round(a.remaining - b.remaining));
  }
  $('stats').innerHTML = [
    stat(
      t('lastRemaining'),
      last.ambiguous ? t('conflict') : number(last.remaining),
      last.ambiguous ? '' : '%',
    ),
    stat(t('maxDrop'), number(max), max == null ? '' : t('pp')),
    stat(t('lastBalance'), last.ambiguous ? '—' : number(last.balance)),
  ].join('<span class="sep"></span>');
  $('stats').children[2].title = t('gapHint') + minutes + t('gapEnd');
  $('flag-count').textContent = number(result.flags.length);
  $('plot-note').innerHTML =
    points.length > 1
      ? '<button id="axis" title="' +
        t('axisHint') +
        minutes +
        t('axisEnd') +
        '">' +
        (bySample ? t('bySample') : t('byTime')) +
        ' ⇄</button>'
      : t('single');
  if ($('axis'))
    $('axis').onclick = () => {
      bySample = !bySample;
      render();
    };
  draw();
  renderFlags();
  renderChecks();
  renderTable();
}
function describe(f) {
  const { a, b, kind, manual } = f;
  if (kind === 'balance')
    return number(a.balance) + ' → ' + number(b.balance) + t('creditChange') + pct(b.remaining);
  if (kind === 'spent')
    return a.resetCount + ' → ' + b.resetCount + t('spentChange') + pct(b.remaining);
  if (kind === 'flip' || kind === 'back') return fmt(a.resetAt) + ' → ' + fmt(b.resetAt);
  if (kind === 'compare')
    return t('pageValue') + pct(manual.remaining) + ' · ' + t('logged') + pct(b.remaining);
  if (kind === 'drop')
    return dropDescription(elapsed(a, b), number(E.round(a.remaining - b.remaining)));
  return pct(a.remaining) + ' → ' + pct(b.remaining);
}
function renderFlags() {
  const flags = result.flags;
  const items = flags.slice(flagPage * 25, flagPage * 25 + 25);
  const multi = fmt(points[0].timestamp, 0, 10) !== fmt(points.at(-1).timestamp, 0, 10);
  $('flags').innerHTML =
    items
      .map(
        (f, i) =>
          '<button class="flag" data-flag="' +
          (i + flagPage * 25) +
          '">' +
          glyph(...tone(f.kind)) +
          '<span class="text"><span class="spread"><strong>' +
          flagName(f.kind) +
          '</strong><time>' +
          (multi ? fmt(f.b.timestamp) : hm(f.b.timestamp)) +
          '</time></span><span class="desc">' +
          describe(f) +
          '</span></span>' +
          icon('right', 15) +
          '</button>',
      )
      .join('') ||
    '<div class="empty">' +
      icon('check', 28) +
      '<strong>' +
      (points.length === 1 ? t('needMore') : t('noFlags')) +
      '</strong>' +
      (points.length === 1 ? t('needHint') : t('noFlagsHint')) +
      '</div>';
  if (flags.length > 25) {
    $('flags').insertAdjacentHTML(
      'beforeend',
      '<div class="spread"><button id="fp">' +
        t('previousGroup') +
        '</button>' +
        (flagPage + 1) +
        ' / ' +
        Math.ceil(flags.length / 25) +
        '<button id="fn">' +
        t('nextGroup') +
        '</button></div>',
    );
    $('fp').disabled = !flagPage;
    $('fn').disabled = (flagPage + 1) * 25 >= flags.length;
    $('fp').onclick = () => {
      flagPage--;
      renderFlags();
    };
    $('fn').onclick = () => {
      flagPage++;
      renderFlags();
    };
  }
  $('flags').scrollTop = 0;
  document.querySelectorAll('[data-flag]').forEach((btn) => {
    const f = flags[+btn.dataset.flag];
    btn.onclick = () => detail(f.i, f);
    btn.onmouseenter = () => mark(f.i);
    btn.onmouseleave = unmark;
    btn.onfocus = () => mark(f.i);
    btn.onblur = unmark;
  });
}
function chooseRange() {
  const all = pack.data.filter((p) => p.windowMinutes === meter);
  modal(
    t('rangeTitle'),
    '<p>' +
      t('rangeCount') +
      all.length +
      t('rangeZone') +
      zone() +
      t('rangeDesc') +
      '</p>' +
      '<form id="rangeForm"><label>' +
      t('from') +
      '<input id="minDate" type="datetime-local" step="0.001" value="' +
      stamp(points[0].timestamp).slice(0, 23) +
      '" required></label>' +
      '<label>' +
      t('to') +
      '<input id="maxDate" type="datetime-local" step="0.001" value="' +
      stamp(points.at(-1).timestamp).slice(0, 23) +
      '" required></label>' +
      '<p class="error" id="rangeError"></p><div class="actions"><button type="button" class="btn" id="allDates">' +
      t('allDates') +
      '</button><button class="btn primary">' +
      t('applyRange') +
      '</button></div></form>',
  );
  $('allDates').onclick = () => {
    range = null;
    closeModal();
    render();
  };
  $('rangeForm').onsubmit = (e) => {
    e.preventDefault();
    const tz = offset ? '+08:00' : 'Z';
    const lo = E.time($('minDate').value + tz),
      hi = E.time($('maxDate').value + tz);
    if (!lo || !hi || lo > hi || !all.some((p) => p.timestamp >= lo && p.timestamp <= hi)) {
      $('rangeError').textContent = t('emptyRange');
      return;
    }
    range = [lo, hi];
    closeModal();
    render();
  };
}
/** The visible rows link back to the original indices used by the chart. */
function renderTable() {
  const f = $('filter').value;
  const ids = points
    .map((p, i) => i)
    .filter((i) => {
      const a = points[i - 1],
        p = points[i];
      if (f === 'alert') return result.byIndex.has(i);
      if (f === 'credit')
        return a && a.balance != null && p.balance != null && a.balance !== p.balance;
      if (f === 'reset')
        return a && a.resetAt != null && p.resetAt != null && a.resetAt !== p.resetAt;
      return true;
    });
  if (reverse) ids.reverse();
  $('sort').textContent = t('sampleTime') + ' ' + (reverse ? '↓' : '↑');
  const total = ids.length,
    pages = Math.max(1, Math.ceil(total / pageSize));
  page = Math.max(0, Math.min(page, pages - 1));
  const start = page * pageSize;
  $('records').innerHTML =
    ids
      .slice(start, start + pageSize)
      .map((i) => {
        const p = points[i],
          a = points[i - 1],
          flags = result.byIndex.get(i) || [];
        const crossing =
          a &&
          (a.resetAt !== p.resetAt ||
            (a.resetAt && a.timestamp < a.resetAt && p.timestamp >= a.resetAt));
        const d = a ? E.round(p.remaining - a.remaining) : 0;
        const delta =
          !a || a.ambiguous || p.ambiguous || a.timestamp === p.timestamp
            ? '—'
            : crossing
              ? t('changed')
              : p.timestamp - a.timestamp > minutes * 60000
                ? t('gap')
                : d === 0
                  ? t('flat')
                  : '<span class="' +
                    (d < 0 ? 'minus' : 'positive') +
                    '">' +
                    (d > 0 ? '+' : '') +
                    number(d) +
                    t('pointsUnit') +
                    '</span>';
        const tag = flags.length
          ? '<span class="tag ' +
            tone(flags[0].kind)[0] +
            '">' +
            flagName(flags[0].kind) +
            (flags.length > 1 ? ' +' + (flags.length - 1) : '') +
            '</span>'
          : '<span class="faint">—</span>';
        return (
          '<tr data-idx="' +
          i +
          '"><td><button title="' +
          t('view') +
          '">' +
          fmt(p.timestamp, 5, 19) +
          '</button></td><td><div class="measure"><span class="track"><b style="width:' +
          p.remaining +
          '%"></b></span>' +
          pct(p.remaining) +
          '</div></td><td class="muted">' +
          delta +
          '</td><td>' +
          fmt(p.resetAt) +
          '</td><td>' +
          number(p.balance) +
          '</td><td>' +
          tag +
          '</td><td>' +
          icon('right', 15) +
          '</td></tr>'
        );
      })
      .join('') || '<tr><td colspan="7" class="empty">' + t('emptyFilter') + '</td></tr>';
  $('row-count').textContent = number(total);
  $('position').textContent = total
    ? t('fromRow') +
      (start + 1) +
      '–' +
      Math.min(start + pageSize, total) +
      t('ofRows') +
      number(total) +
      t('endRows')
    : t('noRows');
  $('pages').textContent = page + 1 + ' / ' + pages;
  $('prev').disabled = page === 0;
  $('next').disabled = page + 1 === pages;
  document
    .querySelectorAll('tr[data-idx]')
    .forEach((r) => (r.onclick = () => detail(+r.dataset.idx)));
}
$('sort').onclick = () => {
  reverse = !reverse;
  page = 0;
  renderTable();
};
$('filter').onchange = () => {
  page = 0;
  renderTable();
};
$('prev').onclick = () => {
  page--;
  renderTable();
};
$('next').onclick = () => {
  page++;
  renderTable();
};
function detail(i, choice) {
  const f = choice ?? result.byIndex.get(i)?.[0],
    p = points[i],
    a = f?.a ?? points[i - 1];
  const row = (name, l, r, head = '') =>
    '<div class="detail ' +
    head +
    '"><span>' +
    name +
    '</span><span>' +
    l +
    '</span><span>' +
    r +
    '</span></div>';
  const note = f
    ? '<div class="callout"><strong>' +
      describe(f) +
      '</strong><br>' +
      flagAdvice(f.kind) +
      '</div>'
    : '';
  const manualView = f?.manual;
  const left = manualView ?? a;
  const fields =
    row(
      t('field'),
      manualView ? t('usagePage') : f?.kind === 'drop' ? t('startReading') : t('prior'),
      t('current'),
      'head',
    ) +
    row(t('sampleTime'), fmt(left?.timestamp, 5, 19), fmt(p.timestamp, 5, 19)) +
    row(t('remaining'), pct(left?.remaining), pct(p.remaining)) +
    row(t('expected'), fmt(left?.resetAt, 5, 19), fmt(p.resetAt, 5, 19)) +
    row(t('balance'), number(left?.balance), number(p.balance)) +
    row(t('available'), number(left?.resetCount), number(p.resetCount));
  let extra = '';
  if (f?.kind === 'flip') {
    let j = i - 1;
    while (j > 0 && points[j - 1].resetAt === points[i - 1].resetAt) j--;
    const context = points.slice(Math.max(0, j - 1), Math.min(points.length, i + 2));
    extra =
      '<section><h3>' +
      t('context') +
      '</h3>' +
      context
        .map((v) =>
          row(fmt(v.timestamp, 5, 19), pct(v.remaining), t('resetLabel') + fmt(v.resetAt)),
        )
        .join('') +
      '</section>';
  }
  modal(
    f ? flagName(f.kind) : t('detail'),
    '<p>' +
      t(meter === 10080 ? 'weekMeter' : 'shortMeter') +
      ' · ' +
      fmt(p.timestamp, 0, 10) +
      ' · ' +
      zone() +
      ' · ' +
      { log: t('log'), snapshot: t('snapshot'), csv: t('csv'), manual: t('manual') }[p.source] +
      '</p>' +
      note +
      '<section>' +
      fields +
      '</section>' +
      extra +
      '<p>' +
      t('notRecorded') +
      (f?.kind === 'drop' && p.resetAt == null ? t('unknownReset') : '') +
      t('sourceTime') +
      '</p><div class="actions"><button class="btn" id="toCompare">' +
      t('compare') +
      '</button><button class="btn primary" id="toReport">' +
      t('preview') +
      '</button></div>',
  );
  $('toReport').onclick = showReport;
  $('toCompare').onclick = () => compare(p.timestamp);
}
function renderChecks() {
  $('checks').innerHTML = result.comparisons
    .map(
      (v, i) =>
        '<div>' +
        fmt(v.pageReading.timestamp, 5, 19) +
        ' · ' +
        t('pageValue') +
        pct(v.pageReading.remaining) +
        ' · ' +
        (v.within
          ? t('nearest') + pct(v.p.remaining) + t('difference') + v.diff + t('pointsUnit')
          : t('noMatch')) +
        '<button data-del="' +
        i +
        '">' +
        t('remove') +
        '</button></div>',
    )
    .join('');
  document.querySelectorAll('[data-del]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const m = result.comparisons[+btn.dataset.del].pageReading;
        manual = manual.filter((x) => x !== m);
        render();
      }),
  );
}
function compare(timestamp) {
  modal(
    t('compare'),
    '<p>' +
      t('compareIntro') +
      '<strong>' +
      t(meter === 10080 ? 'weekMeter' : 'shortMeter') +
      '</strong>' +
      t('compareHint') +
      '</p>' +
      '<form id="manual"><label>' +
      t('startTime') +
      zone() +
      t('endParen') +
      '<input id="mt" type="datetime-local" step="0.001" required value="' +
      stamp(timestamp).slice(0, 23) +
      '"></label>' +
      '<label>' +
      t('visiblePercent') +
      '<input id="mr" required type="number" step="any" min="0" max="100" placeholder="' +
      t('remainingHint') +
      '"></label><p>' +
      t('compareSeparate') +
      (['case', 'sample'].includes(mode) ? t('demoMode') : '') +
      '</p><p class="error" id="me"></p><button class="btn primary full">' +
      t('addCheck') +
      '</button></form>',
  );
  $('manual').onsubmit = (e) => {
    e.preventDefault();
    const ts = E.time($('mt').value + (offset ? '+08:00' : 'Z'));
    if (range && ts && (ts < range[0] || ts > range[1])) {
      $('me').textContent = t('outsideRange');
      return;
    }
    if (!ts) {
      $('me').textContent = t('invalidTime');
      return;
    }
    const r = E.round(+$('mr').value);
    manual = manual.filter((p) => p.timestamp !== ts || p.windowMinutes !== meter);
    manual.push({ timestamp: ts, remaining: r, windowMinutes: meter });
    closeModal();
    render();
    const v = result.comparisons.at(-1);
    toast(v.within ? t('compared') + v.diff + t('pointsUnit') : t('savedSeparate'));
    $('checks').scrollIntoView({ block: 'nearest' });
  };
}
$('compare').onclick = () => compare(points.at(-1).timestamp);
$('rules').onclick = () => {
  modal(
    t('rules'),
    '<form id="rule-form"><label>' +
      t('threshold') +
      '<input type="number" min="1" max="100" required id="threshold" value="' +
      threshold +
      '"></label><label>' +
      t('interval') +
      '<input type="number" required min="1" max="180" id="minutes" value="' +
      minutes +
      '"></label>' +
      '<p>' +
      t('dropRule') +
      '</p>' +
      '<p>' +
      t('balanceRule') +
      '</p>' +
      '<p>' +
      t('resetRule') +
      '</p>' +
      '<div class="actions"><button type="button" id="defaults" class="btn">' +
      t('defaults') +
      '</button><button class="btn primary">' +
      t('applyRules') +
      '</button></div></form>',
  );
  $('defaults').onclick = () => {
    $('threshold').value = 15;
    $('minutes').value = 15;
  };
  $('rule-form').onsubmit = (e) => {
    e.preventDefault();
    threshold = +$('threshold').value;
    minutes = +$('minutes').value;
    closeModal();
    render();
  };
};
function download(data, type, file) {
  const url = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = file;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
/** Generate the preview and download from the same report string. */
function showReport() {
  let text;
  const name =
    'QuotaReceipt-' + mode + '-' + meter + 'm-' + E.iso(points.at(-1).timestamp).slice(0, 10);
  modal(
    t('report'),
    '<p>' +
      t(meter === 10080 ? 'weekMeter' : 'shortMeter') +
      ' · ' +
      points.length +
      (points.length === 1 ? t('singleCount') : t('reportCount')) +
      result.flags.length +
      (result.flags.length === 1 ? t('singleFlag') : t('multipleFlags')) +
      t('reportHint') +
      '</p>' +
      (['case', 'sample'].includes(mode)
        ? '<div class="callout">' + t('demoWarning') + '</div>'
        : '') +
      '<label>' +
      t('reportLanguage') +
      '<select id="reportLang"><option value="zh" lang="zh-CN">中文</option><option value="en" lang="en">English</option></select></label><textarea aria-label="' +
      t('reportPreview') +
      '" readonly id="preview"></textarea><p>' +
      t('reportPrivacy') +
      '</p><div class="actions"><button class="btn" id="copy">' +
      t('copy') +
      '</button><button class="btn" id="csv">' +
      t('csvDownload') +
      '</button><button class="btn primary" id="md">' +
      icon('download') +
      t('mdDownload') +
      '</button></div>',
  );
  const selector = $('reportLang');
  selector.value = language;
  function refreshPreview() {
    text = E.report({
      points,
      result,
      threshold,
      minutes,
      mode,
      stats: pack.stats,
      lang: selector.value,
    });
    $('preview').lang = selector.value === 'zh' ? 'zh-CN' : 'en';
    $('preview').value = text;
    $('copy').textContent = t('copy');
  }
  selector.onchange = refreshPreview;
  refreshPreview();
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      $('copy').textContent = t('copied');
    } catch {
      $('preview').focus();
      $('preview').select();
      $('copy').textContent = document.execCommand('copy') ? t('copied') : t('copyManually');
    }
  };
  $('csv').onclick = () => download(E.csv(points), 'text/csv', name + '.csv');
  $('md').onclick = () => download(text, 'text/markdown', name + '.md');
}
$('export').onclick = showReport;
$('source').onclick = () => {
  modal(
    t('source'),
    '<p>' +
      t('sourceHint') +
      '</p>' +
      '<button class="choice" id="demo">' +
      glyph('iris', 'trend') +
      '<div><h3>' +
      t('synthetic') +
      '</h3><p>' +
      t('sampleHint') +
      '</p></div>' +
      icon('right') +
      '</button>' +
      '<button class="choice" id="caseload">' +
      glyph('amber', 'reset') +
      '<div><h3>' +
      t('case') +
      ' · GitHub #71487</h3><p>' +
      t('caseHint') +
      '</p></div>' +
      icon('right') +
      '</button>' +
      '<button class="choice" id="own">' +
      glyph('teal', 'upload') +
      '<div><h3>' +
      t('own') +
      '</h3><p>' +
      t('ownHint') +
      '</p></div>' +
      icon('right') +
      '</button>',
  );
  $('caseload').onclick = () => loadData(publicCase(), 'case');
  $('demo').onclick = () => loadData(sample(), 'sample');
  $('own').onclick = importDialog;
};
function importStats() {
  const s = pack.stats;
  modal(
    t('details'),
    '<section>' +
      [
        [t('lines'), s.lines],
        [t('kept'), pack.data.length],
        [t('duplicates'), s.duplicate],
        [t('irrelevant'), s.ignored],
        [t('missing'), s.missing],
        [t('invalid'), s.invalid],
        [t('badOptional'), s.badOptional],
        [t('tooLong'), s.skipped],
        [t('legacy'), s.legacy],
      ]
        .map(
          (a) =>
            '<div class="spread" style="padding:5px 0"><span>' +
            a[0] +
            '</span><b>' +
            number(a[1]) +
            '</b></div>',
        )
        .join('') +
      '</section>' +
      '<p>' +
      t('statsHint') +
      '</p>',
  );
}
function guide() {
  modal(
    t('guide'),
    '<p><a id="readGuides" target="_blank" rel="noopener noreferrer">' +
      t('tutorials') +
      '</a></p><section><h3>' +
      t('guideDemo') +
      '</h3><p>' +
      t('guideDemoBody') +
      '</p></section>' +
      '<section><h3>' +
      t('guideInput') +
      '</h3><p>' +
      t('guideInputBody') +
      '</p></section>' +
      '<section><h3>' +
      t('guideCSV') +
      '</h3><p>' +
      t('guideCSVBody') +
      '</p><code>' +
      E.csvHead +
      '</code><br><code>2026-12-28T08:30:00+08:00,10080,48,,960,1</code></section>' +
      '<section><h3>' +
      t('guideReview') +
      '</h3><p>' +
      t('guideReviewBody') +
      '</p></section>' +
      '<section><h3>' +
      t('guideShare') +
      '</h3><p>' +
      t('guideShareBody') +
      '</p></section>' +
      '<button class="btn primary" id="fromGuide">' +
      t('import') +
      '</button>',
  );
  $('readGuides').href = $('tutorials').href;
  $('fromGuide').onclick = importDialog;
}
$('guide').onclick = guide;
