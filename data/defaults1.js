module.exports = {
  tasks: [
    {
      id: 't1',
      name: '运动30分钟',
      startDate: '2025-10-01',
      endDate: '',
      pointsPerCompletion: 5,
      weeklyTargetCount: 4,
      enabled: true,
      createdAt: '2025-10-01'
    },
    {
      id: 't2',
      name: '阅读20页',
      startDate: '2025-10-01',
      endDate: '',
      pointsPerCompletion: 3,
      weeklyTargetCount: 5,
      enabled: true,
      createdAt: '2025-10-01'
    },
    {
      id: 't3',
      name: '早睡23:00',
      startDate: '2025-10-01',
      endDate: '',
      pointsPerCompletion: 2,
      weeklyTargetCount: 5,
      enabled: false,
      createdAt: '2025-10-01'
    }
  ],
  redeemItems: [
    { id: 'r1', title: '咖啡一杯', cost: 20, enabled: true, description: '放松一下' },
    { id: 'r2', title: '电影票', cost: 50, enabled: true, description: '周末观影' },
    { id: 'r3', title: '小纪念品', cost: 10, enabled: true, description: '奖励自己' }
  ],
  weeklyFullBonusPoints: 30
};