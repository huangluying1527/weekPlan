const { currentDate, currentTime, startOfWeek, endOfWeek } = require('./date.js');

const USER_INFO_KEY = 'userInfo';
const TASKS_KEY = 'tasks';
const CHECK_INS_KEY = 'checkIns';
const POINTS_KEY = 'pointTransactions';
const REDEEM_ITEMS_KEY = 'redeemItems';
const WEEKLY_FULL_BONUS = 20;

function initDefaults() {
  try {
    const defaults = require('../data/defaults.js');
    if (!wx.getStorageSync(USER_INFO_KEY)) {
      wx.setStorageSync(USER_INFO_KEY, {
        id: 'u1',
        nickname: '游客',
        avatarUrl: '',
        joinDate: currentDate(),
        totalPoints: 0,
        weeklyStreak: 0,
        settings: { enableReminders: false, startOfWeek: 1, timezone: 'local', weeklyFullBonusPoints: (defaults.weeklyFullBonusPoints ?? 30) }
      });
    }
    if (!wx.getStorageSync(TASKS_KEY)) {
      wx.setStorageSync(TASKS_KEY, defaults.tasks);
    }
    if (!wx.getStorageSync(REDEEM_ITEMS_KEY)) {
      wx.setStorageSync(REDEEM_ITEMS_KEY, defaults.redeemItems);
    }
    if (!wx.getStorageSync(CHECK_INS_KEY)) {
      wx.setStorageSync(CHECK_INS_KEY, []);
    }
    if (!wx.getStorageSync(POINTS_KEY)) {
      wx.setStorageSync(POINTS_KEY, []);
    }
  } catch (e) {
    console.warn('initDefaults error', e);
  }
}

function getUserInfo() { return wx.getStorageSync(USER_INFO_KEY) || {}; }
function setUserInfo(u) { wx.setStorageSync(USER_INFO_KEY, u); }

function getTasks() { return wx.getStorageSync(TASKS_KEY) || []; }
function setTasks(tasks) { wx.setStorageSync(TASKS_KEY, tasks); }

function getCheckIns() { return wx.getStorageSync(CHECK_INS_KEY) || []; }
function setCheckIns(list) { wx.setStorageSync(CHECK_INS_KEY, list); }

function getPoints() { return wx.getStorageSync(POINTS_KEY) || []; }
function setPoints(list) { wx.setStorageSync(POINTS_KEY, list); }

function getRedeemItems() { return wx.getStorageSync(REDEEM_ITEMS_KEY) || []; }
function setRedeemItems(items) { wx.setStorageSync(REDEEM_ITEMS_KEY, items); }

function addCheckIn(taskId) {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === taskId && t.enabled);
  if (!task) return { success: false, message: '任务不存在或未启用' };

  const date = currentDate();
  const list = getCheckIns();

  const ts = Date.now();
  const record = { id: `${taskId}-${date}-${ts}`, taskId, date, time: currentTime(), pointsAwarded: task.pointsPerCompletion, ts };
  list.push(record);
  setCheckIns(list);

  const user = getUserInfo();
  user.totalPoints = (user.totalPoints || 0) + task.pointsPerCompletion;
  setUserInfo(user);

  const pts = getPoints();
  pts.push({ id: `earn-${record.id}`, type: 'earn', points: task.pointsPerCompletion, date, reason: `完成任务:${task.name}`, relatedCheckInId: record.id });
  setPoints(pts);

  return { success: true, record };
}

function redeem(itemId) {
  const items = getRedeemItems();
  const item = items.find(i => i.id === itemId && i.enabled);
  if (!item) return { success: false, message: '兑换项不存在或未启用' };

  const user = getUserInfo();
  if ((user.totalPoints || 0) < item.cost) {
    return { success: false, message: '积分不足' };
  }
  user.totalPoints -= item.cost;
  setUserInfo(user);

  const date = currentDate();
  const pts = getPoints();
  pts.push({ id: `redeem-${itemId}-${date}`, type: 'redeem', points: -item.cost, date, reason: `兑换:${item.title}`, relatedRedeemId: itemId });
  setPoints(pts);

  return { success: true };
}

