---
order: 13
---

# AI 助手架构

## 菜单和模型配置

数据库初始化菜单保留「智能」「AI 问数」「AI 设置」等名称。Web 登录后由 `src/store/user.js` 的 `expandAiMenu` 映射成「AI 助手」「AI 对话」「模型配置」。`src/utils/aiChat.js` 声明额外入口，手机目录复用该定义。排查菜单缺失时先检查原始父菜单和角色，再检查动态扩展及功能开关。

| 动态页面 | 父页面 | 需要的权限 |
| --- | --- | --- |
| `tasks` 定时任务 | `chat` | `ai:chat:use` |
| `tools` 内置工具、`mcp` MCP 管理 | `settings` | `ai:config:edit` |
| `switches` 功能开关、`usage` 模型用量 | `settings` | `ai:config:list` |

模型目录使用 `GET/PUT /ai/config/services`，测试连接和获取模型列表分别使用 `POST /ai/config/services/test` 与 `POST /ai/config/services/models`。`client/ApiFormat.java` 统一解析协议和地址。示例以服务根地址 `https://model.example.com/v1` 说明路径组合，域名仅作示意。

| 协议枚举 | 请求路径 | 注意点 |
| --- | --- | --- |
| `CHAT` | `/v1/chat/completions` | 旧配置未选择协议时沿用该格式。 |
| `RESPONSES` | `/v1/responses` | 测试普通文本、工具返回和流式结束事件。 |
| `ANTHROPIC` | `/v1/messages` | 代码处理根地址已带 `/v1` 的情况，核对最终路径。 |

默认业务模型服务于智能录入、数据整理、智能报告和个人定时任务。对话可单独选模型。接入时逐项测试所需的工具、图片和结构化输出能力。启用外部模型前确认企业允许传输的业务字段，日志和截图中不要记录凭据、附件原文或完整对话。

## 对话、工具与审计

- `AiChatController` 使用 `/ai/chat`。会话发送使用 `POST /ai/chat/conversations/{id}/send`，非流式整轮使用 `complete`，上传文件分别使用 `send-files`、`complete-files`。Web 入口在 `src/api/ai/chat.js`，手机在 `src/pkg-studio`。验证流式文本、停止生成、历史回看及附件授权。代理缓冲见[发布与代理](../edition/release)。
- 在业务模块实现 `framework.ai.AiTool` 并注册为 Bean，声明唯一 `name()`、名称和说明消息键、`parameters()`、`permission()` 及 `execute(AiToolArgs)`。参数可用 `AiSchema` 描述。方法只查有权读取的记录，限制行数和返回字段。新增能力同时检查工具目录、路由、两端标签、企业开关与授权测试。
- 先在「内置工具」测试查询，确认同一用户在原页面和工具中得到一致的数据，再测试自然语言调用。`ai_tool_log` 记录租户、用户、工具、来源、成功状态和耗时，不包含参数或结果。模型消耗查 `ai_usage`、`/ai/config/usage` 和 `/ai/config/records`。
- `LEMON_AI_RESTRICT_SENSITIVE` 控制部分敏感工具是否另外要求 `ai:tool:sensitive`。外部只读工具连接、搜索服务及开放 ERP 查询分别核对 `LEMON_AI_MCP_ENDPOINTS`、`LEMON_AI_SEARCH_ENDPOINTS`、`LEMON_AI_MCP_SERVER_TOOLS`、`LEMON_AI_MCP_PUBLIC_URL`。外部工具使用和对外开放权限分别为 `ai:mcp:use` 与 `ai:mcp:publish`。外部系统有独立的数据范围，需验证连接方实际授权。

智能录入扩展参考 `AiExtractTarget`，提取后转入业务表单复核。数据整理参考 `AiCleanseSource`，采纳、停用和批量操作必须经过原业务校验。其他扩展及用量核对可查 `docs/ai-tools.md`、`docs/ai-business-assistant.md`、`docs/daily-ai.md`。

## 智能报告

## 手动生成报告

1. 先用 `GET /ai/report/sources` 获取有权使用的来源，字段包含 `key`、`label`、`allData`。读取需要 `ai:report:list`，生成需要 `ai:report:generate`，具体来源还有业务授权。
2. 客户端每次打开表单都从未选择状态开始。`POST /ai/report` 提交 `AiReportRequest`，`periodType` 为 `DAY`、`WEEK` 或 `MONTH`，`date` 是期间内的日期。`sources` 显式传入时需包含 1 至 64 个非空来源键。兼容旧客户端省略来源时只使用原经营数据，不能自动带入个人日报。
3. `AiReportService` 在请求阶段收集数据，保存报告记录并返回 ID。后台执行模型请求。通过 `GET /ai/report/{id}` 查看生成状态及正文，通过 `GET /ai/report/{id}/snapshot` 查留存快照。必须保留生成时的租户、身份、语言和来源范围。

例如只生成某天的工作分析，先确认来源列表包含 `dashboard.work`。下列请求会使用模型用量，仅在获准的测试环境提交。

```json
{
  "periodType": "DAY",
  "date": "2026-12-25",
  "sources": ["dashboard.work"]
}
```

新来源实现 `AiReportSource`，声明 `key`、`labelKey`、`permission` 和 `snapshot`。全公司汇总来源根据需要声明 `requiresAllData()`，仅个人或管理关系可见的来源声明 `personal()`。`WorkReportSource` 读取本人及管理范围授权的日报，正文最多 80 篇、文本预算 12,000 字符。计数覆盖授权记录，`partialExcerpts` 提醒正文摘录不全。保存快照前移除 `workExcerpts`，生成的分析正文仍需按报告权限保护。

## 三种执行方式

| 类型 | 实现 | 数据与可见性 |
| --- | --- | --- |
| 手动报告 | `AiReportController`、`AiReportService`、`ai_report` | 用户选来源，生成记录仅本人可见。日报按前一自然日对比。 |
| 公司自动周报和月报 | `AiReportJobs` 注册 `ai.weeklyReport`、`ai.monthlyReport` | 初始排程为每周一 07:00 生成上周报告、每月 1 日 07:30 生成上月报告。排除个人来源，查看需报告权限及全部数据范围。 |
| 个人 AI 定时任务 | `AiSchedules`、`AiTaskController`、`ai_schedule`、`ai_schedule_run` | 按创建人权限执行独立问题，不继承原聊天附件或历史，不自动使用需逐次确认的外部工具。 |

个人任务 `POST /ai/tasks/{id}/run` 可立即运行。`GET /ai/tasks/runs` 查询结果，`GET /ai/tasks/runs/{runId}` 查详情，`POST /ai/tasks/runs/{runId}/chat` 发起追问。删除单次结果与删除任务定义是两项操作。回归时检查结果归属、跨用户隔离、失败记录、任务停用及历史结果保留。

## 扩展接口

详见 [业务模块接入 AI](../guide/ai)、[工作日报权限](../edition/collaboration)、[部署配置](../edition/config)。
