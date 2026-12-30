// Each entry holds [Simplified Chinese, English]. Values are static, never derived from a file.
const messages = {
  pageTitle: ['QuotaReceipt · Codex 额度复盘', 'QuotaReceipt · Codex usage review'],
  heading: ['Codex 额度复盘', 'Codex usage review'],
  private: ['仅在本机处理', 'Processed locally'],
  guide: ['使用指南', 'Guide'],
  tutorials: ['在线排查教程 ↗', 'Online tutorials ↗'],
  language: ['界面语言', 'Interface language'],
  export: ['导出报告', 'Export report'],
  import: ['导入日志', 'Import logs'],
  chart: ['剩余额度走势', 'Allowance trend'],
  weekly: ['周额度', 'Weekly'],
  short: ['5 小时', '5 hours'],
  shortMeter: ['5 小时额度', '5-hour allowance'],
  weekMeter: ['每周可用额度', 'Weekly allowance'],
  timeline: [
    '剩余额度时间线，用左右键查看，回车打开详情',
    'Remaining allowance. Use the arrow keys to browse and Enter to view details.',
  ],
  remaining: ['剩余额度', 'Remaining'],
  flagged: ['待核查读数', 'Flagged'],
  incidents: ['待核查事件', 'Review flags'],
  rulesButton: ['调整核查规则', 'Adjust review rules'],
  disclaimer: [
    '标记仅供复核，无法据此判定扣费错误。',
    'Flags alone cannot establish a billing error.',
  ],
  readings: ['读数明细', 'Readings'],
  compare: ['核对用量页', 'Compare with UI'],
  filter: ['筛选读数', 'Filter readings'],
  all: ['全部读数', 'All readings'],
  alerts: ['仅待核查', 'Flagged only'],
  credit: ['点数变动', 'Credit changes'],
  reset: ['重置时间变动', 'Reset changes'],
  sampleTime: ['采样时间', 'Sample time'],
  change: ['相邻变化', 'Change'],
  nextReset: ['预计重置时间', 'Next reset'],
  balance: ['点数余额', 'Credits'],
  flag: ['核查标记', 'Flag'],
  previous: ['上一页', 'Previous page'],
  next: ['下一页', 'Next page'],
  footer: [
    '独立工具 · 数据仅保留至刷新或关闭页面',
    'Independent tool · Refresh or close this page to clear your data',
  ],
  close: ['关闭', 'Close'],
  sample: ['示例数据', 'Sample data'],
  case: ['公开案例', 'Public example'],
  manual: ['手动录入', 'Manual entry'],
  imported: ['已导入', 'Imported'],
  zone: ['切换 UTC 与北京时间', 'Switch between UTC and Beijing time'],
  rangeOn: ['已限定时段', 'Range applied'],
  range: ['限定时段', 'Time range'],
  caseIntro: [
    '公开案例 · GitHub #71487 的 7 组读数。打开重置时间折返事件，核对四次相邻采样。',
    'Public example · 7 readings from GitHub #71487. Open the reset reversal to compare four consecutive readings.',
  ],
  returnDemo: ['返回示例', 'Back to sample'],
  invalidImport: [
    '有无效或超长记录，请检查导入详情。',
    'Some records were invalid or too long. Check the import details.',
  ],
  details: ['导入详情', 'Import details'],
  clear: ['清除数据', 'Clear data'],
  edit: ['修改读数', 'Edit readings'],
  lastRemaining: ['末次剩余', 'Remaining'],
  conflict: ['冲突', 'Conflict'],
  maxDrop: ['最大相邻降幅', 'Largest drop'],
  pp: ['百分点', 'pp'],
  lastBalance: ['末次点数余额', 'Credits left'],
  bySample: ['等距采样', 'By sample'],
  byTime: ['实际时间', 'By time'],
  single: ['仅有一条读数', 'One reading only'],
  needMore: ['需要更多读数', 'More data needed'],
  noFlags: ['没有命中核查规则', 'No flags found'],
  needHint: [
    '再导入另一时间点的快照，才能比较变化。',
    'Add a reading from another time to compare changes.',
  ],
  noFlagsHint: ['当前采样无法覆盖所有使用和计费记录。', 'Samples may omit some usage and charges.'],
  previousGroup: ['上一组', 'Previous group'],
  nextGroup: ['下一组', 'Next group'],
  rangeTitle: ['限定分析时段', 'Select time range'],
  from: ['起点', 'Start'],
  to: ['终点', 'End'],
  allDates: ['全部时段', 'All dates'],
  applyRange: ['应用时段', 'Apply range'],
  emptyRange: [
    '这段时间没有读数，请检查起止时间。',
    'No readings in this range. Check the start and end times.',
  ],
  changed: ['窗口变化', 'Window changed'],
  gap: ['采样间隔长', 'Long gap'],
  flat: ['持平', 'Unchanged'],
  view: ['查看这条读数', 'View reading'],
  emptyFilter: ['此筛选条件下没有读数', 'No readings match this filter'],
  noRows: ['共 0 条', '0 readings'],
  field: ['字段', 'Field'],
  usagePage: ['用量页', 'Usage page'],
  startReading: ['区间起点', 'Start'],
  prior: ['上一条', 'Previous'],
  current: ['当前读数', 'Current'],
  expected: ['预计重置', 'Next reset'],
  available: ['可用重置次数', 'Saved resets'],
  context: ['相邻读数', 'Nearby readings'],
  resetLabel: ['重置 ', 'Reset '],
  detail: ['读数详情', 'Reading details'],
  log: ['会话日志', 'Session log'],
  snapshot: ['额度快照', 'Snapshot'],
  csv: ['CSV 记录', 'CSV record'],
  notRecorded: ['“—” 表示未记录。', '“—” means no value was recorded. '],
  unknownReset: [
    '缺少重置时间，无法排除跨周期。',
    'Without a reset time, a window change is possible. ',
  ],
  sourceTime: ['预计重置时间由源数据提供。', 'Reset times come from the source data.'],
  preview: ['预览报告', 'Preview report'],
  noMatch: ['附近没有无冲突的读数', 'No clear match nearby'],
  remove: ['移除', 'Remove'],
  compareIntro: [
    '输入你在 Codex 用量页或截图中看到的',
    'Enter the value shown on the Codex usage page or a screenshot for ',
  ],
  compareHint: [
    '。工具只比对前后 2 分钟内最近的一条读数，相差至少 5 个百分点时标记。',
    '. We compare the closest reading within two minutes and flag a difference of at least 5 percentage points.',
  ],
  visiblePercent: ['页面剩余额度（%）', 'Remaining on page (%)'],
  remainingHint: ['填写剩余百分比，如 48', 'Enter the remaining percentage, e.g. 48'],
  compareSeparate: [
    '手填值单独列入当前报告，不改动原有曲线。',
    'Manual values appear separately in the report and leave the chart unchanged. ',
  ],
  demoMode: ['当前处于演示模式。', 'You are viewing a demo.'],
  addCheck: ['添加对照读数', 'Add comparison'],
  outsideRange: [
    '时间超出当前所选时段，请调整时段后重试。',
    'This reading is outside the selected range. Adjust the range and try again.',
  ],
  invalidTime: ['请输入有效的采样时间。', 'Enter a valid sample time.'],
  savedSeparate: ['附近没有无冲突的读数，已单独记录', 'No clear match nearby. Saved separately.'],
  rules: ['核查规则', 'Review rules'],
  threshold: ['快速下降阈值（百分点）', 'Rapid drop threshold (percentage points)'],
  interval: ['最长观察间隔（分钟）', 'Maximum observation interval (minutes)'],
  dropRule: [
    '连续不升的读数达到阈值时标记一次，重新开始累计。跨越已知重置点、重置时间改变或间隔过长时分段。相邻降幅指标只比较段内两条连续记录。',
    'A sequence of flat or falling readings is flagged once it reaches the threshold. Counting then restarts. Known resets, changed reset times and long gaps start a new segment. The largest drop compares consecutive readings within a segment.',
  ],
  balanceRule: [
    '相邻读数在观察间隔内，若点数减少且两端仍有额度、可用重置次数减少但额度未升，或同一重置时间下额度回升至少 5 个百分点，也会标记。',
    'Within the interval, we also flag falling credits while allowance remains, fewer saved resets without a recovery, and increases of at least 5 percentage points with the same reset time.',
  ],
  resetRule: [
    '单独检查同一时刻的冲突、重置时间提前、30 分钟内重置时间折返，以及手动输入的用量页差异。可疑读数可能来自共享使用或延迟同步。',
    'We check separately for conflicting readings, earlier resets, reset times that revert within 30 minutes, and differences from the usage page. Shared usage and sync delays can explain some flags.',
  ],
  defaults: ['恢复默认', 'Restore defaults'],
  applyRules: ['应用规则', 'Apply rules'],
  report: ['导出核查报告', 'Export review report'],
  demoWarning: [
    '这是演示数据，请勿作为自己的工单提交。',
    'This is demo data. Do not submit it as your own.',
  ],
  reportLanguage: ['报告语言', 'Report language'],
  reportPreview: ['报告内容预览', 'Report preview'],
  reportPrivacy: [
    '时间均为 UTC。已排除账号、路径、对话和代码，仍含用量与余额。分享前请复核。',
    'Times are in UTC. Account IDs, paths, conversations and code are excluded. Review usage and balances before sharing.',
  ],
  copy: ['复制工单', 'Copy report'],
  csvDownload: ['读数 CSV', 'Readings CSV'],
  mdDownload: ['报告 .md', 'Report .md'],
  copied: ['已复制', 'Copied'],
  copyManually: ['请手动复制', 'Copy manually'],
  source: ['选择数据来源', 'Choose a data source'],
  sourceHint: [
    '切换来源将替换当前数据和手填记录。用量文件只在此页面内处理。',
    'Switching sources replaces current data and manual comparisons. Files are processed only in this tab.',
  ],
  synthetic: ['合成示例', 'Synthetic sample'],
  sampleHint: [
    '49 个时间点，含周额度与 5 小时额度。',
    '49 readings in each of the weekly and five-hour windows.',
  ],
  caseHint: [
    '根据 openai/codex 问题单的 7 个读数重建，检查重置时间折返。',
    'Explore a reset reversal using seven readings reconstructed from an openai/codex issue.',
  ],
  own: ['导入自己的读数', 'Import your data'],
  ownHint: [
    '选择本地 JSONL 日志、额度快照或 CSV。',
    'Choose local JSONL logs, allowance snapshots or CSV files.',
  ],
  lines: ['文件行数（非空）', 'Non-empty lines'],
  kept: ['保留的额度快照', 'Snapshots kept'],
  duplicates: ['重复快照', 'Duplicate snapshots'],
  irrelevant: ['忽略的无关事件或窗口', 'Unrelated events or windows ignored'],
  missing: ['缺少额度快照', 'Missing snapshots'],
  invalid: ['无效行或窗口', 'Invalid rows or windows'],
  badOptional: ['已忽略的无效可选字段', 'Invalid optional fields ignored'],
  tooLong: ['超过 4 MiB 的行', 'Lines over 4 MiB'],
  legacy: ['未明确标识额度池的记录', 'Entries without an explicit meter ID'],
  statsHint: [
    '一行可含两种窗口。时间、窗口、剩余比例、重置时间、余额和次数完全相同的快照只保留一条。无法识别账号或额度池的旧格式需自行确认来源一致。',
    'A line can contain both windows. Identical times, windows, percentages, reset times, credits and reset counts are deduplicated. For older formats without account or meter IDs, check that all files came from the same source.',
  ],
  guideDemo: ['1　先看示例，再导入', '1. Start with an example'],
  guideDemoBody: [
    '点击标题旁的数据来源，可切换到 GitHub #71487 的公开读数。导入自己的记录时，只选同一账号、工作区和套餐的文件，避免混淆额度池。没有日志时，点“导入日志”里的手动录入按钮，可照着截图填入两个时间点的读数。刷新页面后数据清空。',
    'Click the source next to the title to try the public readings from GitHub #71487. Use files from one account, workspace and plan at a time. Without logs, choose Import logs to enter two readings from screenshots. Reloading clears the data.',
  ],
  guideInput: ['2　支持的输入', '2. Supported inputs'],
  guideInputBody: [
    'UTF-8 JSONL，每行一个含时间戳的 Codex <code>event_msg → token_count → rate_limits</code>，或带 <code>timestamp</code> 的 <code>result.rateLimits</code> 快照。按窗口时长区分周额度（10080 分钟）和 5 小时（300 分钟）。没有快照的日志无法补算。',
    'Use UTF-8 JSONL with one timestamped Codex <code>event_msg → token_count → rate_limits</code> event or <code>result.rateLimits</code> snapshot with a <code>timestamp</code> per line. The window is either weekly (10,080 minutes) or five hours (300 minutes). Token totals cannot replace snapshots.',
  ],
  guideCSV: ['3　也可手工整理 CSV', '3. Prepare a CSV'],
  guideCSVBody: [
    '按此顺序填写，前 3 列必填，其余可留空。剩余比例用 0 到 100 的数字。时间使用带时区的 ISO 格式或 Unix 秒数。',
    'Use the column order below. Fill in the first three columns and leave any unknown optional fields blank. Enter a percentage from 0 to 100. Use ISO timestamps with a time zone or Unix seconds.',
  ],
  guideReview: ['4　看时间线，核对差异', '4. Check the timeline'],
  guideReviewBody: [
    '点事件或读数查看原始数值。点击图下的 ⇄ 可切换实际时间和等距采样。间隔超过观察时长时断线。限定时段后只分析和导出该区间，切换额度窗口会解除时段限制。用“核对用量页”输入截图上的剩余比例，手填记录只在报告中单列。点击调节图标可改变 15 分钟和 15 个百分点的默认规则。',
    'Open a flag or reading to see the underlying numbers. Use ⇄ to switch between time and sample order. Long gaps break the line. The selected time range applies to analysis and exports until you change windows. Use Compare with UI to add a separate reading from a screenshot. The sliders button changes the default rule of 15 percentage points in 15 minutes.',
  ],
  guideShare: ['5　分享前复核', '5. Review before sharing'],
  guideShareBody: [
    '导出当前窗口的工单或 CSV。仅凭本机数据无法区分其他设备、ChatGPT 共享用量和延迟同步，无法证明计费错误。需要时请通过官方支持渠道核实。',
    'Export a support report or CSV for the current window. These readings cannot distinguish usage on other devices, shared ChatGPT usage or sync delays. Only the provider can verify account charges.',
  ],
  importTitle: ['导入额度读数', 'Import readings'],
  importHint: [
    '选择同一账号、套餐和工作区的文件。成功导入后会替换当前视图，原文件不会更改。',
    'Choose files from the same account, plan and workspace. A successful import replaces this view and leaves the original files untouched.',
  ],
  choose: ['选择文件或拖放到这里', 'Choose files or drop them here'],
  multi: ['JSONL / NDJSON / CSV · 支持多选', 'JSONL / NDJSON / CSV · Multiple files'],
  findLogs: ['在哪里找到日志？', 'Where are my logs?'],
  logPath: [
    'macOS 在文件选择器中按 ⌘ ⇧ G，输入 <code>~/.codex/sessions/</code>。Windows 可在资源管理器输入 <code>%USERPROFILE%\\.codex\\sessions</code>。按日期进入目录，选择相关的 <code>rollout-*.jsonl</code>。',
    'On macOS, press ⌘ ⇧ G in the file picker and enter <code>~/.codex/sessions/</code>. On Windows, enter <code>%USERPROFILE%\\.codex\\sessions</code> in Explorer. Browse by date and select the relevant <code>rollout-*.jsonl</code> files.',
  ],
  manualLink: ['没有日志？手动录入两次读数', 'No logs? Enter two readings'],
  localOnly: [
    '只在浏览器内解析所选文件，无需登录。不要选择 auth.json、密钥或整个主目录。',
    'Selected files stay in your browser. No sign-in needed. Never select auth.json, secret keys or your entire home folder.',
  ],
  template: ['下载 CSV 示例', 'Sample CSV'],
  format: ['查看格式', 'File format'],
  wrongType: ['请选择 JSONL、NDJSON 或 CSV 文件。', 'Choose JSONL, NDJSON or CSV files.'],
  readError: [
    '未能读取文件。请确认文件可用、采用 UTF-8 编码，并重试。',
    'Could not read the file. Check that it is accessible and encoded as UTF-8, then try again.',
  ],
  limitError: [
    '一次最多读取 20 万条额度快照，请按日期分批导入。',
    'Limit each import to 200,000 snapshots. Split larger batches by date.',
  ],
  accountsError: [
    '检测到多个账号。请分别导入同一账号、同一工作区的记录。',
    'Multiple accounts found. Import one account and workspace at a time.',
  ],
  plansError: [
    '检测到不同套餐。请按套餐分批导入，以免把换档误判为额度变化。',
    'Multiple plans found. Import each plan separately to avoid misleading changes.',
  ],
  firstReading: ['第一次读数', 'First reading'],
  secondReading: ['第二次读数', 'Second reading'],
  percent: ['剩余 %', 'Left (%)'],
  optional: ['选填', 'Optional'],
  resets: ['重置次数', 'Resets'],
  optionalReset: ['下次重置时间（选填）', 'Next reset (optional)'],
  pair: ['手动录入两次读数', 'Enter two readings'],
  pairHint: [
    '照着同一账号、同一额度窗口的两张截图填写。以页面的剩余比例为准。提交后将替换当前数据和对照记录。',
    'Use two screenshots of the same account and window. Enter the percentage remaining. This replaces your current data and comparisons.',
  ],
  meter: ['额度窗口', 'Allowance window'],
  chooseFiles: ['选择文件', 'Choose files'],
  generate: ['生成复盘', 'Review changes'],
  invalidPair: [
    '请检查输入。第二次采样应晚于第一次，年份范围为 2020–2099。',
    'Check both readings. The second must be later than the first. Use years 2020–2099.',
  ],
  tip: ['剩余 ', 'Remaining '],
  seconds: [' 秒', ' sec'],
  minutes: [' 分钟', ' min'],
  hours: [' 小时', ' hr'],
  pointsUnit: [' 个百分点', ' pp'],
  samples: [' 次采样', ' samples'],
  startTime: ['页面采样时间（', 'Time on page ('],
  recordTime: ['记录时间（', 'Recorded at ('],
  endParen: ['）', ')'],
  pageValue: ['页面 ', 'UI '],
  logged: ['记录 ', 'Log '],
  nearest: ['最近读数 ', 'Nearest record '],
  difference: ['，相差 ', ', difference of '],
  compared: ['已比对，相差 ', 'Difference of '],
  read: ['已读取 ', 'Loaded '],
  loaded: [' 条额度快照', ' snapshots'],
  progress: ['正在本机读取 ', 'Reading files locally · '],
  fileCount: [' 个文件 · ', ' selected · '],
  cancel: ['% · 关闭窗口可取消', '% · Close to cancel'],
  rangeCount: ['当前窗口有 ', 'Readings in this window · '],
  rangeZone: [' 条读数，时间为 ', ' · Time zone '],
  rangeDesc: [
    '。事件、列表和报告只包含所选时段。切换额度窗口将恢复全部时段。',
    '. Flags, readings and reports use this range. Switching windows restores the full range.',
  ],
  manualCount: ['手动记录共 ', 'Manual entries · '],
  importCount: ['本次导入共 ', 'Import · '],
  across: [' 条快照（所有窗口），已去重 ', ' snapshots across all windows. Duplicates removed · '],
  endSentence: [' 条。', '. '],
  fromRow: ['显示 ', 'Showing '],
  ofRows: [' 条，共 ', ' of '],
  endRows: [' 条', ''],
  gapHint: ['相邻采样间隔不超过 ', 'Adjacent readings no more than '],
  gapEnd: [
    ' 分钟，排除重置时间变化与跨周期',
    ' minutes apart, excluding resets and window changes',
  ],
  axisHint: [
    '切换实际时间与采样顺序。相邻间隔超 ',
    'Switch between time and sample order. Gaps over ',
  ],
  axisEnd: [' 分钟断线', ' minutes break the line'],
  creditChange: [' 点，额度仍有 ', ' credits · Remaining '],
  spentChange: [' 次，剩余 ', ' resets · Remaining '],
  singleSample: [' 次采样', ' sample'],
  singleSnapshot: [' 条额度快照', ' snapshot'],
  singleAcross: [
    ' 条快照（所有窗口），已去重 ',
    ' snapshot across all windows. Duplicates removed · ',
  ],
  singleCount: [' 条读数 · ', ' reading · '],
  singleFlag: [' 个事件', ' flag'],
  multipleFlags: [' 个事件', ' flags'],
  reportCount: [' 条读数 · ', ' readings · '],
  reportHint: [
    '。报告包含首尾、事件读数和手动对照。CSV 只含当前窗口的原始数字与时间。列表筛选不影响导出。',
    '. The report includes the first and last readings, flagged events and manual comparisons. CSV contains only data for this window. Table filters do not affect exports.',
  ],
  noData: [
    '没有有效读数。请检查时间戳、窗口长度和 rate_limits 字段。无效行或窗口 ',
    'No valid readings. Check timestamps, window lengths and rate_limits. Invalid rows/windows · ',
  ],
  missingCount: ['，缺少快照 ', ', missing snapshots · '],
  ignoredCount: ['，忽略 ', ', ignored · '],
  skippedCount: ['，超长行 ', ', oversized · '],
  preserved: ['。原视图已保留。', '. The original view is unchanged.'],
};

