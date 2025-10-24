const storage = require('../../utils/storage.js');
const { startOfWeek, endOfWeek, currentDate, startOfMonth, endOfMonth, startOfYear, endOfYear } = require('../../utils/date.js');

Page({
  data: {
    stats: [],
    totalPoints: 0,
    periodCount: 0,
    recentCount: 0,
    recentBars: [],
    granularity: 'week', // 'day' | 'week' | 'month' | 'year'
    periodLabel: '本周'
  },
  onShow() {
    this.computeStats();
  },
  setGranularity(e) {
    const g = e.currentTarget.dataset.g || 'week';
    this.setData({ granularity: g, periodLabel: this.labelFor(g) });
    this.computeStats();
  },
  labelFor(g) { return g === 'day' ? '今天' : g === 'week' ? '本周' : g === 'month' ? '本月' : '本年'; },
  getPeriodRange(g, user) {
    if (g === 'day') {
      const d = currentDate();
      return { start: d, end: d };
    } else if (g === 'week') {
      const sow = startOfWeek(null, user.settings?.startOfWeek || 1);
      const eow = endOfWeek(sow, user.settings?.startOfWeek || 1);
      return { start: sow, end: eow };
    } else if (g === 'month') {
      return { start: startOfMonth(null), end: endOfMonth(null) };
    } else {
      return { start: startOfYear(null), end: endOfYear(null) };
    }
  },
  computeStats() {
    const tasks = (storage.getTasks() || []).filter(t => t.enabled);
    const checkIns = storage.getCheckIns() || [];
    const user = storage.getUserInfo();
    const g = this.data.granularity;
    const { start, end } = this.getPeriodRange(g, user);

    const counts = {};
    tasks.forEach(t => counts[t.id] = 0);

    let periodCount = 0;
    checkIns.forEach(ci => {
      if (ci.date >= start && ci.date <= end) {
        counts[ci.taskId] = (counts[ci.taskId] || 0) + 1;
        periodCount += 1;
      }
    });

    // 统计页徽章：仅在“本周”粒度计算本周目标是否全部达成
    let goalAllTargetsMet = false;
    if (g === 'week') {
      goalAllTargetsMet = tasks
        .filter(t => (t.weeklyTargetCount || 0) > 0 && !t.isExtraBonus)
        .every(t => (counts[t.id] || 0) >= (t.weeklyTargetCount || 0));
    }

    const stats = tasks.map(t => {
      const wc = counts[t.id] || 0;
      const target = t.weeklyTargetCount;
      const percent = Math.min(100, Math.round(100 * wc / Math.max(1, target)));
      return {
        id: t.id,
        name: t.name,
        weeklyTargetCount: target,
        weeklyCount: wc,
        weeklyPercent: percent,
        weeklyGoalReached: wc >= target
      };
    });

    // Period points sum
    const periodPoints = checkIns.reduce((sum, ci) => {
      if (ci.date >= start && ci.date <= end) {
        sum += (ci.pointsAwarded || 0);
      }
      return sum;
    }, 0);

    // Top tasks by count (desc)
    const topTasks = stats.slice().sort((a,b) => b.weeklyCount - a.weeklyCount).slice(0, 3);

    // Goal reached count and total task count
    const goalReachedCount = stats.filter(s => s.weeklyGoalReached).length;
    const totalTaskCount = tasks.length;

    // Recent 7 days bar chart with macaron classes
    const recentBars = this.computeRecentBars(checkIns);

    // Keep recent 7 days count for a quick glance
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 6);
    const recentCount = checkIns.filter(ci => {
      const d = new Date(ci.date);
      return d >= sevenDaysAgo && d <= now;
    }).length;

    this.setData({
      stats,
      totalPoints: user.totalPoints || 0,
      recentCount,
      periodCount,
      recentBars,
      periodPoints,
      topTasks,
      goalReachedCount,
      totalTaskCount,
      goalAllTargetsMet
    });
  },
  computeRecentBars(checkIns) {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const label = `${d.getMonth()+1}/${d.getDate()}`;
      const ds = `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}-${('0'+d.getDate()).slice(-2)}`;
      days.push({ ds, label });
    }
    const countsMap = {};
    checkIns.forEach(ci => { countsMap[ci.date] = (countsMap[ci.date] || 0) + 1; });
    const max = Math.max(1, ...days.map(d => countsMap[d.ds] || 0));
    const palette = ['macaron-pink','macaron-mint','macaron-lavender','macaron-lemon','macaron-blue','macaron-peach','macaron-mint'];
    return days.map((d, idx) => {
      const count = countsMap[d.ds] || 0;
      const h = 24 + Math.round(96 * count / max); // 24~120rpx height
      const cls = palette[idx % palette.length];
      return { date: d.ds, label: d.label, count, h, cls };
    });
  },
  onExportExcel() {
     const fs = wx.getFileSystemManager && wx.getFileSystemManager();
     if (!fs) {
       wx.showToast({ title: '当前环境不支持导出', icon: 'none' });
       return;
     }
     const storage = require('../../utils/storage.js');
     const user = storage.getUserInfo();
     const checkIns = storage.getCheckIns() || [];
     const tasksAll = storage.getTasks() || [];
     const { periodLabel, granularity } = this.data;
     const { start, end } = this.getPeriodRange(granularity, user);

     // 过滤周期内的打卡，并收集任务集合（包含停用任务）
     const cis = checkIns.filter(ci => ci.date >= start && ci.date <= end);
     const taskIdSet = new Set(cis.map(ci => ci.taskId));
     const taskMap = {};
-    tasksAll.forEach(t => { taskMap[t.id] = t.name; });
+    tasksAll.forEach(t => { taskMap[t.id] = (t.name || `任务#${t.id}`) + (t.isExtraBonus ? '【额外加分】' : ''); });
     const taskIds = Array.from(taskIdSet);
     // 优先按任务名排序；无名或缺失则按ID
     taskIds.sort((a,b) => {
       const na = taskMap[a] || `任务#${a}`;
       const nb = taskMap[b] || `任务#${b}`;
       return na.localeCompare(nb, 'zh-Hans-CN');
     });

     // 生成日期列表（按天）
     const fmt = (d) => `${d.getFullYear()}-${('0'+(d.getMonth()+1)).slice(-2)}-${('0'+d.getDate()).slice(-2)}`;
     const dStart = new Date(start);
     const dEnd = new Date(end);
     const days = [];
     let cur = new Date(dStart);
     while (cur <= dEnd) {
       days.push(fmt(cur));
       const next = new Date(cur);
       next.setDate(cur.getDate() + 1);
       cur = next;
     }

     // 构建 day × task 计数矩阵
     const countMap = {}; // key: `${date}::${taskId}` => count
     cis.forEach(ci => {
       const key = `${ci.date}::${ci.taskId}`;
       countMap[key] = (countMap[key] || 0) + 1;
     });

     // 构建表头与行
     const headerCells = ['日期'].concat(taskIds.map(id => taskMap[id] || `任务#${id}`));
     const header = `<tr>${headerCells.map(h => `<th>${h}</th>`).join('')}</tr>`;
     const rows = days.map(ds => {
        const countsPerTask = taskIds.map(id => countMap[`${ds}::${id}`] || 0);
        const rowTotal = countsPerTask.reduce((s, n) => s + n, 0);
        const rowStyle = rowTotal > 0 ? ' style="background-color:#e6ffed;"' : '';
        const cells = [ds].concat(countsPerTask);
        return `<tr${rowStyle}>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
      }).join('');

     // 合计行（每任务在周期内总次数）
     const totals = ['合计'].concat(taskIds.map(id => cis.filter(ci => ci.taskId === id).length));
     const summary = `<tr>${totals.map(c => `<td>${c}</td>`).join('')}</tr>`;

     const html = `<!DOCTYPE html><html><head><meta charset=\"UTF-8\"></head><body><div>周期：${periodLabel}（${start} ~ ${end}）</div><div>注：表头带【额外加分】的任务不计入周全勤奖励。</div><table border=\"1\">${header}${rows}${summary}</table></body></html>`;
     const filePath = `${wx.env.USER_DATA_PATH}/stats_daily_${granularity}_${Date.now()}.xls`;
     try {
       fs.writeFileSync(filePath, html, 'utf8');
       wx.openDocument({
         filePath,
         fileType: 'xls',
         showMenu: true,
         success: () => wx.showToast({ title: '已导出并打开', icon: 'success' }),
         fail: () => wx.showToast({ title: '打开失败', icon: 'none' })
       });
     } catch (e) {
       wx.showToast({ title: '导出失败', icon: 'none' });
     }
   },
});