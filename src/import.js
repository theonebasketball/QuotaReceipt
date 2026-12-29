// Decode one chunk at a time. A single JSON record may cross chunk and UTF-8
// boundaries. Discard oversized records until the next newline, then resume.
async function stream(b, file, signal, update) {
  const reader = file.stream().getReader(),
    decoder = new TextDecoder();
  const csv = /\.csv$/i.test(file.name);
  let buf = '',
    skip = false,
    read = 0,
    last = performance.now();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (signal.aborted) throw Error('cancel');
      const lines = decoder.decode(value, { stream: !done }).split('\n');
      if (!done) read += value.length;
      for (let i = 0; i < lines.length; i++) {
        if (!skip) {
          buf += lines[i];
          if (buf.length > 4194304) {
            b.stats.skipped++;
            buf = '';
            skip = true;
          }
        }
        if (done || i < lines.length - 1) {
          if (!skip) E.line(b, buf, csv);
          buf = '';
          skip = false;
        }
      }
      if (done) break;
      if (performance.now() - last > 65) {
        update(read);
        await new Promise((r) => setTimeout(r, 0));
        last = performance.now();
      }
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
class ImportWarning extends Error {}
function importDialog() {
  modal(
    t('importTitle'),
    '<p>' +
      t('importHint') +
      '</p>' +
      '<input hidden id="files" type="file" accept=".jsonl,.ndjson,.csv" multiple><button class="dropzone" id="drop">' +
      icon('upload', 29) +
      t('choose') +
      '<small>' +
      t('multi') +
      '</small></button>' +
      '<div id="status" role="status" hidden></div><section><h3>' +
      t('findLogs') +
      '</h3><p>' +
      t('logPath') +
      '</p></section>' +
      '<button class="btn full colored" id="pair">' +
      t('manualLink') +
      '</button>' +
      '<div class="mutebox">' +
      t('localOnly') +
      '</div>' +
      '<div class="spread"><button class="quiet colored" id="tpl">' +
      icon('file') +
      t('template') +
      '</button><button class="quiet" id="fmt">' +
      t('format') +
      ' ' +
      icon('right', 13) +
      '</button></div>',
  );
  const drop = $('drop'),
    input = $('files'),
    status = $('status');
  $('pair').onclick = () => pairDialog();
  $('tpl').onclick = () =>
    download(
      E.csv(
        sample()
          .data.filter((p) => p.windowMinutes === 10080)
          .slice(0, 15),
      ),
      'text/csv',
      'QuotaReceipt-example.csv',
    );
  $('fmt').onclick = guide;
  drop.onclick = () => input.click();
  input.onchange = () => read([...input.files]);
  drop.ondragover = (e) => {
    e.preventDefault();
    drop.classList.add('over');
  };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    read([...e.dataTransfer.files]);
  };
  let busy = false;
  async function read(files) {
    if (busy || !files.length) return;
    const control = new AbortController(),
      cancel = () => control.abort();
    $('modal').addEventListener('close', cancel, { once: true });
    const b = E.collect();
    let done = 0;
    busy = true;
    drop.disabled = true;
    $('fmt').disabled = true;
    $('pair').disabled = true;
    status.className = 'mutebox';
    status.hidden = false;
    try {
      if (files.some((f) => !/(\.jsonl|\.ndjson|\.csv)$/i.test(f.name)))
        throw new ImportWarning(t('wrongType'));
      const total = files.reduce((v, f) => v + f.size, 0);
      const update = (r) =>
        (status.textContent =
          t('progress') +
          files.length +
          t('fileCount') +
          Math.floor((100 * (done + r)) / Math.max(total, 1)) +
          t('cancel'));
      for (const f of files) {
        update(0);
        await stream(b, f, control.signal, update);
        done += f.size;
      }
      if (control.signal.aborted) return;
      const next = E.finish(b);
      if (!next.data.length)
        throw new ImportWarning(
          t('noData') +
            b.stats.invalid +
            t('missingCount') +
            b.stats.missing +
            t('ignoredCount') +
            b.stats.ignored +
            t('skippedCount') +
            b.stats.skipped +
            t('preserved'),
        );
      loadData(next, 'import');
      toast(
        t('read') +
          number(next.data.length) +
          (next.data.length === 1 ? t('singleSnapshot') : t('loaded')),
      );
    } catch (e) {
      if (!control.signal.aborted) {
        status.className = 'error';
        status.textContent =
          e instanceof ImportWarning
            ? e.message
            : e instanceof E.InputError
              ? t(e.code)
              : t('readError');
      }
    } finally {
      $('modal').removeEventListener('close', cancel);
      busy = false;
      drop.disabled = false;
      input.value = '';
      if ($('fmt')) $('fmt').disabled = false;
      if ($('pair')) $('pair').disabled = false;
    }
  }
}
$('import').onclick = importDialog;

