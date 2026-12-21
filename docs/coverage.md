# 云帆 V9 与 Promptfoo 0.128.0 对照清单

依据本机安装包的 Web 路由、断言枚举、执行器实现与原型回归测试。静态对照不表示已调用外部模型或通过全部原生插件的端到端验证。

## 原生网页入口

|原生路径|云帆入口|当前范围|
|---|---|---|
|/|工作台|本地工作区|
|/dashboard|工作台、评测历史|本机记录概览|
|/datasets|评测集库、数据与媒体|本地版本管理与导入|
|/eval|结果对比|多列矩阵|
|/eval/:evalId|结果对比、报告中心|通过页面选择记录，未实现原生 ID 路由|
|/evals|评测历史|浏览和管理本机记录|
|/history|评测历史|批次筛选与多列勾选|
|/login|工作区设置|无登录与身份服务|
|/media|数据与媒体|本地预览|
|/model-audit|安全评估|模拟审计，不执行扫描|
|/model-audit/:id|安全评估|模拟审计，不执行扫描|
|/model-audit/history|安全评估|模拟审计，不执行扫描|
|/model-audit/setup|安全评估|模拟审计，不执行扫描|
|/model-audits|安全评估|模拟审计，不执行扫描|
|/progress|执行评测|本地回放与日志|
|/prompts|模型与提示词|配置与历史表现|
|/redteam|安全评估|内置示例|
|/redteam/setup|安全评估|内置示例|
|/report|报告中心|业务评测报告，缺原生红队报告|
|/reports|报告中心|历史与模拟记录|
|/setup|执行评测、断言配置|模板、模型、组合、运行参数与 YAML 子集|

## 功能核对

|功能|已提供的交互|范围与限制|
|---|---|---|
|全流程图|场景分支、步骤增删、调整顺序、节点关联、草稿和入库覆盖|同名步骤合并，重复节点回流；自定义连线由路径顺序生成|
|Agent 接入|接口映射向导、离线模板、逐轮证据匹配、缺证据待核|真实接口调用和团队共享|
|裁判复核|逐项评价、异议筛选、影响预览、复测队列|自动重判、线上协作|
|工作区与历史|批次趋势、作者、名称、批量标签、批量导出、删除和跨批次勾选|云端同步与跨组织管理|
|评测配置|YAML 配置子集、变量名、HTTP 地址、Postman 首请求读取、连接预演|原生完整语法、密钥和真实请求|
|提示词|复制、前后缀、变量预览、优化建议与历史表现|模型自动优化、脚本变换|
|数据与场景|CSV、JSON、JSONL、变量数组组合、eval JSON 输入提取和确认入库|外部数据源和完整历史恢复|
|断言组 assert-set|可视化增删、复制规则、权重与阈值、必过、展开 JSON、试判子项|深层嵌套用 JSON 编辑，含模型的组仍使用模拟分数|
|精确与范围校验|词数精确值、最小值与最大值、编辑距离、结束原因、零权重指标|词数按空白分隔。过长文本的距离计算受本机限制|
|跨列 max-score|按题和轮次聚合，支持加权平均、求和、最低分与首列优先破平|单条跨列规则，仅本地回放。select-best 缺真实模型裁判|
|组合配置|模型与模板增删、复制、逐格勾选、全选清空、按标签限定模板、YAML 双版本|原生字段导出不含云帆扩展、逐题标准及测试数据|
|输入预检|指定试跑题目、逐组合渲染变量、提示缺失变量、按范围试跑与全量执行|简单变量插值，不含模板脚本与外部文件|
|多列阅读|固定输入与基线、列左右移、隐藏与找回、逐题并排、上一行与下一行|小屏横向滑动，基线固定限宽屏|
|多列显示|人工评分筛选、变量、实际提示词、逐项指标、通过理由、全文、耗时与成本、筛选统计|以记录中可用的字段为准，支持基础 Markdown、JSON 和内嵌图片，外部媒体不自动加载|
|断言与指标|72 种配置选项、反向、按题、加权、必过、组合、模拟裁判、自定义指标与试判|本地可判 contains、icontains、contains-all、contains-any、icontains-all、icontains-any、equals、starts-with、regex、is-json、contains-json、is-xml、latency、cost、word-count、finish-reason、levenshtein、max-score、assert-set。其他类型模拟分数，不调用模型、脚本或工具。|
|运行控制|模型与模板矩阵、选择性交叉、试跑、并发、延迟、种子抽题、缓存、暂停、刷新恢复、按列复跑|真实队列、文件监听和服务端断点|
|结果矩阵|多列选择、排序、锁定输入、切换基线、分页、差异、逐项评分与模拟时间线|实时模型数据和完整追踪|
|人工复核|标记、署名、改判与恢复、抽查、修订标准|跨账号审核与冲突仲裁|
|媒体与分享|媒体本地预览、权限预览、CSV / JSON / JSONL / YAML / HTML / JUnit XML 导出|云分享链接、上传和真实权限|
|报告与闭环|历史节选、逐列报告、问题补题、抽查与评测集回写|真实合规报告与多人审批|
|安全回归|预置风险场景、检查策略与框架选择、计划和执行入口|目标发现、原生插件及策略引擎|
|模型与代码审计|文件元信息、检查项、模拟记录与下载|不读取或扫描文件内容|
|账户与运维|工作区名称、评审人、缓存控制、诊断和反馈草稿|登录、组织权限和云端反馈|
|开发集成|命令预览、配置与日志导出|CLI、CI、MCP 与 SDK 执行|

