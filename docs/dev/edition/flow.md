---
order: 9
---

# 流程、打印与定时任务

## 新单据接入审批

1. 业务模块用 `FlowBusiness` 声明流程标识、名称和条件变量，使用 `ApprovalFlow` 固定业务键前缀。流程模型标识与 `processKey` 一致，已发起实例使用的前缀必须继续可解析。
2. 在业务事务中调用 `ApprovalSupport.submit`。流程未发布时执行直接处理回调，已发布时按原状态切换为审批中，启动流程并记录实例 ID。订单审批的调用示例见 `ScmOrderService`。
3. 监听 `FlowFinishedEvent` 并通过 `ApprovalFlow.onFinished` 识别业务。批准时调用正式生效逻辑，拒绝、撤销和终止时布尔结果均为 `false`。若业务需要分别处理，读取事件原始状态。重复通知应避免二次扣库存或二次生成凭证。
4. 若通过 `FlowBusiness.withRecord` 关联附件，核查发起人、审批人和抄送人的实际下载范围。表单新增条件字段时同步改模型设计器、服务端变量定义及运行时取值，保留旧版本实例可执行性。

Flowable 引擎表由应用启动时管理，业务表的增量升级仍需显式执行。流程由「流程模型」发布，工作流用户和组织来自本系统。定位审批卡住时保存业务 ID、流程实例 ID、当前任务及流程定义版本，再对照原单状态和审批记录。

## 公共能力的接入点

| 能力 | 实现要点 |
| --- | --- |
| 单号与打印 | 参考 `ScmDocNos`、`DocNoCatalog`、`DocNoService`，注册稳定类型、日期格式、序号位数与重置周期。复用现有模板与 `PrintPreview.vue`，检查多页、长名称、币种及中文字体。 |
| 附件和历史 | 通过 `RecordType`、`SysRecordAccessService` 核对单据和权限，前端可接入 `AttachmentPanel.vue`、`ChangeLogPanel.vue`。审批附件、私信和 AI 附件分别遵循对应授权。 |
| 缓存 | 使用 `CacheService` 的 Redis 或内存实现，约定前缀、租户、用户和过期时间。新增前缀需核对 `CacheMonitorService`，写成功后按业务范围失效，避免清除无关租户数据。 |
| 消息和外部通知 | 站内提醒链接应能从 Web 和手机解析，打开详情时重新校验权限。公告需核对接收范围与阅读记录。外部渠道只传递业务允许的摘要。 |
| 定时任务 | 实现 `JobHandler` 并注册为 Bean，提供稳定 `key`、名称消息键、默认六段 Cron 和 `run(JobParams)`。`SysJobService` 首次登记后按任务表配置调度，改默认 Cron 不会自动替换已有配置。 |

业务定时任务需明确租户、执行身份和重试规则，避免依赖浏览器登录态。系统定时任务、BI 同步和个人 AI 任务有独立调度入口。排查时同时检查 `lemon.job.enabled`、`lemon.bi.etl-cron`、`lemon.ai.schedule-enabled` 及对应页面开关。BI 默认每天 01:30 同步，具体以部署配置和服务端时区为准。
