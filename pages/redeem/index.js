const storage = require('../../utils/storage.js');

Page({
  data: {
    redeemItems: [],
    user: {},
    history: []
  },
  onShow() {
    const user = storage.getUserInfo();
    const redeemItems = storage.getRedeemItems ? storage.getRedeemItems() : [];
    const points = storage.getPoints ? storage.getPoints() : [];
    const bonusPoints = (user.settings && user.settings.weeklyFullBonusPoints) || 20;

    // History: filter type 'redeem' and map title via redeemItems id
    const redeemMap = {};
    redeemItems.forEach(r => redeemMap[r.id] = r);
    const history = points.filter(p => p.type === 'redeem').map(p => ({
      date: p.date,
      title: redeemMap[p.relatedRedeemId] ? redeemMap[p.relatedRedeemId].title : '兑换',
      points: p.points
    })).sort((a,b) => a.date < b.date ? 1 : -1);

    const totalRedeemCount = history.length;
    const totalRedeemSpent = history.reduce((sum, h) => sum + Math.abs(h.points || 0), 0);

    this.setData({ user, redeemItems, history, totalRedeemCount, totalRedeemSpent, bonusPoints });
  },
  onRedeemTap(e) {
    const id = e.currentTarget.dataset.id;
    const res = storage.redeem(id);
    if (res.success) {
      wx.showToast({ title: '兑换成功', icon: 'success' });
      this.onShow();
    } else {
      wx.showToast({ title: res.message || '兑换失败', icon: 'none' });
    }
  }
});