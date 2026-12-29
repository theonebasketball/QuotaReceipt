# QuotaReceipt

[简体中文](README.md) · [Example input](examples/synthetic.csv) · [Example report](examples/case-report.md)

Review Codex allowance changes on your computer. Import local snapshots, compare them with the numbers on the usage page, and export a draft support request with the relevant readings. The interface is in Simplified Chinese. Reports are in English.

**[Get the standalone HTML](QuotaReceipt.html)**. On GitHub, choose **Download raw file**. Save the file, then open it in a browser. You can also download the repository ZIP and open `QuotaReceipt.html` at its root. No account, server, or API key is required.

![A weekly allowance returns to 48% with its earlier reset timestamp, then rises to 100% again.](docs/reading-example.svg)

## Try it with public data

1. Click **示例数据** (sample data) → **公开案例** (public example).
2. Select **重置时间折返** (previous reset time returned). Four readings from [openai/codex#71487](https://github.com/openai/codex/issues/71487) alternate between 48% and 100%. The first and third share a reset time.
3. Click **预览报告** to preview a draft. Demo reports are labeled. Do not submit them as your own.

## Review an incident

- **Logs.** Choose **导入日志** and select UTF-8 JSONL or NDJSON files from one account, workspace and plan. Look under `~/.codex/sessions/`, `%USERPROFILE%\.codex\sessions\` on Windows, or `$CODEX_HOME/sessions` if customized. Only snapshots with remaining or used percentages in supported formats can be analyzed. Token totals alone do not establish usage.
- **Two screenshots.** In the same dialog choose **手动录入两次读数**. Enter the time and remaining percentage for each observation. Credits, available resets and scheduled reset times are optional. No images are uploaded.
- **CSV.** Follow [the six-column example](examples/synthetic.csv). Keep the first three columns filled in. Use ISO timestamps with an explicit offset or Unix seconds/milliseconds. Write 48 for 48% remaining.
- **Compare.** Select **核对用量页** to compare a manually transcribed reading with the nearest observation within two minutes. A difference of at least five percentage points is flagged. Conflicting timestamps are excluded.
- **Export.** Select the weekly or five-hour window and, optionally, a time range under **限定时段**. Choose **导出报告**. Markdown includes supporting observations and manual comparisons. CSV includes the selected window's readings. Table filters only affect the displayed rows. Exports use UTC.

The default rapid-drop rule is 15 percentage points in 15 minutes. The timeline breaks at long sampling gaps. Use the control under the chart to switch between elapsed time and sample order.

## Privacy and limits

The standalone app processes the selected files in memory. Reloading clears the session. It has no analytics, server, external fonts or third-party scripts. Exported reports omit prompts, code, file paths and account IDs. Timestamps and balances may still be sensitive. Review exports before sharing. Never post real logs, credentials or private screenshots in an issue.

Other devices, cloud tasks, shared usage and delayed updates can affect the reported values. Flags provide questions to investigate. Only the provider can verify account charges. QuotaReceipt is an independent project and is not affiliated with OpenAI.

## Build and test

Use Python 3.9+ and Node.js 20+. No dependency installation is needed.

```sh
python3 build.py
python3 build.py --check
node --test tests/*.test.js
```

Edit the files under `src/`, then regenerate the standalone HTML. See the [developer guide](CONTRIBUTING.md) for the source layout and verification steps.
