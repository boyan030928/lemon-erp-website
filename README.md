# 柠檬 ERP 企业版图文文档

[用户手册](https://boyan030928.github.io/lemon-erp-website/manual/guide/) · [开发文档](https://boyan030928.github.io/lemon-erp-website/dev/start/)

基于 [MakeSomeFakeNews/lemon-erp-website](https://github.com/MakeSomeFakeNews/lemon-erp-website) 的 1.3.1 版文档及 VitePress 主题调整，沿用 Apache-2.0 许可。原始图片和通用功能说明归原作者。2026 年 12 月 26 日修订工作站、工作日报、私信、AI 助手、手机端操作、技术说明及截图查看功能。演示截图使用虚构数据，手机端新版配图取自共用 H5 页面。

## 本地预览与发布

使用 Node.js 22，依次执行 `npm ci` 与 `npm run dev`。本地站点使用 `/lemon-erp-website/` 基路径。运行 `npm run build` 生成静态站点。推送到 main 后由 GitHub Actions 构建并发布到 GitHub Pages。

页面放入 docs/manual 或 docs/dev 对应目录，侧栏按 order 字段排序。定制版图片在 docs/public/images/edition。仅提交公开文档与示例素材。
