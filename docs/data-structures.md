# 数据结构说明（中文）

## Task（任务）
- `id`：任务唯一标识（字符串）。
- `name`：任务名称（字符串）。
- `startDate`：开始日期（`YYYY-MM-DD`）。
- `endDate`：结束日期（`YYYY-MM-DD`，可空字符串）。
- `pointsPerCompletion`：每次完成获得的积分（数字）。
- `weeklyTargetCount`：每周目标次数（数字）。
- `enabled`：是否启用（布尔）。
+ - `isExtraBonus`：是否为额外加分任务（布尔，默认 false，导出时标注，不计入周全勤奖励）。
- `createdAt`：创建日期（`YYYY-MM-DD`）。

## RedeemItem（兑换项）
- `id`：兑换项唯一标识（字符串）。
- `title`：标题（字符串）。
- `cost`：消耗积分（数字）。
- `enabled`：是否启用（布尔）。
- `description`：描述（字符串，可空）。

## UserInfo（用户信息）
- `id`：用户唯一标识（字符串）。
- `nickname`：昵称（字符串）。
- `avatarUrl`：头像地址（字符串，可空）。
- `joinDate`：加入日期（`YYYY-MM-DD`）。
- `totalPoints`：当前总积分（数字）。
- `weeklyStreak`：连续全勤周数（数字）。
- `settings`：设置对象
  - `enableReminders`：是否开启提醒（布尔）。
  - `startOfWeek`：一周起始日（数字，1=周一）。
  - `timezone`：时区（字符串，如 `local`）。
  - `weeklyFullBonusPoints`：周全勤奖励积分（数字）。

## CheckIn（打卡记录）
- `id`：打卡记录唯一标识（字符串，格式 `taskId-date-ts`）。
- `taskId`：对应任务 ID（字符串）。
- `date`：打卡日期（`YYYY-MM-DD`）。
- `time`：打卡时间（`HH:mm:ss`）。
- `pointsAwarded`：本次打卡获得的积分（数字）。
- `ts`：时间戳（毫秒）。

## PointTransaction（积分流水）
- `id`：流水记录唯一标识（字符串，含 earn/redeem/adjust/bonus 前缀）。
- `type`：类型（枚举：`earn` 任务获得、`redeem` 兑换扣除、`adjust` 撤销调整、`bonus` 周全勤奖励）。
- `points`：积分变动（数字，负值表示扣除）。
- `date`：发生日期（`YYYY-MM-DD`）。
- `reason`：原因描述（字符串）。
- 关联字段：
  - `relatedCheckInId`：关联打卡记录 ID（任务获得/撤销）。
  - `relatedRedeemId`：关联兑换项 ID（兑换）。
  - `weekStart` / `weekEnd`：奖励对应周范围（全勤奖励）。

## defaults.js（初始数据模块）
- 导出对象：
  - `tasks`：`Task[]`
  - `redeemItems`：`RedeemItem[]`
  - `weeklyFullBonusPoints`：周全勤奖励积分（数字）。

## 其他约束与校验
- 工具页校验逻辑确保 `Task` 与 `RedeemItem` 数组中字段类型正确，`weeklyFullBonusPoints` 为数字。
- 小程序运行时通过 `utils/storage.js:initDefaults` 初始化本地存储，若无数据则从 `defaults.js` 注入。