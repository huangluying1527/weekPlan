function pad(n) { return n < 10 ? '0' + n : '' + n; }

function currentDate() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

function currentTime() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function startOfWeek(dateStr, startWeekOn = 1) { // 1=Monday
  const d = dateStr ? new Date(dateStr) : new Date();
  const day = d.getDay();
  const diff = (day === 0 ? 7 : day) - startWeekOn;
  const start = new Date(d);
  start.setDate(d.getDate() - diff);
  return `${start.getFullYear()}-${pad(start.getMonth()+1)}-${pad(start.getDate())}`;
}

function endOfWeek(dateStr, startWeekOn = 1) {
  const s = new Date(startOfWeek(dateStr, startWeekOn));
  const e = new Date(s);
  e.setDate(s.getDate() + 6);
  return `${e.getFullYear()}-${pad(e.getMonth()+1)}-${pad(e.getDate())}`;
}

function startOfMonth(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-01`;
}

function endOfMonth(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const y = d.getFullYear();
  const m = d.getMonth();
  const last = new Date(y, m + 1, 0);
  return `${last.getFullYear()}-${pad(last.getMonth()+1)}-${pad(last.getDate())}`;
}

function startOfYear(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return `${d.getFullYear()}-01-01`;
}

function endOfYear(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  return `${d.getFullYear()}-12-31`;
}

module.exports = {
  pad,
  currentDate,
  currentTime,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear
};