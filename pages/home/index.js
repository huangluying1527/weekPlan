const storage = require('../../utils/storage.js');
const { currentDate, startOfWeek, endOfWeek } = require('../../utils/date.js');

Page({
  data: {
    viewTasks: [],
    viewTasksRegular: [],
    viewTasksExtra: [],
    todayCounts: {},
    weeklyCounts: {},
    weeklySummaryCount: 0,
    userInfo: {},
    swipeStartX: 0,
    swipeShown: {},
    hasExtraTasks: false
  },
  onShow() {
    const tasks = (storage.getTasks() || []).filter(t => t.enabled);
    const checkIns = storage.getCheckIns() || [];
    const userInfo = storage.getUserInfo();

    const today = currentDate();
    const sow = startOfWeek(null, userInfo.settings?.startOfWeek || 1);
    const eow = endOfWeek(sow, userInfo.settings?.startOfWeek || 1);

    const todayCounts = {};
    const weeklyCounts = {};
    tasks.forEach(t => { todayCounts[t.id] = 0; weeklyCounts[t.id] = 0; });

    const allowedTaskIds = new Set(tasks.filter(t => !t.isExtraBonus).map(t => t.id));

    let weeklySummaryCount = 0;
    checkIns.forEach(ci => {
      if (ci.date === today) {
        todayCounts[ci.taskId] = (todayCounts[ci.taskId] || 0) + 1;
      }
      if (ci.date >= sow && ci.date <= eow) {
        weeklyCounts[ci.taskId] = (weeklyCounts[ci.taskId] || 0) + 1;
        if (allowedTaskIds.has(ci.taskId)) {
          weeklySummaryCount += 1;
        }
      }
    });

    const viewTasks = tasks.map(t => {
      const wc = weeklyCounts[t.id] || 0;
      const tc = todayCounts[t.id] || 0;
      const percent = Math.min(100, Math.round(100 * wc / Math.max(1, t.weeklyTargetCount)));
      const reached = wc >= t.weeklyTargetCount;
      return {
        ...t,
        weeklyCount: wc,
        todayCount: tc,
        weeklyPercent: percent,
        weeklyGoalReached: reached
      };
    });
    const viewTasksRegular = viewTasks.filter(t => !t.isExtraBonus);
    const viewTasksExtra = viewTasks.filter(t => !!t.isExtraBonus);

    const todayTotalTasks = viewTasks.length;
    const todayCompletedCount = viewTasks.filter(t => (t.todayCount || 0) > 0).length;
    const todayRemaining = Math.max(0, todayTotalTasks - todayCompletedCount);
    const weeklyGoalsReachedCount = viewTasks.filter(t => t.weeklyGoalReached).length;


    const quotes = [
      '保持节律，小步快跑，稳步进步',
      '今天也要元气满满地打卡！',
      '做一件小事，积累成大事',
      '遇见更好的自己，从一次打卡开始'
    ];
    const heroQuote = quotes[Math.floor(Math.random() * quotes.length)];

    // 本周完成百分比（累计打卡次数 / 总目标次数）
    const weeklyTotalTarget = (storage.getTasks() || []).filter(t => t.enabled && !t.isExtraBonus).reduce((sum, t) => sum + (t.weeklyTargetCount || 0), 0);
    const weeklyPercentTotal = Math.min(100, Math.round(100 * weeklySummaryCount / Math.max(1, weeklyTotalTarget)));

    // 触发周全勤奖励（当周每日均有打卡且未发放）
    const bonusRes = storage.grantWeeklyFullBonusIfEligible && storage.grantWeeklyFullBonusIfEligible();
    const bonusDelta = bonusRes && bonusRes.granted ? (bonusRes.points || 0) : 0;
    if (bonusRes && bonusRes.granted) {
      wx.showToast({ title: `周全勤奖励 +${bonusDelta}积分`, icon: 'success' });
    }

    this.setData({
      viewTasks,
      viewTasksRegular,
      viewTasksExtra,
      todayCounts,
      weeklyCounts,
      weeklySummaryCount,
      userInfo: { ...userInfo, totalPoints: (userInfo.totalPoints || 0) + bonusDelta },
      todayTotalTasks,
      todayCompletedCount,
      todayRemaining,
      weeklyGoalsReachedCount,
      weeklyPercentTotal,
      heroQuote,
      hasExtraTasks: viewTasksExtra.length > 0
    });
  },
  onCardTap(e) {
    const id = e.currentTarget.dataset.id;
    if (this.data.swipeShown[id]) {
      const swipeShown = {}; // 关闭所有浮层
      this.setData({ swipeShown });
      return;
    }
    const res = storage.addCheckIn(id);
    if (res.success) {
      const pts = res.record && res.record.pointsAwarded ? res.record.pointsAwarded : 0;
      wx.showToast({ title: `已打卡 +${pts}积分`, icon: 'success' });
      this.onShow();
    } else {
      wx.showToast({ title: res.message || '操作失败', icon: 'none' });
    }
  },
  onUndoTap(e) {
    const id = e.currentTarget.dataset.id;
    const task = this.data.viewTasks.find(t => t.id === id);
    if (!task || (task.todayCount || 0) === 0) {
      wx.showToast({ title: '今日未打卡，无法撤销', icon: 'none' });
      this.setData({ swipeShown: {} });
      return;
    }
    const res = storage.undoLastCheckInForTaskToday(id);
    if (res.success) {
      wx.showToast({ title: '撤销成功，积分已返还', icon: 'success' });
      this.setData({ swipeShown: {} });
      this.onShow();
    } else {
      wx.showToast({ title: res.message || '无可撤销记录', icon: 'none' });
      this.setData({ swipeShown: {} });
    }
  },
  onTouchStart(e) {
    const x = (e.touches && e.touches[0] && e.touches[0].clientX) || 0;
    this.setData({ swipeStartX: x });
  },
  onTouchMove(e) {
    const id = e.currentTarget.dataset.id;
    const x = (e.touches && e.touches[0] && e.touches[0].clientX) || 0;
    const delta = x - this.data.swipeStartX;

    // 限制：未打卡不能左滑撤销
    const task = this.data.viewTasks.find(t => t.id === id);
    const canUndo = (task && (task.todayCount || 0) > 0);

    if (delta < -30) {
      if (!canUndo) {
        // 不可撤销则不显示浮层
        return;
      }
      // 只显示当前卡片的撤销浮层
      this.setData({ swipeShown: { [id]: true } });
    } else if (delta > 20) {
      // 右滑关闭所有浮层
      this.setData({ swipeShown: {} });
    }
  },
  onTouchEnd(e) {
    // 不处理，tap 事件负责打卡或关闭浮层
  },
  onManageTap() {
    wx.navigateTo({ url: '/pages/manage/index' });
  }
});