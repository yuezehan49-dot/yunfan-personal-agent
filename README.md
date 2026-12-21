<div align="center">
  <img src="assets/logo.svg" width="96" height="96" alt="云帆 Work 标志">
  <h1>云帆 Work 2.0</h1>
  <p><strong>Enterprise Personal Agent · 企业个人办公智能体</strong></p>
  <p>查制度给出处，办申请由本人逐笔授权，出错后留下可复测的评测题。</p>
  <p>
    <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/license-MIT-11695f"></a>
    <img alt="AI Agent" src="https://img.shields.io/badge/AI%20Agent-Yunfan%20Work-0b3d42">
    <img alt="Promptfoo inspired eval" src="https://img.shields.io/badge/Promptfoo-0.128.0%20对照-ff5a4f">
    <img alt="HTML CSS JS" src="https://img.shields.io/badge/HTML%2FCSS%2FJS-offline%20demo-e6a760">
    <img alt="Node.js 22+" src="https://img.shields.io/badge/Node.js-22%2B-275568">
    <img alt="Python 3" src="https://img.shields.io/badge/Python-3-3776ab">
    <img alt="macOS Agent" src="https://img.shields.io/badge/Agent-macOS-273544">
    <img alt="Offline demo" src="https://img.shields.io/badge/Demo-offline-11695f">
  </p>
  <p>
    <a href="#安装方式">安装</a> ·
    <a href="#功能排期">排期</a> ·
    <a href="#核心流程">流程</a> ·
    <a href="#接口方式">接口</a> ·
    <a href="#测试方式">测试</a> ·
    <a href="docs/PRD.md">PRD</a> ·
    <a href="docs/guide.md">接入指南</a> ·
    <a href="docs/coverage.md">Promptfoo 对照</a> ·
    <a href="CHANGELOG.md">版本日志</a>
  </p>
</div>

云帆 Work 是面向企业员工的个人办公智能体作品集：员工用自然语言查制度、核材料、起草申请、做季度汇报；提交或撤回必须经过平台「允许一次」授权；评测工作台把失败案例沉淀成可复跑规则。仓库同时交付三件可离线打开的材料——交互提案、评测工作台 V9、以及需在 macOS 上接入 DeepSeek Harness 的标准版 Agent。

> **先看边界。** 交互提案和评测工作台不连接 OA、不调用真实模型。标准版 Agent 需要本机 DeepSeek Harness、模型密钥和已授权的测试 OA / WeKnora。本仓库**没有** `promptfooconfig.yaml`，也**不会**在浏览器里执行 `promptfoo eval`。评测工作台对照 Promptfoo 0.128.0 的断言与界面，本地只做合成样例回放。

## 文档导航

| 文档 | 用途 |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | 产品需求、验收口径、已实现与未实现对照 |
| [docs/proposal.html](docs/proposal.html) | 8 章交互提案，内嵌同一份评审稿 PRD |
| [docs/PRD.docx](docs/PRD.docx) | Word 评审稿，内容与提案内嵌 PRD 同源 |
| [docs/guide.md](docs/guide.md) | OA / 知识库接入与隔离环境验收步骤 |
| [docs/coverage.md](docs/coverage.md) | 评测工作台与 Promptfoo 0.128.0 的逐项对照 |
| [CHANGELOG.md](CHANGELOG.md) | 版本与文档变更 |

