const storage = require('../../utils/storage.js');
const { currentDate } = require('../../utils/date.js');

function addYearsStr(dateStr, years) {
  try {
    const d = dateStr ? new Date(dateStr) : new Date();
    d.setFullYear(d.getFullYear() + years);
    const y = d.getFullYear();
    const m = ('0' + (d.getMonth() + 1)).slice(-2);
    const dd = ('0' + d.getDate()).slice(-2);
    return `${y}-${m}-${dd}`;
  } catch (e) { return dateStr; }
}

Page({
  data: {
    tasks: [],
    redeemItems: [],
    user: {},
    newTask: { name: '', pointsPerCompletion: 1, weeklyTargetCount: 1, isExtraBonus: false, startDate: '', endDate: '' },
    newRedeem: { title: '', cost: 10, description: '' },
    bonusPointsDraft: 0,
    exportPath: '',
    showAddTaskModal: false,
    showAddRedeemModal: false,
    editingTaskId: null,
    editingRedeemId: null
  },
  onShow() {
    const tasks = storage.getTasks() || [];
    const redeemItems = storage.getRedeemItems() || [];
    const user = storage.getUserInfo() || {};
    this.setData({ tasks, redeemItems, user, bonusPointsDraft: (user.settings && user.settings.weeklyFullBonusPoints) || 0 });
  },
  // Task Add inputs
  onNewTaskNameInput(e) { this.setData({ newTask: { ...this.data.newTask, name: e.detail.value } }); },
  onNewTaskPointsInput(e) { const v = parseInt(e.detail.value || '0'); this.setData({ newTask: { ...this.data.newTask, pointsPerCompletion: Math.max(0, v) } }); },
  onNewTaskWeeklyInput(e) { const v = parseInt(e.detail.value || '0'); this.setData({ newTask: { ...this.data.newTask, weeklyTargetCount: Math.max(0, v) } }); },
  onNewTaskStartDateChange(e) { const v = e.detail.value; this.setData({ newTask: { ...this.data.newTask, startDate: v } }); },
  onNewTaskEndDateChange(e) { const v = e.detail.value; this.setData({ newTask: { ...this.data.newTask, endDate: v } }); },
  onAddTaskTap() {
    const nt = this.data.newTask;
    if (!nt.name) { wx.showToast({ title: '请输入任务名称', icon: 'none' }); return; }
    const id = 't' + Date.now();
    const start = nt.startDate || currentDate();
    const end = typeof nt.endDate === 'string' ? nt.endDate : addYearsStr(start, 1);
    const newTaskObj = { id, name: nt.name, startDate: start, endDate: end || '', pointsPerCompletion: nt.pointsPerCompletion || 0, weeklyTargetCount: nt.weeklyTargetCount || 0, isExtraBonus: !!nt.isExtraBonus, enabled: true, createdAt: currentDate() };
    const tasks = (storage.getTasks() || []).concat(newTaskObj);
    storage.setTasks(tasks);
    wx.showToast({ title: '已添加任务', icon: 'success' });
    this.setData({ tasks, newTask: { name: '', pointsPerCompletion: 1, weeklyTargetCount: 1, isExtraBonus: false, startDate: '', endDate: '' }, showAddTaskModal: false });
  },
  onDeleteTaskTap(e) {
    const id = e.currentTarget.dataset.id;
    const tasks = (storage.getTasks() || []).filter(t => t.id !== id);
    storage.setTasks(tasks);
    wx.showToast({ title: '已删除任务', icon: 'success' });
    this.setData({ tasks });
  },
  onToggleTaskEnabledTap(e) {
    const id = e.currentTarget.dataset.id;
    const tasks = storage.getTasks() || [];
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    t.enabled = !t.enabled;
    storage.setTasks(tasks);
    wx.showToast({ title: t.enabled ? '已启用' : '已停用', icon: 'success' });
    this.setData({ tasks });
  },
  onEditTaskTap(e) {
    const id = e.currentTarget.dataset.id;
    const tasks = storage.getTasks() || [];
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    this.setData({
      showAddTaskModal: true,
      editingTaskId: id,
      newTask: { name: t.name, pointsPerCompletion: t.pointsPerCompletion, weeklyTargetCount: t.weeklyTargetCount, isExtraBonus: !!t.isExtraBonus, startDate: t.startDate || '', endDate: t.endDate || '' }
    });
  },
  onAddTaskPlusTap() {
    const start = currentDate();
    const end = addYearsStr(start, 1);
    this.setData({
      showAddTaskModal: true,
      editingTaskId: null,
      newTask: { name: '', pointsPerCompletion: 1, weeklyTargetCount: 1, isExtraBonus: false, startDate: start, endDate: end }
    });
  },
  onAddTaskModalCancel() { this.setData({ showAddTaskModal: false, editingTaskId: null }); },
  onAddTaskModalConfirm() {
    if (this.data.editingTaskId) {
      const id = this.data.editingTaskId;
      const et = this.data.newTask;
      const tasks = storage.getTasks() || [];
      const idx = tasks.findIndex(x => x.id === id);
      if (idx >= 0) {
        tasks[idx].name = et.name;
        tasks[idx].pointsPerCompletion = et.pointsPerCompletion;
        tasks[idx].weeklyTargetCount = et.weeklyTargetCount;
        tasks[idx].isExtraBonus = !!et.isExtraBonus;
        tasks[idx].startDate = et.startDate || tasks[idx].startDate;
        tasks[idx].endDate = typeof et.endDate === 'string' ? et.endDate : tasks[idx].endDate;
        storage.setTasks(tasks);
        wx.showToast({ title: '已保存', icon: 'success' });
        this.setData({ tasks, showAddTaskModal: false, editingTaskId: null });
      }
    } else {
      this.onAddTaskTap();
    }
  },

  onTaskItemTap(e) {
    const id = e.currentTarget.dataset.id;
    const tasks = storage.getTasks() || [];
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.onEditTaskTap({ currentTarget: { dataset: { id } } });
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认删除',
            content: `确定删除任务：“${t.name}”吗？`,
            success: (m) => { if (m.confirm) this.onDeleteTaskTap({ currentTarget: { dataset: { id } } }); }
          });
        }
      }
    });
  },
  onTaskItemLongPress(e) {
    const id = e.currentTarget.dataset.id;
    const tasks = storage.getTasks() || [];
    const t = tasks.find(x => x.id === id);
    if (!t) return;
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.onEditTaskTap({ currentTarget: { dataset: { id } } });
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认删除',
            content: `确定删除任务：“${t.name}”吗？`,
            success: (m) => { if (m.confirm) this.onDeleteTaskTap({ currentTarget: { dataset: { id } } }); }
          });
        }
      }
    });
  },

  // Redeem Add inputs
  onNewRedeemTitleInput(e) { this.setData({ newRedeem: { ...this.data.newRedeem, title: e.detail.value } }); },
  onNewRedeemCostInput(e) { const v = parseInt(e.detail.value || '0'); this.setData({ newRedeem: { ...this.data.newRedeem, cost: Math.max(0, v) } }); },
  onNewRedeemDescInput(e) { this.setData({ newRedeem: { ...this.data.newRedeem, description: e.detail.value } }); },
  onAddRedeemTap() {
    const nr = this.data.newRedeem;
    if (!nr.title) { wx.showToast({ title: '请输入标题', icon: 'none' }); return; }
    const id = 'r' + Date.now();
    const newItem = { id, title: nr.title, cost: nr.cost || 0, enabled: true, description: nr.description || '' };
    const redeemItems = (storage.getRedeemItems() || []).concat(newItem);
    storage.setRedeemItems(redeemItems);
    wx.showToast({ title: '已添加兑换项', icon: 'success' });
    this.setData({ redeemItems, newRedeem: { title: '', cost: 10, description: '' }, showAddRedeemModal: false });
  },
  onDeleteRedeemTap(e) {
    const id = e.currentTarget.dataset.id;
    const redeemItems = (storage.getRedeemItems() || []).filter(r => r.id !== id);
    storage.setRedeemItems(redeemItems);
    wx.showToast({ title: '已删除兑换项', icon: 'success' });
    this.setData({ redeemItems });
  },
  onToggleRedeemEnabledTap(e) {
    const id = e.currentTarget.dataset.id;
    const redeemItems = storage.getRedeemItems() || [];
    const r = redeemItems.find(x => x.id === id);
    if (!r) return;
    r.enabled = !r.enabled;
    storage.setRedeemItems(redeemItems);
    wx.showToast({ title: r.enabled ? '已启用' : '已停用', icon: 'success' });
    this.setData({ redeemItems });
  },
  onEditRedeemTap(e) {
    const id = e.currentTarget.dataset.id;
    const redeemItems = storage.getRedeemItems() || [];
    const r = redeemItems.find(x => x.id === id);
    if (!r) return;
    this.setData({
      showAddRedeemModal: true,
      editingRedeemId: id,
      newRedeem: { title: r.title, cost: r.cost, description: r.description || '' }
    });
  },
  onAddRedeemPlusTap() {
    this.setData({
      showAddRedeemModal: true,
      editingRedeemId: null,
      newRedeem: { title: '', cost: 10, description: '' }
    });
  },
  onAddRedeemModalCancel() { this.setData({ showAddRedeemModal: false, editingRedeemId: null }); },
  onAddRedeemModalConfirm() {
    if (this.data.editingRedeemId) {
      const id = this.data.editingRedeemId;
      const er = this.data.newRedeem;
      const items = storage.getRedeemItems() || [];
      const idx = items.findIndex(x => x.id === id);
      if (idx >= 0) {
        items[idx].title = er.title;
        items[idx].cost = er.cost;
        items[idx].description = er.description || '';
        storage.setRedeemItems(items);
        wx.showToast({ title: '已保存', icon: 'success' });
        this.setData({ redeemItems: items, showAddRedeemModal: false, editingRedeemId: null });
      }
    } else {
      this.onAddRedeemTap();
    }
  },
  onRedeemItemTap(e) {
    const id = e.currentTarget.dataset.id;
    const items = storage.getRedeemItems() || [];
    const r = items.find(x => x.id === id);
    if (!r) return;
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.onEditRedeemTap({ currentTarget: { dataset: { id } } });
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认删除',
            content: `确定删除兑换项：“${r.title}”吗？`,
            success: (m) => { if (m.confirm) this.onDeleteRedeemTap({ currentTarget: { dataset: { id } } }); }
          });
        }
      }
    });
  },
  onRedeemItemLongPress(e) {
    const id = e.currentTarget.dataset.id;
    const items = storage.getRedeemItems() || [];
    const r = items.find(x => x.id === id);
    if (!r) return;
    wx.showActionSheet({
      itemList: ['编辑', '删除'],
      success: (res) => {
        if (res.tapIndex === 0) {
          this.onEditRedeemTap({ currentTarget: { dataset: { id } } });
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '确认删除',
            content: `确定删除兑换项：“${r.title}”吗？`,
            success: (m) => { if (m.confirm) this.onDeleteRedeemTap({ currentTarget: { dataset: { id } } }); }
          });
        }
      }
    });
  },
  onTaskToggleTap(e) {
    const id = e.currentTarget.dataset.id;
    this.onToggleTaskEnabledTap({ currentTarget: { dataset: { id } } });
  },
  onRedeemToggleTap(e) {
    const id = e.currentTarget.dataset.id;
    this.onToggleRedeemEnabledTap({ currentTarget: { dataset: { id } } });
  },

  validateDefaultsPayload(payload) {
    if (!Array.isArray(payload.tasks)) return '任务列表格式错误';
    for (const t of payload.tasks) {
      if (!t || typeof t.id !== 'string' || typeof t.name !== 'string') return '任务项缺少 id 或 name';
      if (!Number.isFinite(Number(t.pointsPerCompletion))) return '任务 pointsPerCompletion 非数字';
      if (!Number.isFinite(Number(t.weeklyTargetCount))) return '任务 weeklyTargetCount 非数字';
      if (typeof t.enabled !== 'boolean') return '任务 enabled 非布尔值';
      if (typeof t.isExtraBonus !== 'undefined' && typeof t.isExtraBonus !== 'boolean') return '任务 isExtraBonus 非布尔值';
    }
    if (!Array.isArray(payload.redeemItems)) return '兑换项列表格式错误';
    for (const r of payload.redeemItems) {
      if (!r || typeof r.id !== 'string' || typeof r.title !== 'string') return '兑换项缺少 id 或 title';
      if (!Number.isFinite(Number(r.cost))) return '兑换项 cost 非数字';
      if (typeof r.enabled !== 'boolean') return '兑换项 enabled 非布尔值';
    }
    if (!Number.isFinite(Number(payload.weeklyFullBonusPoints))) return 'weeklyFullBonusPoints 非数字';
    return '';
  },
  onWriteDefaultsTap() {
    const tasks = storage.getTasks() || [];
    const redeemItems = storage.getRedeemItems() || [];
    const bonusPoints = (this.data.user.settings && this.data.user.settings.weeklyFullBonusPoints) || 0;
    const payload = { tasks, redeemItems, weeklyFullBonusPoints: Number(bonusPoints) || 0 };
    const err = this.validateDefaultsPayload(payload);
    if (err) { wx.showToast({ title: err, icon: 'none' }); return; }
    const content = 'module.exports = ' + JSON.stringify(payload, null, 2) + ' \n';
    try {
      const fs = wx.getFileSystemManager();
      const filePath = wx.env.USER_DATA_PATH + '/defaults.js';
      fs.writeFile({
        filePath,
        data: 'module.exports = ' + JSON.stringify(payload, null, 2) + ';\n',
        encoding: 'utf8',
        success: () => {
          wx.setClipboardData({
            data: 'module.exports = ' + JSON.stringify(payload, null, 2) + ';\n',
            success: () => wx.showToast({ title: '已生成并复制 defaults.js', icon: 'success' })
          });
          this.setData({ exportPath: filePath });
        },
        fail: () => {
          wx.setClipboardData({
            data: 'module.exports = ' + JSON.stringify(payload, null, 2) + ';\n',
            success: () => wx.showToast({ title: '已复制 defaults.js，请手动替换', icon: 'success' })
          });
        }
      });
    } catch (e) {
      wx.setClipboardData({
        data: 'module.exports = ' + JSON.stringify(payload, null, 2) + ';\n',
        success: () => wx.showToast({ title: '已复制 defaults.js', icon: 'success' })
      });
    }
  },
  onExportConfigTap() {
    const tasks = storage.getTasks() || [];
    const redeemItems = storage.getRedeemItems() || [];
    const user = storage.getUserInfo() || {};
    const payload = { tasks, redeemItems, weeklyFullBonusPoints: Number(user.settings?.weeklyFullBonusPoints || 0) };
    const json = JSON.stringify(payload, null, 2);
    if (typeof wx !== 'undefined' && wx.setClipboardData) {
      wx.setClipboardData({ data: json, success: () => wx.showToast({ title: 'JSON已复制', icon: 'success' }) });
      this.setData({ exportPath: '剪贴板(JSON)' });
    }
  },
  onCopyDefaultsModuleTap() { this.onWriteDefaultsTap(); },
  // 新增：切换“额外加分任务”标记
  onNewTaskExtraToggleTap() {
    const cur = !!this.data.newTask.isExtraBonus;
    this.setData({ newTask: { ...this.data.newTask, isExtraBonus: !cur } });
  },
  // 防止事件穿透
  noop() {}
});