// Fragment links work on project Pages and on disk. No readings enter the URL.
function resolveLanguage(fragment, preferred) {
  if (fragment === '#zh' || fragment === '#en') return fragment.slice(1);
  return /^zh(?:-|$)/i.test(preferred) ? 'zh' : 'en';
}
let language = resolveLanguage(location.hash, navigator.language);
function t(key) {
  return messages[key][language === 'zh' ? 0 : 1];
}
const englishFlags = {
  drop: 'Rapid drop',
  flip: 'Reset reversal',
  back: 'Earlier reset',
  rebound: 'Allowance rose',
  balance: 'Credits fell',
  spent: 'Fewer resets',
  conflict: 'Conflicting readings',
  compare: 'UI mismatch',
};
const englishAdvice = {
  drop: 'Check long tasks, concurrent sessions and shared ChatGPT usage during this period. The readings cannot identify a single request.',
  flip: 'An earlier reset time returned. Refresh the usage page and check the workspace, reset history and whether the readings settle.',
  back: 'The expected reset moved earlier. Check for a workspace switch, a plan change or a saved reset you used.',
  rebound:
    'Allowance rose with the same reset time. Check for delayed updates, restored allowance or cross-device syncing.',
  balance:
    'Check the other window, shared usage, model and credit history. These numbers show two changes at the same time, without establishing a cause.',
  spent:
    'Compare usage and expiration times in your reset history. A reset and further usage could both have occurred between samples.',
  conflict:
    'Different values were recorded at the same time. Check your account, workspace and whether multiple clients were writing logs.',
  compare:
    'You entered the usage-page value manually. Check activity between readings and possible page refresh delays.',
};
function flagName(kind) {
  return (language === 'zh' ? Engine.titles : englishFlags)[kind];
}
function flagAdvice(kind) {
  return (language === 'zh' ? Engine.advice : englishAdvice)[kind];
}
function dropDescription(duration, amount) {
  return language === 'zh'
    ? duration + '内下降 ' + amount + ' 个百分点'
    : 'Down ' + amount + ' pp in ' + duration;
}
function translatePage() {
  // The downloadable bundle can open the public guides on request, even from file://.
  const guideBase = location.protocol === 'file:' ? 'https://theonebasketball.github.io/QuotaReceipt/' : './';
  document.getElementById('tutorials').href = guideBase + 'guides-' + language + '.html';
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-aria]'))
    el.setAttribute('aria-label', t(el.dataset.aria));
  for (const el of document.querySelectorAll('[data-title]')) el.title = t(el.dataset.title);
  for (const el of document.querySelectorAll('[data-lang]'))
    el.setAttribute('aria-pressed', String(el.dataset.lang === language));
}