function undoLastCheckInForTaskToday(taskId) {
  const date = currentDate();
  const list = getCheckIns();
  const candidates = list.filter(ci => ci.taskId === taskId && ci.date === date);
  if (candidates.length === 0) return { success: false, message: '今日无可撤销记录' };
  candidates.sort((a,b) => (a.ts || 0) - (b.ts || 0));
  const target = candidates[candidates.length - 1];

  const newList = list.filter(ci => ci.id !== target.id);
  setCheckIns(newList);

  const user = getUserInfo();
  user.totalPoints = Math.max(0, (user.totalPoints || 0) - (target.pointsAwarded || 0));
  setUserInfo(user);

  const pts = getPoints();
  pts.push({ id: `undo-${target.id}`, type: 'adjust', points: -(target.pointsAwarded || 0), date, reason: `撤销任务:${taskId}`, relatedCheckInId: target.id });
  setPoints(pts);

  return { success: true, record: target };
}

function undoCheckInById(checkInId) {
  const list = getCheckIns();
  const target = list.find(ci => ci.id === checkInId);
  if (!target) return { success: false, message: '记录不存在' };

  const newList = list.filter(ci => ci.id !== target.id);
  setCheckIns(newList);

  const user = getUserInfo();
  user.totalPoints = Math.max(0, (user.totalPoints || 0) - (target.pointsAwarded || 0));
  setUserInfo(user);

  const date = currentDate();
  const pts = getPoints();
  pts.push({ id: `undo-${target.id}`, type: 'adjust', points: -(target.pointsAwarded || 0), date, reason: `撤销任务:${target.taskId}`, relatedCheckInId: target.id });
  setPoints(pts);

  return { success: true, record: target };
}

function grantWeeklyFullBonusIfEligible() {
  const user = getUserInfo();
  const sow = startOfWeek(null, user.settings?.startOfWeek || 1);
  const eow = endOfWeek(sow, user.settings?.startOfWeek || 1);

  const tasks = (getTasks() || []).filter(t => t.enabled);
  const checkIns = getCheckIns() || [];

  const counts = {};
  tasks.forEach(t => counts[t.id] = 0);
  checkIns.forEach(ci => {
    if (ci.date >= sow && ci.date <= eow) {
      counts[ci.taskId] = (counts[ci.taskId] || 0) + 1;
    }
  });

  const allTargetsMet = tasks
    .filter(t => (t.weeklyTargetCount || 0) > 0 && !t.isExtraBonus)
    .every(t => (counts[t.id] || 0) >= (t.weeklyTargetCount || 0));
  if (!allTargetsMet) return { granted: false, reason: 'not_eligible' };

  const pts = getPoints();
  const bonusId = `bonus-week-full-${sow}`;
  if (pts.find(p => p.id === bonusId)) return { granted: false, reason: 'already_granted' };

  const bonusPoints = (user.settings && user.settings.weeklyFullBonusPoints) || WEEKLY_FULL_BONUS;
  const newPts = { id: bonusId, type: 'bonus', points: bonusPoints, date: currentDate(), reason: '周全勤奖励（任务周目标全部达成）', weekStart: sow, weekEnd: eow };
  pts.push(newPts);
  setPoints(pts);

  user.totalPoints = (user.totalPoints || 0) + bonusPoints;
  user.weeklyStreak = (user.weeklyStreak || 0) + 1;
  setUserInfo(user);

  return { granted: true, points: bonusPoints };
}
module.exports = {
  initDefaults,
  getUserInfo,
  setUserInfo,
  getTasks,
  setTasks,
  getCheckIns,
  setCheckIns,
  getPoints,
  setPoints,
  getRedeemItems,
  setRedeemItems,
  addCheckIn,
  redeem,
  undoLastCheckInForTaskToday,
  undoCheckInById,
  grantWeeklyFullBonusIfEligible
};