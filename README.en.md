# QuotaReceipt

**[在线体验 · 中文](https://theonebasketball.github.io/QuotaReceipt/#zh)**　·　**[Open in English](https://theonebasketball.github.io/QuotaReceipt/#en)**　·　[中文说明](README.md)

[English tutorials](https://theonebasketball.github.io/QuotaReceipt/guides-en.html) · [中文排查教程](https://theonebasketball.github.io/QuotaReceipt/guides-zh.html)

Start with [weekly resets](https://theonebasketball.github.io/QuotaReceipt/codex-reset-en.html), [fast drops](https://theonebasketball.github.io/QuotaReceipt/codex-quota-drop-en.html), [usage history](https://theonebasketball.github.io/QuotaReceipt/codex-history-en.html), [credit changes](https://theonebasketball.github.io/QuotaReceipt/codex-credits-en.html) or [contacting support](https://theonebasketball.github.io/QuotaReceipt/codex-support-en.html).

Review weekly and five-hour Codex limits, check changes in credits, and prepare a support report from your own readings. Start with the built-in example. No account, download or API key is required.

Use **中文 / English** in the top right to change languages without losing data, filters or comparisons. The [default link](https://theonebasketball.github.io/QuotaReceipt/) follows the browser language, using English for non-Chinese browsers. A language-specific link overrides that default.

For offline use, open [QuotaReceipt.html](QuotaReceipt.html) on GitHub, select **Download raw file**, then open the saved file in your browser.

![Four consecutive readings show the previous reset time returning.](docs/reading-example.svg)

## Try it with public data

1. Click **Sample data → Public example**.
2. Select **Reset reversal**. Four readings from [openai/codex#71487](https://github.com/openai/codex/issues/71487) alternate between 48% and 100%. The first and third share a reset time.
3. Click **Preview report** and choose **Report language**. The preview, copy action and Markdown download use that language. Demo reports are labeled. Do not submit them as your own.

## Review an incident

- **Logs.** Choose **Import logs** and select UTF-8 JSONL or NDJSON files from one account, workspace and plan. Look under `~/.codex/sessions/`, `%USERPROFILE%\.codex\sessions\` on Windows, or `$CODEX_HOME/sessions` if customized. Only snapshots with remaining or used percentages in supported formats can be analyzed. Token totals alone do not establish usage.
- **Two screenshots.** In the same dialog choose **No logs? Enter two readings**. Enter the time and remaining percentage for each observation. Credits, available resets and scheduled reset times are optional. No images are uploaded.
- **CSV.** Follow [the six-column example](examples/synthetic.csv). Keep the first three columns filled in. Use ISO timestamps with an explicit offset or Unix seconds/milliseconds. Write 48 for 48% remaining.
- **Compare.** Select **Compare with UI** to compare a manually transcribed reading with the nearest observation within two minutes. A difference of at least five percentage points is flagged. Conflicting timestamps are excluded.
- **Export.** Select the weekly or five-hour window and, optionally, a time range under **Time range**. Choose **Export report**. Markdown includes supporting observations and manual comparisons. CSV includes the selected window's readings. Table filters only affect the displayed rows. Exports use UTC.

The display starts in UTC+8. Click the time zone to switch to UTC. The default rapid-drop rule is 15 percentage points in 15 minutes. The timeline breaks at long sampling gaps. Use the control under the chart to switch between elapsed time and sample order.

## Privacy and limits

GitHub Pages serves the app. Both the web and offline versions process selected files in browser memory. Logs stay on your device. Reloading clears the session. The app has no analytics, third-party scripts or remote API calls. Exported reports omit prompts, code, file paths and account IDs. Timestamps and balances may still be sensitive. Review exports before sharing. Never post real logs, credentials or private screenshots in an issue.

Other devices, cloud tasks, shared usage and delayed updates can affect the reported values. Flags provide questions to investigate. Only the provider can verify account charges. QuotaReceipt is an independent project and is not affiliated with OpenAI.

## Build and test

Use Python 3.9+ and Node.js 20+. No dependency installation is needed.

```sh
python3 build.py
python3 build.py --check
python3 -B src/guides.py
python3 -B src/guides.py --check
node --test tests/*.test.js
```

Edit the tutorials in `src/guide_content.py` and their styles in `docs/guides.css`. The guide generator writes 12 static HTML pages and a sitemap.

Edit the files under `src/`, then regenerate both the offline file and the identical Pages entry point in `docs/index.html`. See the [developer guide](CONTRIBUTING.md) for the source layout and verification steps.