// Two screenshots can be transcribed by hand without uploading their pixels.
function pairDialog(edit = false) {
  const start = Date.now(),
    tz = offset ? '+08:00' : 'Z';
  function block(i) {
    const p = edit ? pack.data[i] : null;
    const field = (key, title, type, attr, value) =>
      '<label>' +
      title +
      '<input id="pair-' +
      key +
      i +
      '" type="' +
      type +
      '" ' +
      attr +
      ' value="' +
      (value ?? '') +
      '"></label>';
    return (
      '<section class="pair"><h3>' +
      (i ? t('secondReading') : t('firstReading')) +
      '</h3>' +
      field(
        'time',
        t('recordTime') + zone() + t('endParen'),
        'datetime-local',
        'required step="0.001"',
        stamp(p?.timestamp ?? start - (i ? 0 : 300000)).slice(0, edit ? 23 : 16),
      ) +
      '<div class="trio">' +
      field('r', t('percent'), 'number', 'min="0" max="100" required step="any"', p?.remaining) +
      field(
        'c',
        t('balance'),
        'number',
        'min="0" max="1000000000000" step="any" placeholder="' + t('optional') + '"',
        p?.balance,
      ) +
      field(
        'k',
        t('resets'),
        'number',
        'min="0" max="999999" step="1" placeholder="' + t('optional') + '"',
        p?.resetCount,
      ) +
      '</div>' +
      field(
        'z',
        t('optionalReset'),
        'datetime-local',
        'step="0.001"',
        stamp(p?.resetAt).slice(0, 23),
      ) +
      '</section>'
    );
  }
  modal(
    t('pair'),
    '<p>' +
      t('pairHint') +
      '</p>' +
      '<form id="pairForm"><label>' +
      t('meter') +
      '<select id="pairMeter"><option value="10080">' +
      t('weekly') +
      '</option><option value="300">' +
      t('shortMeter') +
      '</option></select></label>' +
      block(0) +
      block(1) +
      '<p class="error" id="pairError"></p><div class="actions"><button type="button" class="btn" id="goFiles">' +
      t('chooseFiles') +
      '</button><button class="btn primary">' +
      t('generate') +
      '</button></div></form>',
  );
  $('pairMeter').value = String(meter);
  $('goFiles').onclick = importDialog;
  $('pairForm').onsubmit = (e) => {
    e.preventDefault();
    const b = E.collect(),
      val = (key, i) => $('pair-' + key + i).value;
    for (const i of [0, 1]) {
      E.line(
        b,
        [
          val('time', i) + tz,
          $('pairMeter').value,
          val('r', i),
          val('z', i) ? val('z', i) + tz : '',
          val('c', i),
          val('k', i),
        ].join(','),
        true,
      );
    }
    if (b.data.length !== 2 || b.stats.badOptional || b.data[0].timestamp >= b.data[1].timestamp) {
      $('pairError').textContent = t('invalidPair');
      return;
    }
    b.data.forEach((p) => (p.source = 'manual'));
    loadData(E.finish(b), 'manual');
  };
}
