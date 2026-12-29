# 开发与验证

## 本地开发

先在浏览器打开仓库根目录的 `QuotaReceipt.html`。源码模板 `src/index.html` 包含构建占位符，不能单独运行。修改源码后执行以下命令，再刷新浏览器。

```sh
python3 build.py
node --test tests/*.test.js
python3 build.py --check
```

Python 3.9+ 与 Node.js 20+ 即可。构建过程不联网。使用 Windows 时可以将 `python3` 换成 `py -3`，测试命令也可写为 `node --test`。可选格式化使用 Prettier 3 和仓库里的配置。

## 代码结构

| 文件 | 职责 |
| --- | --- |
| [build.py](build.py) | 固定脚本装配顺序，将 CSS 和脚本内联，核对产物是否与源码一致 |
| [src/index.html](src/index.html)、[src/styles.css](src/styles.css) | 页面结构、内容安全策略、桌面与移动布局 |
| [src/engine.js](src/engine.js) | 无 DOM 依赖的快照解析、校验、去重、事件判定与导出 |
| [src/i18n.js](src/i18n.js) | 双语文案、页面语言选择、提示与无障碍标签 |
| [src/app.js](src/app.js) | 维护当前窗口和视图状态，连接表格、事件详情、页面对照及报告预览 |
| [src/examples.js](src/examples.js) | 合成样例和公开问题单重建数据 |
| [src/chart.js](src/chart.js) | SVG 时间线、采样序号、键盘和指针交互 |
| [src/import.js](src/import.js) | 分块读取、取消导入、双读数手动输入 |
| [src/main.js](src/main.js) | 所有脚本装载后启动合成演示 |
| [tests](tests) | 使用 Node 内置测试运行器的回归测试 |

脚本共享一个页面作用域，以支持离线单文件启动。引擎在 Node 测试中也可通过 CommonJS 引入。浏览器通过 `Engine.collect()` 建立导入批次，使用 `line()` 或 `ingest()` 写入已校验的快照。`finish()` 排序、去重并标记冲突。视图先按窗口和日期筛选，再调用 `analyze()`。列表分页在分析后执行。报告与 CSV 的范围不受分页影响。

## 修改规则时

1. 在 [规则说明](docs/data-and-rules.md) 说明输入、触发条件和误报风险。
2. 在 `tests/` 用最小合成数据覆盖命中、未命中、边界值与字段缺失。
3. 新增事件时补齐中英文标题、建议和两种报告文字。导出只能引用明确允许的数值和枚举。
4. 检查生成的单文件及 [公开案例报告](examples/case-report.md) 是否同步。不要对构建后的 HTML 单独打补丁。

## 发布前复核

- 以合成示例启动，确认能切换周额度、5 小时额度和时区。
- 打开公开案例，确认 7 次采样、1 次重置时间折返，报告保留四条关联读数。
- 导入无效文件，确认旧视图仍在。导入示例 CSV，核对 3 条标记，再手填一条页面值。
- 用两个手动读数生成报告，确认来源标为手动录入。
- 检查下载的 Markdown 和 CSV。不要将个人日志、截图、真实导出物、密钥或账号信息提交到 GitHub。

## GitHub Pages

线上入口为 `main` 的 `/docs` 目录。提交源码前运行构建和测试，把 `QuotaReceipt.html`、`docs/index.html` 和相应的源码一起提交。保留 `docs/.nojekyll`。页面使用相对片段 `#zh`、`#en` 指定语言，不依赖 Cookie 或本地存储。切换语言时只重新绘制界面。报告语言可以单独选择，CSV 字段名保持稳定。

GitHub Pages serves `main` from `/docs`. Run the build and tests before committing. Include both generated HTML files with the source changes. Keep `docs/.nojekyll`. Check both `#zh` and `#en` on the project URL. Verify that a language switch preserves the selected window, readings, page and manual comparisons. Confirm the report selector updates the copied and downloaded Markdown without changing CSV fields.
