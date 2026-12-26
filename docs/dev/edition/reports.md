---
order: 11
---

# 智能报告与定时执行

![报告来源逐次选择](/images/edition/report.jpg)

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
