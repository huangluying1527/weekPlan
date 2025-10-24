(function(){
  const $ = (sel)=>document.querySelector(sel);
  const statusEl = $('#status');
  const jsonEl = $('#json');

  function setStatus(msg, type){
    statusEl.textContent = msg;
    statusEl.className = type ? type : 'muted';
  }

  function parseModuleToJSONText(moduleText){
    // Expect format: module.exports = { ... };
    const m = moduleText.match(/module\.exports\s*=\s*([\s\S]*?);\s*$/);
    if(!m){ throw new Error('未找到 module.exports 内容'); }
    return m[1];
  }

  function validatePayload(obj){
    if(typeof obj !== 'object' || !obj){ throw new Error('JSON 顶层应为对象'); }
    if(!('tasks' in obj) || !Array.isArray(obj.tasks)) throw new Error('缺少 tasks 数组');
    if(!('redeemItems' in obj) || !Array.isArray(obj.redeemItems)) throw new Error('缺少 redeemItems 数组');
    if(!('weeklyFullBonusPoints' in obj)) throw new Error('缺少 weeklyFullBonusPoints');
    const w = Number(obj.weeklyFullBonusPoints);
    if(!Number.isFinite(w) || w < 0) throw new Error('weeklyFullBonusPoints 应为非负数');
    // spot-check task shape
    obj.tasks.forEach((t, i)=>{
      if(typeof t.name !== 'string') throw new Error(`tasks[${i}].name 应为字符串`);
      if(!Number.isFinite(Number(t.pointsPerCompletion))) throw new Error(`tasks[${i}].pointsPerCompletion 应为数字`);
      if(!Number.isFinite(Number(t.weeklyTargetCount))) throw new Error(`tasks[${i}].weeklyTargetCount 应为数字`);
      if(typeof t.enabled !== 'undefined' && typeof t.enabled !== 'boolean') throw new Error(`tasks[${i}].enabled 应为布尔`);
    });
    // spot-check redeem item
    obj.redeemItems.forEach((r, i)=>{
      if(typeof r.title !== 'string') throw new Error(`redeemItems[${i}].title 应为字符串`);
      if(!Number.isFinite(Number(r.cost))) throw new Error(`redeemItems[${i}].cost 应为数字`);
      if(typeof r.enabled !== 'undefined' && typeof r.enabled !== 'boolean') throw new Error(`redeemItems[${i}].enabled 应为布尔`);
    });
    return true;
  }

  function toModuleText(obj){
    return 'module.exports = ' + JSON.stringify(obj, null, 2) + ';\n';
  }

  async function loadFromProject(){
    try{
      setStatus('读取 /data/defaults.js ...');
      const res = await fetch('/data/defaults.js', { cache: 'no-store' });
      if(!res.ok) throw new Error('请求失败 ' + res.status);
      const txt = await res.text();
      const jsonText = parseModuleToJSONText(txt);
      const obj = JSON.parse(jsonText);
      jsonEl.value = JSON.stringify(obj, null, 2);
      setStatus('已加载当前项目 defaults.js', 'ok');
    }catch(e){
      setStatus('读取失败：' + e.message, 'warn');
    }
  }

  function validateJSON(){
    try{
      const obj = JSON.parse(jsonEl.value || '{}');
      validatePayload(obj);
      setStatus('校验通过', 'ok');
    }catch(e){
      setStatus('校验失败：' + e.message, 'warn');
    }
  }

  function exportModule(){
    try{
      const obj = JSON.parse(jsonEl.value || '{}');
      validatePayload(obj);
      const blob = new Blob([toModuleText(obj)], { type: 'text/javascript' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'defaults.js';
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(a.href);
      a.remove();
      setStatus('已下载 defaults.js', 'ok');
    }catch(e){
      setStatus('导出失败：' + e.message, 'warn');
    }
  }

  async function copyModule(){
    try{
      const obj = JSON.parse(jsonEl.value || '{}');
      validatePayload(obj);
      const text = toModuleText(obj);
      await navigator.clipboard.writeText(text);
      setStatus('模块文本已复制到剪贴板', 'ok');
    }catch(e){
      setStatus('复制失败：' + e.message, 'warn');
    }
  }

  async function saveToFile(){
    try{
      if(!window.showSaveFilePicker){
        // fallback: open existing then write
        if(!window.showOpenFilePicker) throw new Error('浏览器不支持文件系统 API');
        const [fileHandle] = await window.showOpenFilePicker({ types: [{ description: 'defaults.js', accept: { 'text/javascript': ['.js'] } }] });
        const writable = await fileHandle.createWritable();
        const obj = JSON.parse(jsonEl.value || '{}');
        validatePayload(obj);
        await writable.write(toModuleText(obj));
        await writable.close();
        setStatus('已写回所选文件', 'ok');
        return;
      }
      const fileHandle = await window.showSaveFilePicker({ suggestedName: 'defaults.js', types: [{ description: 'defaults.js', accept: { 'text/javascript': ['.js'] } }] });
      const writable = await fileHandle.createWritable();
      const obj = JSON.parse(jsonEl.value || '{}');
      validatePayload(obj);
      await writable.write(toModuleText(obj));
      await writable.close();
      setStatus('已保存 defaults.js', 'ok');
    }catch(e){
      setStatus('保存失败：' + e.message, 'warn');
    }
  }

  $('#btn-load').addEventListener('click', loadFromProject);
  $('#btn-validate').addEventListener('click', validateJSON);
  $('#btn-export').addEventListener('click', exportModule);
  $('#btn-copy').addEventListener('click', copyModule);
  $('#btn-save').addEventListener('click', saveToFile);

  setStatus('就绪，可选择读取或直接粘贴 JSON', 'muted');
})();