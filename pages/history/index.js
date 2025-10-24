const storage = require('../../utils/storage.js');

function weekdayZh(dateStr) {
  const d = new Date(dateStr);
  const w = d.getDay();
  return ['周日','周一','周二','周三','周四','周五','周六'][w];
}

Page({
  data: {
    groups: []
  },
  onShow() {
    const checkIns = storage.getCheckIns() || [];
    const tasks = storage.getTasks() || [];
    const taskMap = {};
    tasks.forEach(t => taskMap[t.id] = t);

    const groupsMap = {};
    checkIns.forEach(ci => {
      const key = ci.date;
      if (!groupsMap[key]) groupsMap[key] = { date: key, items: [], count: 0, totalPoints: 0, weekday: weekdayZh(key) };
      const t = taskMap[ci.taskId];
      const pts = t ? (t.pointsPerCompletion || 0) : 0;
      groupsMap[key].items.push({ time: ci.time, taskName: t ? t.name : '未知任务', points: pts });
      groupsMap[key].count += 1;
      groupsMap[key].totalPoints += pts;
    });

    // 计算当日之星（积分最高的任务）
    Object.values(groupsMap).forEach(g => {
      const acc = {};
      g.items.forEach(it => { acc[it.taskName] = (acc[it.taskName] || 0) + (it.points || 0); });
      const best = Object.keys(acc).sort((a,b) => acc[b] - acc[a])[0];
      g.bestTaskName = best || '';
    });

    const groups = Object.values(groupsMap).sort((a,b) => a.date < b.date ? 1 : -1);
    this.setData({ groups });
  }
});