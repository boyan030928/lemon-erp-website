---
order: 7
---

# 订单、库存与财务联动

## 跟踪一次销售出库

从销售订单开始，用同一客户、物料、仓库和单号贯穿各模块。对照页面操作、接口、数据库状态三处结果，可以定位差异发生在录单、审核、库存还是财务。

| 步骤 | 请求或代码 | 预期结果 |
| --- | --- | --- |
| 1 建单 | `POST /scm/sales/order`，`ScmOrderController → ScmOrderService` | 返回订单 ID。核对 `scm_order` 和明细，实物库存尚未减少。 |
| 2 审核 | `POST /scm/sales/order/{id}/approve` | 业务返回值 `true` 表示已发起流程，`false` 表示直接审核。发起流程后需继续查状态，不能把布尔值当通用成功标记。 |
| 3 存草稿 | `POST /scm/salesOut/drafts`，`ScmTradeDraftService` | 启用 `scm.tradeDoc.draft` 时按权限走草稿。写 `scm_trade_draft` 和明细，库存、执行量及应收均不变。 |
| 4 正式出库 | `POST /scm/salesOut/drafts/{id}/post`，或按配置直接 `POST /scm/salesOut` | 草稿审核返回正式单 ID。`ScmTradeDocService` 处理业务行、来源及订单执行量，调用 `WmsStockDocService.createConfirmed` 处理仓库单据。 |
| 5 核对库存与应收 | `TradeDocConfirmedEvent → FinBillService.onTradeDocConfirmed` | 核对 `scm_trade_doc`、`wms_stock_doc`、`wms_stock_flow` 与 `fin_bill` 的来源关系。运费依承担方式另查 `TradeFreightEvent`、`PurchaseFreightEvent`。 |
| 6 收款与记账 | `FinSettlementService`、`FinVoucherService`、`FinPeriodService` | 逐笔核销后核对应收余额、资金日记账、凭证和期间。已生成的应收单与已到账收款应分别验证。 |

`ScmTradeDraftService.post` 在事务中先尝试移除草稿，再以原单号、制单人和部门调用正式过账逻辑。并发审核只允许一次成功，后续创建失败要回滚。客户端不能自行串联删除草稿和新建正式单。采购入库、采购退货、销售出库、销售退货分别使用 `purchaseIn`、`purchaseReturn`、`salesOut`、`salesReturn`，共用 `api/scm/trade.js`。

## 金额和库存变更检查表

- **取价与优惠**沿 `ScmOrderPricingService`、`ScmPriceControlService`、`ScmSalesPriceGuard` 核实执行价、价目表、等级、有效期、单位、折扣及权限。分批履约要校验整单优惠分摊、末批尾差、退货原价与赠品，不能只用数量乘原单价重算净额。
- **库存与成本**沿 `StockService`、`StockCostService`、`FinCostService` 区分即时库存成本和期末成本核算。批次、序列号、预留、冻结、寄售仓、在途调拨和已核算期间分别测试。业务自动生成的仓库单据复用原入口，避免重复记账。
- **往来与账套**逐项检查原币、本位币、汇率、折让、预收预付、红字及核销余额。不同本位币的历史金额不能通过直接切换币种标志转换。新账套初始化和迁移方案见 `docs/base-currency.md`。税务科目和凭证映射跟随企业信息及业务发生时口径。
- **报表**在 `BiJxcMapper.xml` 查实时进销存汇总，在 `BiEtlService`、`BiEtlMapper.xml` 查分析数据构建。`BiTraceService` 用于跨模块追溯。比较前固定时区、业务日期、币种、税额、退货口径和同步时间。
