# 架构说明

## 总览
- 小程序页面位于 `pages/`，每页包含 `index.js/index.wxml/index.json`（`index.wxss` 非必需，样式主要在 `app.wxss`）。
- 共享工具位于 `utils/`，含日期工具与存储/业务逻辑封装。
- 初始数据在 `data/defaults.js`。

## 页面模块
- `pages/home`：
  - 负责当日与当周任务展示与打卡交互。
  - 含滑动撤销、周进度条、今日统计与“管理”入口。
- `pages/history`：
  - 负责按日聚合展示时间轴，嵌套当日打卡明细。
- `pages/stats`：
  - 负责近期柱状图、周期任务统计、排行与达成提示。
- `pages/redeem`：
  - 负责可兑换项目展示、兑换流程与历史记录。
- `pages/manage`：
  - 负责任务与兑换项的 CRUD、启用停用、周全勤积分配置。
  - 负责数据导出、`defaults.js` 复制。
+  - 支持设置“额外加分任务”（不计入周全勤奖励）。

## 业务与数据
- `utils/date.js`：
  - 提供当前日期/时间、周/月/年范围计算，周起始日可配置。
- `utils/storage.js`：
  - 封装 `wx` 本地存储访问与业务操作：
    - 初始化默认数据（从 `data/defaults.js`）。
    - 任务打卡、撤销打卡，生成积分流水（earn/adjust）。
    - 兑换扣分，记录积分流水（redeem）。
-    - 检查并发放周全勤奖励（所有任务达成周目标）。
+    - 检查并发放周全勤奖励（排除标记为“额外加分”的任务）。


## 工具页（可选）
- 路径：`tools/edit-defaults.html`，脚本：`tools/edit-defaults.js`。
- 使用：在项目根目录运行 `python3 -m http.server 8000` 后，浏览器打开 `http://localhost:8000/tools/edit-defaults.html`。
- 功能：读取项目 `data/defaults.js`、校验 JSON、下载模块文本、（兼容）写回文件。

## 运行说明
- 小程序运行：使用微信开发者工具导入根目录。