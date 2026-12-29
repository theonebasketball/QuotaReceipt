// SVG timeline and keyboard navigation. Sample spacing is useful when
// sparse logs contain a cluster of readings close together. A large gap
// still breaks the line so the chart does not imply continuous sampling.
let mark = () => {},
  unmark = () => {};
function draw() {
  if (!points?.length) return;
  const box = $('graph'),
    w = box.clientWidth,
    h = box.clientHeight,
    L = 40,
    R = w - 11,
    B = h - 27,
    T = 13;
  const a = points[0].timestamp,
    b = points.at(-1).timestamp;
  const index = new Map(points.map((p, i) => [p, i]));
  const x = (t) => (a === b ? (L + R) / 2 : L + ((R - L) * (t - a)) / (b - a));
  const xpos = (p) =>
    bySample && points.length > 1
      ? L + ((R - L) * index.get(p)) / (points.length - 1)
      : x(p.timestamp);
  const y = (r) => B - ((B - T) * r) / 100;
  const xy = (p) => xpos(p).toFixed(2) + ' ' + y(p.remaining).toFixed(2);
  let svg =
    '<svg viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7665ff" stop-opacity=".22"/><stop offset="1" stop-color="#7665ff" stop-opacity=".018"/></linearGradient></defs>';
  for (const r of [0, 25, 50, 75, 100])
    svg +=
      '<text x="0" y="' +
      (y(r) + 4) +
      '">' +
      r +
      '%</text><path d="M' +
      L +
      ' ' +
      y(r) +
      'H' +
      R +
      '" stroke="#e3e5ee" stroke-dasharray="3 4"/>';
  const tickCount = w < 450 ? 3 : w < 575 ? 4 : 6;
  const n = bySample
    ? Math.min(points.length - 1, tickCount)
    : a === b
      ? 0
      : b - a > 86400000
        ? Math.max(1, Math.floor((w - 55) / 110))
        : tickCount;
  for (let i = 0; i <= n; i++) {
    const t = Math.round(a + ((b - a) * i) / (n || 1));
    const seq = Math.round((i * (points.length - 1)) / (n || 1));
    const label = bySample
      ? '#' + (seq + 1)
      : b - a > 86400000
        ? fmt(t, 5, 16)
        : b - a < 300000
          ? fmt(t, 11, 19)
          : hm(t);
    const xx = bySample ? xpos(points[seq]) : x(t);
    svg +=
      '<text x="' +
      xx +
      '" y="' +
      (h - 4) +
      '" text-anchor="' +
      (n === 0 ? 'middle' : i === 0 ? 'start' : i === n ? 'end' : 'middle') +
      '">' +
      label +
      '</text>';
  }
  let path = '',
    shade = '',
    dots = '',
    start = 0;
  function dot(p, r, color) {
    return (
      '<circle cx="' +
      xpos(p) +
      '" cy="' +
      y(p.remaining) +
      '" r="' +
      r +
      '" fill="' +
      color +
      '" stroke="#fff" stroke-width="2"/>'
    );
  }
  const pixels = new Set();
  function once(p, kind) {
    const key = kind + Math.floor(xpos(p)) + ':' + Math.floor(y(p.remaining));
    if (pixels.has(key)) return false;
    pixels.add(key);
    return true;
  }
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      end = points[i + 1];
    const cmd = (i === start ? 'M' : 'L') + xy(p);
    path += cmd;
    shade += cmd;
    if (
      !end ||
      p.ambiguous ||
      end.ambiguous ||
      end.timestamp - p.timestamp > minutes * 60000 ||
      end.timestamp === p.timestamp
    ) {
      shade += 'V' + B + 'H' + xpos(points[start]) + 'Z';
      if (i === start && once(p, 'd')) dots += dot(p, 3.5, '#6556f3');
      start = i + 1;
    }
  }
  svg +=
    '<path fill="url(#shade)" d="' +
    shade +
    '"/><path fill="none" stroke="#5e50ea" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" d="' +
    path +
    '"/>' +
    dots +
    dot(points.at(-1), 4.6, '#5e50ea');
  for (const i of result.byIndex.keys()) {
    const p = points[i];
    if (once(p, 'f'))
      svg +=
        '<circle cx="' +
        xpos(p) +
        '" cy="' +
        y(p.remaining) +
        '" r="9" fill="#ff8a43" opacity=".18"/>' +
        dot(p, 5.3, '#f47739');
  }
  box.innerHTML = svg + '<g id="hover"></g></svg><div class="tooltip" id="tip" hidden></div>';
  let active = points.length - 1;
  mark = (i) => {
    active = i;
    const p = points[i],
      cx = xpos(p),
      cy = y(p.remaining),
      tip = $('tip');
    $('hover').innerHTML =
      '<path d="M' +
      cx +
      ' ' +
      T +
      'V' +
      B +
      '" stroke="#6f65dc" stroke-dasharray="4 3"/>' +
      dot(p, 5, '#5548e8');
    tip.innerHTML =
      '<small>' +
      (bySample ? '#' + (i + 1) + ' · ' : '') +
      fmt(p.timestamp, 5, 19) +
      '</small>' +
      t('tip') +
      '<b>' +
      pct(p.remaining) +
      '</b>' +
      (result.byIndex.has(i) ? '<em>' + flagName(result.byIndex.get(i)[0].kind) + '</em>' : '');
    tip.hidden = false;
    tip.style.left =
      Math.max(0, cx + tip.offsetWidth + 15 > w ? cx - tip.offsetWidth - 12 : cx + 12) + 'px';
    tip.style.top = Math.min(h - tip.offsetHeight, Math.max(0, cy - 45)) + 'px';
  };
  unmark = () => {
    if ($('tip')) {
      $('tip').hidden = true;
      $('hover').innerHTML = '';
    }
  };
  function nearest(e) {
    const cx = e.clientX - box.getBoundingClientRect().left;
    if (bySample)
      return Math.min(
        points.length - 1,
        Math.max(0, Math.round(((cx - L) / (R - L)) * (points.length - 1))),
      );
    const t = a + ((b - a) * (cx - L)) / (R - L);
    let l = 0,
      r = points.length - 1;
    while (l < r) {
      const m = (l + r) >> 1;
      if (points[m].timestamp < t) l = m + 1;
      else r = m;
    }
    return l > 0 && Math.abs(points[l - 1].timestamp - t) < Math.abs(points[l].timestamp - t)
      ? l - 1
      : l;
  }
  box.onpointermove = (e) => mark(nearest(e));
  box.onpointerleave = unmark;
  box.onblur = unmark;
  box.onclick = (e) => {
    unmark();
    detail(nearest(e));
  };
  box.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      mark(Math.max(0, Math.min(points.length - 1, active + (e.key === 'ArrowLeft' ? -1 : 1))));
    } else if (e.key === 'Enter') detail(active);
    else if (e.key === 'Escape') unmark();
  };
}
new ResizeObserver(draw).observe($('graph'));