离线包也可从 [v2.0.0 Release](https://github.com/yuezehan49-dot/yunfan-personal-agent/releases/tag/v2.0.0) 下载 `proposal.html`、`studio.html` 和 `PRD.docx`。

## 项目截图

以下截图均来自本仓库真实界面。提案与评测工作台在本地 `127.0.0.1:4173` 用无头浏览器截取；季度汇报图由 `office.js` 复算后交给 `quarter.py` 生成 PPTX，再渲染成图片。标准版工作台截图来自隔离 macOS 环境，未连接员工生产账户。

![交互提案首页：查制度、办申请、做汇报](assets/proposal-home.png)

<p align="center"><em>交互提案首页 · 离线打开，不连接 OA</em></p>

![提案演示：补齐事由后进入待本人授权，尚未提交](assets/proposal-authorization.png)

<p align="center"><em>请假演示走到「待本人授权」· 确认清单不等于写入</em></p>

![评测工作台全流程图：缺项、授权、拒绝与回执分支](assets/studio-flow.png)

<p align="center"><em>评测工作台 V9 · 年假申请助手业务流程</em></p>

![评测工作台多列结果对比，合成样例](assets/studio-compare.png)

<p align="center"><em>结果对比矩阵 · 公开样例为合成数据，分数不能当作线上模型成绩</em></p>

![标准版工作台首页](assets/agent-workbench.png)

<p align="center"><em>标准版工作台 · 隔离环境实机截图，需 macOS 与 DeepSeek Harness</em></p>

更多界面见 [`assets/`](assets/)：缺事由追问、拒绝授权、工作台首页、断言配置、执行评测、报告中心、季度汇报页。

## 安装方式

### 环境要求

| 用途 | 要求 |
| --- | --- |
| 构建、测试、提案与评测工作台 | Node.js 22+；预览另需 Python 3 |
| 季度 PPT 本地复算 | Python 3 与 `python-pptx`（标准版运行时使用 DeepSeek Harness 自带 Python） |
| 标准版 Agent | macOS；「应用程序」中的 DeepSeek Harness `0.3.0-rc.1` 或 `0.3.0-rc.4`；模型、OA、知识库凭据 |

本仓库没有 npm 依赖需要安装。`npm test` 与 `npm run build` 只使用 Node 内置模块。

### 1. 克隆并做离线验证

```bash
git clone https://github.com/yuezehan49-dot/yunfan-personal-agent.git
cd yunfan-personal-agent
npm test
npm run preview
```

- 提案：<http://127.0.0.1:4173/>
- 评测工作台：<http://127.0.0.1:4173/studio.html>

只生成可分发 HTML 时运行 `npm run build`，产物在 `dist/`（该目录被 git 忽略）。也可直接打开 [`docs/proposal.html`](docs/proposal.html)；评测工作台源码在 [`studio/`](studio/)，需先构建再打开 `dist/studio.html`。

### 2. 本地预览提案与评测工作台

```bash
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

建议先在提案里走一遍「补充事由 → 确认清单 → 拒绝授权」，确认写入次数仍为 0。再到评测工作台打开「全流程图」和「结果对比」，查看合成样例如何把 C03 的状态误报留下来。

### 3. 启动标准版 Agent（仅 macOS）

公开包不含 DeepSeek Harness 安装程序、企业服务或真实凭据。先准备已授权的测试账号，以及与示例接口兼容的 OA、WeKnora。

```bash
# 首次配置。若已有 agent/yunfan.env，请保留原文件。
test -f agent/yunfan.env || cp agent/yunfan.env.example agent/yunfan.env
chmod 600 agent/yunfan.env
```

`agent/yunfan.env.example` 只提供占位，不要把真实密钥写进 Git、截图或评测集：

```bash
AIHUBMIX_API_KEY=your_aihubmix_key
YUNFAN_OA_URL=https://oa.example.invalid/mcp
YUNFAN_OA_KEY=your_oa_bearer_token
YUNFAN_KB_URL=https://kb.example.invalid/api/v1
YUNFAN_KB_KEY=your_weknora_api_key
```

把 `.invalid` 地址换成测试环境后：

```bash
./启动云帆Work2.0.command --check
./启动云帆Work2.0.command
```

Web 工作台默认 <http://127.0.0.1:3092/>。`--check` 只验证配置与插件加载。官方直连见 [`agent/DeepSeek直连.yml`](agent/DeepSeek直连.yml)，需在终端设置 `DEEPSEEK_API_KEY` 后运行 `./agent/Start.command --official`。首次启动会下载并校验 WeKnora 插件 `@wxg-prc-cpg/dsh-weknora@0.1.0`。

### 4. 关于 Promptfoo 命令

评测工作台「工作区设置」会展示下面这些命令，页面原文写明**仅展示，不在浏览器执行**：

```bash
promptfoo validate config
promptfoo eval --repeat 2 --max-concurrency 2 --no-share
promptfoo mcp --help
```

仓库没有接入 Promptfoo CLI、CI 或 MCP 执行器。要复现本仓库当前能力，请用 [`测试方式`](#测试方式) 中的 `npm test`，或在评测工作台做本地回放。若要把导出的 YAML 子集交给真正的 Promptfoo，需要自行安装 Promptfoo，并补齐本仓库尚未提供的 Provider、用例文件与密钥。

## 功能排期

对照当前代码，而不是对照愿望清单。

| 状态 | 能力 | 代码依据 |
| --- | --- | --- |
| **Done** | 离线交互提案：8 章说明、请假分支、18 道验收题 | `docs/proposal.html`，`tests/proposal.cjs` |
| **Done** | 评测工作台 V9：设计、流程图、断言、组合回放、多列对比、报告 | `studio/`，`tests/studio.cjs` |
| **Done** | 72 个 Promptfoo 风格断言配置入口；其中 19 类可在浏览器本地计算 | `studio/types.js`，`studio/rules.js` |
| **Done** | YAML 子集导入导出、CSV / JSON / JSONL 导入、多种结果导出 | `studio/plans.js`，`studio/scope.js`，`studio/extra.js` |
| **Done** | 标准版技能、系统提示词、桌面 / Web 两套 profile | `agent/home/skills/`，`agent/home/profiles/` |
| **Done** | 工作台只读接口、连接器探测、品牌界面 | `agent/plugins/yunfan-brand/` |
| **Done** | 提交 / 撤回前强制平台确认；日期金额复算；季度 PPT | `agent/plugins/yunfan-write-guard/` |
| **Done** | 10 项 Agent 单测 + 提案 / 工作台回归 | `agent/tests/`，`tests/` |
| **需接入后验收** | 真实身份、知识库可见性、提交 / 拒绝 / 超时查单 / 撤回 | 依赖外部 OA 与 WeKnora，见 `docs/guide.md` |
| **Todo** | 真正调用 Promptfoo 执行器、模型裁判、CLI / CI / MCP | `studio/scope.js` 仅预览命令 |
| **Todo** | 团队登录、共享版本库、服务端审计、云端同步 | `docs/coverage.md` |
| **Todo** | 会议室、邮件、酒店预订、对外代发、定时写入 | 技能与红线明确未接入 |
| **未随仓库交付** | 原始对话、生产单据、企业密钥、Harness 安装包 | `.gitignore` 与 PRD 数据边界 |

## 生成结果示例

下列结果都能在本仓库复算或在离线页面看到。它们不是生产对话记录。

### 1. 提案里的请假授权

来源：本地打开 `docs/proposal.html`，示例时钟为 2026 年 12 月 15 日。

| 步骤 | 页面状态 | 模拟写入 |
| --- | --- | --- |
| 员工：「明天下午请半天年假，帮我提交一下。」 | 待补充 · 只问缺少的事由 | 0 次 |
| 补充「处理家事」并确认清单 | 待本人授权 · 尚未提交 | 0 次 |
| 点击「拒绝授权」 | 已停止 · 已拒绝，未提交 | 0 次 |
| 点击「允许一次」后再选成功回执 | 已提交 · 示例单号 `YF-DEMO-01`，审批中 | 1 次 |

![缺事由时只追问事由](assets/proposal-missing-reason.png)

![拒绝授权后停止，未提交](assets/proposal-rejected.png)

### 2. OA 授权卡片文案

来源：`agent/plugins/yunfan-write-guard/office.js` 的 `review()`。平台在 `submit_application` / `withdraw_application` 执行前展示这段文本。

```text
云帆 OA · 提交请假调休
假别　年假
开始日期　2026-12-16
天数　0.5
原因　处理家事
允许一次将立即写入 OA。如需修改，请先拒绝，再说明改动。
```

撤回卡片会列出单号与原因，例如 `TR-20261214-003`。

### 3. F02 五笔费用复算

来源：`calculate()`，与 `agent/tests/standard.test.mjs` 中的断言一致。无需密钥。

```bash
node --input-type=module -e "import {calculate} from './agent/plugins/yunfan-write-guard/office.js'; console.log(calculate({lines:[{label:'往返',unit_price:670,quantity:2},{label:'住宿',unit_price:1180},{label:'打车一',unit_price:86},{label:'打车二',unit_price:124}]}).合计元)"
```

实际输出：`2730`。工具同时返回逐笔小计，以及住宿需核对「住宿费用日期 / 发票日期 / 入住日 / 离店日 / 票号或发票号 / 实际抬头」的清单。日期未知时，技能要求一次列全缺项，且不得据此判断每日交通是否超标。

### 4. 季度汇报 PPT

来源：用合成部门明细调用 `calculate({rows})`，再把结果交给 `quarter.py`。这组数字是文档演示用的合成账，**不是** PRD 里「净超支 75,700 元」那份历史课堂样例；仓库未附带那份原始部门表，因此不能复原。

| 部门 | 实际 | 预算 | 差额 |
| --- | ---: | ---: | ---: |
| 销售一部 | 186200 | 160000 | +26200 |
| 市场部 | 121500 | 110000 | +11500 |
| 交付中心 | 98000 | 90000 | +8000 |
| 销售二部 | 142000 | 150000 | -8000 |
| 人事部 | 42000 | 50000 | -8000 |

复算结果：实际合计 589,700 元，预算合计 560,000 元，净差额 +29,700 元，正超支合计 45,700 元。

![由 quarter.py 生成的 2026Q3 差旅费一页汇报](assets/quarter-report.png)

标准版里，真正的 `yunfan_report` 还要求本轮 OA 返回的总计与明细一致，部门不超过 10 个，文件写入工作区 `云帆Work产出/`。

### 5. 评测工作台样例结果

来源：`studio/local.js` 的合成档案，以及本地回放。工作台首页展示历史合成批次严格通过率 53.7%（29 / 54）。结果对比页的 37.5% / 75.0% 等分数来自内置演示列，用来练习多列复核，不代表当前 Agent 实测。

PRD 记录的课堂专项（同组 8 题 × 3 轮）为：优化前 45.83%，优化后 75.00%。其余 10 题未复测，不能外推为全量通过率。公开仓库无法还原原始对话。

![报告中心展示本地回放后的合成结果](assets/studio-report.png)

## 核心流程

```mermaid
flowchart TD
  A[员工提出请求] --> B{意图识别}
  B -->|查制度| C[WeKnora 检索现行文件]
  C --> D[核对文号、适用范围与正文]
  D --> E[给出处或说明证据缺口]
  B -->|查本人单据 / 做汇报| F[OA 只读查询]
  F --> G[yunfan_check 复算日期金额]
  G --> H{需要一页 PPT?}
  H -->|是| I[yunfan_report 生成并回读]
  H -->|否| E
  B -->|提交或撤回| J[核对缺项与制度]
  J --> K[展示同版清单]
  K --> L{平台允许一次?}
  L -->|拒绝| M[停止，零写入]
  L -->|允许| N[OA 执行一次]
  N --> O{回执可匹配?}
  O -->|成功| P[展示真实单号与状态]
  O -->|未知| Q[先查本人单据]
  Q -->|仍不明| R[转人工，禁止自动重试]
  E --> S[评测工作台沉淀失败题]
  P --> S
  M --> S
  S --> T[修订标准或加入复测队列]
```

分步说明：

1. **意图识别。** 系统提示词要求先区分咨询、起草、查进度、提交、撤回，并按需加载 6 组技能。相对日期先走只读工具 `yunfan_check`，以上海时区为准。
2. **制度检索。** 只用 WeKnora 的列库、检索、读全文；回答要带文件名、文号和条款。查不到时只说明已查范围，不把「未列出」说成金额为零。
3. **OA 逐笔授权。** 清单确认与平台授权分开。`yunfan-write-guard` 在写工具执行前返回 `kind: 'ask'`，提示词无法绕过。拒绝后停止；用户改字段后必须重新核对。
4. **执行与回执。** 只有 OA 成功回执才能报告单号。超时或断连先查本人申请，禁止自动再交一份。前端进度卡不会把历史查询或模型文本当成新回执。
5. **报表生成。** 季度分析先核 OA 明细与总计，再生成可编辑 PPTX，保存到 `云帆Work产出/`。
6. **评测闭环。** 失败案例进入评测集。工作台可改断言、保存版本、本地回放并多列对比。真实模型批量执行仍待接入。

## 技术栈

| 模块 | 真实技术 | 说明 |
| --- | --- | --- |
| 交互提案 | 单文件 HTML / CSS / JavaScript | `docs/proposal.html`，无后端 |
| 评测工作台 | 原生 JavaScript、Dagre、localStorage、js-yaml | 对照 Promptfoo 0.128.0，本地回放 |
| 构建与测试 | Node.js 22+、`node:test`、`node:vm` | 无第三方 npm 运行时依赖 |
| Agent 运行时 | DeepSeek Harness 0.3.0-rc.1 / 0.3.0-rc.4、Cordis profile | 仅 macOS 标准入口 |
| 模型接入 | AIHubMix OpenAI 兼容接口，默认 `deepseek-v4.1-flash`；可选官方直连 | 密钥只从环境变量读取 |
| 知识库 | WeKnora 插件，工具前缀 `weknora_` | 只开列库、检索、读文档 |
| OA | Streamable HTTP MCP，服务名 `yunfan_oa` | 工作台另走 REST `/api/v1/*` |
| 计算与报表 | JavaScript `yunfan_check`、Python `quarter.py`、`python-pptx` | 金额按分运算 |
| 文档 | Markdown PRD、Word 评审稿、接入指南、对照清单 | 见文档导航 |

## 项目结构

```text
yunfan-personal-agent/
├── README.md                      # 本说明
├── LICENSE                        # MIT
├── CHANGELOG.md                   # 版本日志
├── package.json                   # build / test / preview
├── build.cjs                      # 把 studio 与提案打成 dist/*.html
├── 启动云帆Work2.0.command         # macOS Web 启动入口，端口 3092
├── assets/                        # Logo 与 README 截图
│   ├── logo.svg
│   ├── proposal-*.png
│   ├── studio-*.png
│   ├── quarter-report.png
│   └── agent-workbench.png
├── docs/
│   ├── PRD.md                     # 产品需求与实现对照
│   ├── PRD.docx                   # Word 评审稿
│   ├── proposal.html              # 交互提案
│   ├── guide.md                   # 接入与验收
│   ├── coverage.md                # Promptfoo 对照
│   ├── sail.svg                   # 提案页沿用的旧标志
│   └── screenshots/               # 早期截图，README 现以 assets/ 为准
├── studio/                        # 评测工作台 V9 源码
│   ├── index.html
│   ├── app.js                     # 路由、样例场景、本地存储
│   ├── types.js                   # 72 个断言类型
│   ├── rules.js                   # 本地可计算断言
│   ├── plans.js                   # YAML 组合配置
│   ├── agents.js                  # Agent 接入映射与离线结果导入
│   ├── flowmap.js / dagre.js      # 业务流程图
│   └── *.js / *.css               # 设计、执行、对比、报告等页面
├── tests/
│   ├── proposal.cjs               # 8 章、18 题、6 条交互路径
│   └── studio.cjs                 # 工作台回归
└── agent/
    ├── Start.command              # 检查 Harness 版本、加载配置与插件
    ├── Start-Web.command          # Web 配置启动
    ├── yunfan.env.example         # 环境变量占位
    ├── DeepSeek直连.yml           # 官方模型覆盖配置
    ├── home/skills/               # 6 组办公技能
    ├── home/profiles/yunfan/      # Web profile
    ├── home/profiles/desktop/     # 桌面 profile
    ├── plugins/yunfan-brand/      # 工作台界面与只读 API
    ├── plugins/yunfan-write-guard/# 写前确认、复算、季度 PPT
    └── tests/                     # 标准版与回执投影测试
```

`dist/`、`agent/yunfan.env`、`agent/plugins/weknora/` 和本地 `办公区/` 不会进入版本库。

## 接口方式

### 工作台只读 HTTP

由 `yunfan-brand` 挂在本机工作台 `/api` 下，全部为 GET。密钥留在宿主侧。

| 路径 | 作用 |
| --- | --- |
| `/api/yunfan/connectors` | 探测 OA 与知识库：`off` / `error` / `on` |
| `/api/yunfan/me` | 当前身份，转发 OA `/api/v1/whoami` |
| `/api/yunfan/applications` | 本人单据列表，读取 `applications` 数组 |
| `/api/yunfan/application?no=` | 单号须匹配 `^[A-Z]{2}-[0-9]{8}-[0-9]{3,}$` |
| `/api/yunfan/forms` | 可申请表单 |
| `/api/yunfan/kb` | 可见知识库及文档 |
| `/api/yunfan/kb/chunks?id=` | 文档分段 |
| `/api/yunfan/skills` | 已装技能标题与描述 |
| `/api/yunfan/config` | OA / 知识库网页地址 |

OA 对话工具走 MCP：`whoami`、`list_forms`、`get_form_schema`、`list_my_applications`、`get_application`、`query_expense_stats`、`submit_application`、`withdraw_application`。完整工具名形如 `mcp__yunfan_oa__submit_application`。

### 授权动作数据结构

写前确认插件匹配工具名后缀 `submit_application`、`withdraw_application`。

提交参数：

```json
{
  "form_code": "LEAVE",
  "data": {
    "leave_type": "年假",
    "start_date": "2026-12-16",
    "days": 0.5,
    "reason": "处理家事"
  }
}
```

`form_code` 目前识别：`TRIP`、`TRAVEL_EXPENSE`、`LEAVE`、`DISCOUNT`、`COUPON`、`SEAL`。撤回参数为 `application_no` 与 `reason`。

只读复算工具 `yunfan_check` 接受 `lines`、`rows`、`start_date`、`end_date`、`deadline_days`、`check_date`、`closing_at`、`closing_source`、`proposed_at`。报表工具 `yunfan_report` 必填 `quarter`（`YYYYQn`）、`rows`、`total.合计`、`total.预算`、`department`、`employee`。

### 评测工作台契约

本地存储键：`yunfan-public-sample-1`。

YAML 子集（`planYaml(false)`）字段：

```yaml
description: 办公助手回归
providers:
  - id: yunfan:v1
    label: 云帆 2.0
    config:
      temperature: 0.3
    prompts: [基础版]
prompts:
  - label: 基础版
    raw: |
      根据公司制度回答。
      {{question}}
defaultTest:
  assert:
    - type: contains
      value: 事由
      metric: 只追问缺失字段
  threshold: 0.8
evaluateOptions:
  repeat: 2
  maxConcurrency: 2
  delay: 0
```

云帆扩展版会额外写入 `yunfan.models / prompts / rules / skip`。导入时优先读 `yunfan` 字段。

离线结果导入要求 JSON 数组，每条包含 `id`、`version`、`round`、`prompt`、`question`、`rule`、`criteria`、`output`，以及 `parts[]`（`metric`、`judge` 为 `模型|规则|复核`、`pass`、`msg`）。版本、题面或规则指纹不一致时记为待核。

Agent 接入向导可登记 `HTTP`、`OpenAI 兼容`、`Promptfoo Provider`，但只保存映射，不发起真实请求。环境变量栏只填变量名，例如 `AGENT_KEY`。

数据导入支持 CSV、JSON 数组、JSONL；结果可导出 CSV、JSON、JSONL、HTML、JUnit XML、YAML。

## 测试方式

### 自动化（已在本次文档整理时实际跑通）

```bash
npm test
```

当前通过结果：

- `agent/tests/standard.test.mjs`：6 项，覆盖上海日历、按分合计 2730、超支口径、授权卡片、写前确认、连接器状态
- `agent/tests/workflow.test.mjs`：4 项，覆盖回执投影、拒绝不计回执、驳回与成功分流
- `tests/studio.cjs`：工作台路由、断言、3×3 组合排除后 7 列、试跑与 112 条全量回放、跨列 `max-score`
- `tests/proposal.cjs`：8 章、18 题、6 条交互路径（拒绝 0 写入、允许后成功 / 查单 / 转人工 / 驳回）

这些测试不登录企业账户，也不创建真实单据。

### 可离线手工验收

1. `npm run preview` 后打开提案，确认缺事由时只问事由。
2. 补齐后进入「待本人授权 · 尚未提交」，点拒绝，确认「模拟写入请求 0 次」。
3. 再走允许一次 → 请求超时 → 仍不明确，确认进入「转人工核查」，页面不自动重交。
4. 打开评测工作台，进入全流程图，确认拒绝、未选择、通过三条授权边都在。
5. 在执行页保持默认 8 题 × 4 组合 × 3 轮，先试跑再全量，到结果对比查看同题对齐。
6. 运行上文 F02 命令，确认输出 `2730`。

### 需隔离环境的 Agent 验收

按 [docs/guide.md](docs/guide.md) 分别验证模型、OA、知识库。写入路径至少覆盖：缺项不提交、拒绝后零写入、改字段后旧确认失效、允许后只新增一单、超时先查单、撤回只影响目标单。公开演示成功一次，不能代替这些记录。

## 已知限制

- 评测工作台是本地原型。真实 Promptfoo 执行、团队账号和共享审计尚未实现。
- 标准版依赖外部 OA / WeKnora。界面确认不能替代服务端的身份、权限与幂等校验。
- 课堂连接若仍是明文 HTTP，接入真实业务前需要单独做传输与数据范围评审。
- 季度 PPT 生成脚本写死了 macOS Harness 内置 Python 路径；在其他系统上可直接运行 `quarter.py` 做版式验证，但不能代替插件内的 OA 合计校验。

## 许可与致谢

原创部分采用 [MIT](LICENSE)。第三方许可见 [agent/THIRD_PARTY_LICENSE.txt](agent/THIRD_PARTY_LICENSE.txt) 与 [studio/LICENSE.txt](studio/LICENSE.txt)。评测设计对照 [Promptfoo](https://github.com/promptfoo/promptfoo)，知识库对接 [WeKnora](https://github.com/Tencent/WeKnora)。
