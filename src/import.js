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
function importDialog() {
  modal(
    '导入额度读数',
    '<p>选择同一账号、套餐和工作区的文件。成功导入后会替换当前视图，原文件不会更改。</p>' +
      '<input hidden id="files" type="file" accept=".jsonl,.ndjson,.csv" multiple><button class="dropzone" id="drop">' +
      icon('upload', 29) +
      '选择文件或拖放到这里<small>JSONL / NDJSON / CSV · 支持多选</small></button>' +
      '<div id="status" role="status" hidden></div><section><h3>在哪里找到日志？</h3><p>macOS 在文件选择器中按 ⌘ ⇧ G，输入 <code>~/.codex/sessions/</code>。Windows 可在资源管理器输入 <code>%USERPROFILE%\\.codex\\sessions</code>。按日期进入目录，选择相关的 <code>rollout-*.jsonl</code>。</p></section>' +
      '<button class="btn full colored" id="pair">没有日志？手动录入两次读数</button>' +
      '<div class="mutebox">只解析所选文件。无需登录，不连接服务器。不要选择 auth.json、密钥或整个主目录。</div>' +
      '<div class="spread"><button class="quiet colored" id="tpl">' +
      icon('file') +
      '下载 CSV 示例</button><button class="quiet" id="fmt">查看格式 ' +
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
        throw Error('请选择 JSONL、NDJSON 或 CSV 文件。');
      const total = files.reduce((v, f) => v + f.size, 0);
      const update = (r) =>
        (status.textContent =
          '正在本机读取 ' +
          files.length +
          ' 个文件 · ' +
          Math.floor((100 * (done + r)) / Math.max(total, 1)) +
          '% · 关闭窗口可取消');
      for (const f of files) {
        update(0);
        await stream(b, f, control.signal, update);
        done += f.size;
      }
      if (control.signal.aborted) return;
      const next = E.finish(b);
      if (!next.data.length)
        throw Error(
          '没有有效读数。请检查时间戳、窗口长度和 rate_limits 字段。无效行或窗口 ' +
            b.stats.invalid +
            '，缺少快照 ' +
            b.stats.missing +
            '，忽略 ' +
            b.stats.ignored +
            '，超长行 ' +
            b.stats.skipped +
            '。原视图已保留。',
        );
      loadData(next, 'import');
      toast('已读取 ' + number(next.data.length) + ' 条额度快照');
    } catch (e) {
      if (!control.signal.aborted) {
        status.className = 'error';
        status.textContent = /^[一-龥]/.test(e.message)
          ? e.message
          : '未能读取文件。请确认文件可用、采用 UTF-8 编码，并重试。';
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
      (i ? '第二次' : '第一次') +
      '读数</h3>' +
      field(
        'time',
        '记录时间（' + zone() + '）',
        'datetime-local',
        'required step="0.001"',
        stamp(p?.timestamp ?? start - (i ? 0 : 300000)).slice(0, edit ? 23 : 16),
      ) +
      '<div class="trio">' +
      field('r', '剩余 %', 'number', 'min="0" max="100" required step="any"', p?.remaining) +
      field(
        'c',
        '点数余额',
        'number',
        'min="0" max="1000000000000" step="any" placeholder="选填"',
        p?.balance,
      ) +
      field(
        'k',
        '重置次数',
        'number',
        'min="0" max="999999" step="1" placeholder="选填"',
        p?.resetCount,
      ) +
      '</div>' +
      field(
        'z',
        '下次重置时间（选填）',
        'datetime-local',
        'step="0.001"',
        stamp(p?.resetAt).slice(0, 23),
      ) +
      '</section>'
    );
  }
  modal(
    '手动录入两次读数',
    '<p>照着同一账号、同一额度窗口的两张截图填写。以页面的剩余比例为准。提交后将替换当前数据和对照记录。</p>' +
      '<form id="pairForm"><label>额度窗口<select id="pairMeter"><option value="10080">周额度</option><option value="300">5 小时额度</option></select></label>' +
      block(0) +
      block(1) +
      '<p class="error" id="pairError"></p><div class="actions"><button type="button" class="btn" id="goFiles">选择文件</button><button class="btn primary">生成复盘</button></div></form>',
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
      $('pairError').textContent = '请检查输入。第二次采样应晚于第一次，年份范围为 2020–2099。';
      return;
    }
    b.data.forEach((p) => (p.source = 'manual'));
    loadData(E.finish(b), 'manual');
  };
}