## 断言逐项核对

共 72 个配置入口。标为模拟的项目仅保存参数并使用样例分数。人工复核可在证据页另行改判。

|类型|反向开关|执行方式|
|---|---|---|
|agent-rubric|支持|模拟，不调用外部服务|
|answer-relevance|支持|模拟，不调用外部服务|
|bleu|支持|模拟，不调用外部服务|
|classifier|支持|模拟，不调用外部服务|
|contains|支持|本地计算，支持范围以原型为准|
|contains-all|支持|本地计算，支持范围以原型为准|
|contains-any|支持|本地计算，支持范围以原型为准|
|contains-html|支持|模拟，不调用外部服务|
|contains-json|支持|本地计算，支持范围以原型为准|
|contains-sql|支持|模拟，不调用外部服务|
|contains-xml|支持|模拟，不调用外部服务|
|context-faithfulness|支持|模拟，不调用外部服务|
|context-recall|支持|模拟，不调用外部服务|
|context-relevance|支持|模拟，不调用外部服务|
|conversation-relevance|支持|模拟，不调用外部服务|
|cost|支持|本地计算，支持范围以原型为准|
|equals|支持|本地计算，支持范围以原型为准|
|factuality|支持|模拟，不调用外部服务|
|finish-reason|支持|本地计算，支持范围以原型为准|
|g-eval|支持|模拟，不调用外部服务|
|gleu|支持|模拟，不调用外部服务|
|guardrails|支持|模拟，不调用外部服务|
|icontains|支持|本地计算，支持范围以原型为准|
|icontains-all|支持|本地计算，支持范围以原型为准|
|icontains-any|支持|本地计算，支持范围以原型为准|
|is-html|支持|模拟，不调用外部服务|
|is-json|支持|本地计算，支持范围以原型为准|
|is-refusal|支持|模拟，不调用外部服务|
|is-sql|支持|模拟，不调用外部服务|
|is-valid-function-call|支持|模拟，不调用外部服务|
|is-valid-openai-function-call|支持|模拟，不调用外部服务|
|is-valid-openai-tools-call|支持|模拟，不调用外部服务|
|is-xml|支持|本地计算，支持范围以原型为准|
|javascript|支持|模拟，不调用外部服务|
|latency|支持|本地计算，支持范围以原型为准|
|levenshtein|支持|本地计算，支持范围以原型为准|
|llm-rubric|支持|模拟，不调用外部服务|
|pi|支持|模拟，不调用外部服务|
|meteor|支持|模拟，不调用外部服务|
|model-graded-closedqa|支持|模拟，不调用外部服务|
|model-graded-factuality|支持|模拟，不调用外部服务|
|moderation|支持|模拟，不调用外部服务|
|perplexity|支持|模拟，不调用外部服务|
|perplexity-score|支持|模拟，不调用外部服务|
|python|支持|模拟，不调用外部服务|
|regex|支持|本地计算，支持范围以原型为准|
|rouge-l|支持|模拟，不调用外部服务|
|rouge-n|支持|模拟，不调用外部服务|
|rouge-s|支持|模拟，不调用外部服务|
|ruby|支持|模拟，不调用外部服务|
|similar|支持|模拟，不调用外部服务|
|similar:cosine|支持|模拟，不调用外部服务|
|similar:dot|支持|模拟，不调用外部服务|
|similar:euclidean|支持|模拟，不调用外部服务|
|starts-with|支持|本地计算，支持范围以原型为准|
|tool-call-f1|支持|模拟，不调用外部服务|
|skill-used|支持|模拟，不调用外部服务|
|trajectory:goal-success|支持|模拟，不调用外部服务|
|trajectory:tool-args-match|支持|模拟，不调用外部服务|
|trajectory:step-count|支持|模拟，不调用外部服务|
|trajectory:tool-sequence|支持|模拟，不调用外部服务|
|trajectory:tool-used|支持|模拟，不调用外部服务|
|trace-error-spans|支持|模拟，不调用外部服务|
|trace-span-count|支持|模拟，不调用外部服务|
|trace-span-duration|支持|模拟，不调用外部服务|
|search-rubric|支持|模拟，不调用外部服务|
|webhook|支持|模拟，不调用外部服务|
|word-count|支持|本地计算，支持范围以原型为准|
|select-best|无|模拟，不调用外部服务|
|human|无|模拟，不调用外部服务|
|max-score|无|多列本地回放，同分取首列|
|assert-set|无|加权组合，依赖子项|

## 回归验证

在仓库根目录运行 `npm test`。覆盖 3 个模型 × 3 条模板、排除 2 个组合、1 题试跑、8 题 × 2 轮全量、跨列最高分、基线切换、列隐藏、详情与筛选统计。流程回路、确认入库、证据复核和复测队列可在工作台手动体验。

参考 [官方断言文档](https://www.promptfoo.dev/docs/configuration/expected-outputs/)、[提示词配置](https://www.promptfoo.dev/docs/configuration/prompts/) 和 [结果查看器](https://www.promptfoo.dev/docs/usage/web-ui/)。
