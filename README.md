# QuotaReceipt

**[在线体验 · 中文](https://theonebasketball.github.io/QuotaReceipt/#zh)**　·　**[Open in English](https://theonebasketball.github.io/QuotaReceipt/#en)**　·　[English guide](#english)　·　[离线版 / Offline HTML](QuotaReceipt.html)

[中文排查教程](https://theonebasketball.github.io/QuotaReceipt/guides-zh.html)　·　[English tutorials](https://theonebasketball.github.io/QuotaReceipt/guides-en.html)

从[周额度重置](https://theonebasketball.github.io/QuotaReceipt/codex-reset-zh.html)、[消耗过快](https://theonebasketball.github.io/QuotaReceipt/codex-quota-drop-zh.html)、[用量历史](https://theonebasketball.github.io/QuotaReceipt/codex-history-zh.html)、[点数变化](https://theonebasketball.github.io/QuotaReceipt/codex-credits-zh.html)或[联系支持](https://theonebasketball.github.io/QuotaReceipt/codex-support-zh.html)开始。

核对 Codex 的周额度、5 小时额度和点数变化。打开页面先看示例，无需下载、登录或提供 API 密钥。

Check Codex usage limits, compare snapshots and export a support report. Try the sample in your browser. Your logs stay on your device.

## 中文

右上角的 **中文 / English** 可随时切换语言，已导入的读数、筛选和手动对照都会保留。[默认入口](https://theonebasketball.github.io/QuotaReceipt/) 根据浏览器语言显示中文或英文。分享顶部的链接可以指定语言。

需要离线使用时，打开 [QuotaReceipt.html](QuotaReceipt.html)，点 **Download raw file** 保存，再用浏览器打开。另见[数据格式与判定规则](docs/data-and-rules.md)和[示例报告](examples/case-report.md)。

![四条相隔五分钟的周额度读数从 48% 变成 100%、48%、100%。第一次和第三次的预计重置时间相同。](docs/reading-example.svg)

### 一分钟上手

1. 打开应用，点标题旁的 **示例数据 → 公开案例**，无需提供自己的文件。
2. 打开 **重置时间折返**。这个[公开案例](https://github.com/openai/codex/issues/71487)里，周额度在 15 分钟内两次回到 100%，中间还出现了先前的重置时间。程序保留四条相关读数，避免把跨窗口的变化直接计入消耗。
3. 点 **预览报告** 检查时间、比例和来源。可以单独选择**报告语言**，复制内容与 Markdown 下载都使用预览所选的语言。报告会标注示例，切勿作为个人工单提交。

### 用自己的数据

| 手上有哪些资料 | 在应用里怎样操作 |
| --- | --- |
| Codex 的本地会话日志 | 点 **导入日志**，选择同一个账号、套餐和工作区的 `rollout-*.jsonl`，可多选 |
| 只有两张用量页截图 | 在 **导入日志** 中点 **没有日志？手动录入两次读数**，照着截图填数，无需上传图片 |
| 一份自己的统计表 | 按[示例 CSV](examples/synthetic.csv)的列序保存为 UTF-8，填写剩余百分比 |
| 有日志，也有页面读数 | 先导入日志，再点 **核对用量页**。程序将页面值与前后两分钟内最近的一条记录比对 |

macOS 和 Linux 通常可以从 `~/.codex/sessions/` 找到按日期归档的日志。Windows 对应 `%USERPROFILE%\.codex\sessions\`。设置了 `CODEX_HOME` 时，请查看该目录下的 `sessions`。不要选择认证文件或整个主目录。

**没有有效读数？** 部分日志只有 token 数，缺少额度快照。此时可以手填读数。文件里有多个账号或套餐时，请分批处理。稍长时间未采样时曲线会断开，可切换「等距采样」查看密集的记录。

### 正确解读结果

- **单位**　从 80% 降到 65% 是下降 15 个百分点。默认在 15 分钟内连续下降至少 15 个百分点时提示，可以在核查规则中调整。
- **时间**　界面默认北京时间，点 UTC+8 切换到 UTC。导出使用 UTC，便于与日志核对。
- **范围**　选择 **限定时段** 可以缩小分析和导出范围。列表筛选与翻页只改变屏幕显示。切换额度窗口会恢复完整时段。
- **导出**　Markdown 包含关键读数、核查事件、手动对照和数据缺口。CSV 包含当前窗口与时段的数值，方便复算。工具不会替你发送工单。

本机记录可能缺少其他设备、云端任务及共享使用。提示只说明值得核对的现象，不能确定实际扣费、退款资格或具体任务成本。QuotaReceipt 是独立工具，与 OpenAI 无隶属关系。

### 隐私

在线版由 GitHub Pages 提供静态页面。在线版和离线版都在浏览器内存中处理所选文件，不上传日志，不接入统计服务，刷新后清空当前数据。导出使用限定字段，排除原始对话、代码、文件路径和账号标识，但仍含时间与余额。分享前请检查。**请勿把个人日志或未处理的截图提交到公开 Issue。**

### 参与开发

使用 Python 3.9+ 生成单文件，使用 Node.js 20+ 运行测试。构建与测试只依赖标准库。

```sh
python3 build.py
python3 build.py --check
python3 -B src/guides.py
python3 -B src/guides.py --check
node --test tests/*.test.js
```

修改教程正文请编辑 `src/guide_content.py`，排版样式在 `docs/guides.css`。生成脚本会更新 12 个静态页面和站点地图。

入口模板在 `src/index.html`。编辑 `src/` 中的源码，重新生成根目录的离线文件和内容一致的 `docs/index.html`。详见[开发与验证说明](CONTRIBUTING.md)。

---

## English

[Open the app in English](https://theonebasketball.github.io/QuotaReceipt/#en) · [English-only README](README.en.md) · [Example report](examples/case-report.md)

Review weekly and five-hour Codex limits, check changes in credits, and prepare a support report from your own readings. Start with the built-in example. No account, download or API key is required.

Use **中文 / English** in the top right to change languages without losing data, filters or comparisons. The [default link](https://theonebasketball.github.io/QuotaReceipt/) follows the browser language, using English for non-Chinese browsers. A language-specific link overrides that default.

For offline use, open [QuotaReceipt.html](QuotaReceipt.html) on GitHub, select **Download raw file**, then open the saved file in your browser.

### Try it with public data

1. Click **Sample data → Public example**.
2. Select **Reset reversal**. Four readings from [openai/codex#71487](https://github.com/openai/codex/issues/71487) alternate between 48% and 100%. The first and third share a reset time.
3. Click **Preview report** and choose **Report language**. The preview, copy action and Markdown download use that language. Demo reports are labeled. Do not submit them as your own.

### Review an incident

- **Logs.** Choose **Import logs** and select UTF-8 JSONL or NDJSON files from one account, workspace and plan. Look under `~/.codex/sessions/`, `%USERPROFILE%\.codex\sessions\` on Windows, or `$CODEX_HOME/sessions` if customized. Only snapshots with remaining or used percentages in supported formats can be analyzed. Token totals alone do not establish usage.
- **Two screenshots.** In the same dialog choose **No logs? Enter two readings**. Enter the time and remaining percentage for each observation. Credits, available resets and scheduled reset times are optional. No images are uploaded.
- **CSV.** Follow [the six-column example](examples/synthetic.csv). Keep the first three columns filled in. Use ISO timestamps with an explicit offset or Unix seconds/milliseconds. Write 48 for 48% remaining.
- **Compare.** Select **Compare with UI** to compare a manually transcribed reading with the nearest observation within two minutes. A difference of at least five percentage points is flagged. Conflicting timestamps are excluded.
- **Export.** Select the weekly or five-hour window and, optionally, a time range under **Time range**. Choose **Export report**. Markdown includes supporting observations and manual comparisons. CSV includes the selected window's readings. Table filters only affect the displayed rows. Exports use UTC.

The display starts in UTC+8. Click the time zone to switch to UTC. The default rapid-drop rule is 15 percentage points in 15 minutes. The timeline breaks at long sampling gaps. Use the control under the chart to switch between elapsed time and sample order.

### Privacy and limits

GitHub Pages serves the app. Both the web and offline versions process selected files in browser memory. Logs stay on your device. Reloading clears the session. The app has no analytics, third-party scripts or remote API calls. Exported reports omit prompts, code, file paths and account IDs. Timestamps and balances may still be sensitive. Review exports before sharing. Never post real logs, credentials or private screenshots in an issue.

Other devices, cloud tasks, shared usage and delayed updates can affect the reported values. Flags provide questions to investigate. Only the provider can verify account charges. QuotaReceipt is an independent project and is not affiliated with OpenAI.

### Build and test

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
