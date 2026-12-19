(function(root) {
  'use strict';
  const levels = ['Straightforward','Low','Moderate','High'];
  function mdm(values, patient) {
    if (!Array.isArray(values) || values.length !== 3 || values.some(v => !Number.isInteger(v) || v < 0 || v > 3) || !['new','established'].includes(patient)) return null;
    const rank = [...values].sort((a,b) => b-a)[1];
    return {rank, level:levels[rank], code:String((patient === 'new' ? 99202 : 99212) + rank), qualifying:values.map(v => v >= rank)};
  }
  function globalPeriod(date, days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || ![0,10,90].includes(days)) return null;
    const d = new Date(date+'T12:00:00Z');
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0,10) !== date) return null;
    const shift = n => new Date(d.getTime()+n*86400000).toISOString().slice(0,10);
    return {start:shift(days===90?-1:0), surgery:date, end:shift(days), next:shift(days+1), total:days+(days===90?2:1)};
  }
  function searchCodes(rows, query, side='all') {
    const terms=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return rows.filter(([code,desc]) => {
      const text=desc.toLowerCase(); const normalized=code.toLowerCase().replaceAll('.','');
      return (side==='all' || text.includes(side)) && terms.every(t => text.includes(t) || normalized.includes(t.replaceAll('.','')));
    }).sort((a,b) => {
      const q=query.toUpperCase().replaceAll('.','').trim();
      return Number(b[0].replaceAll('.','')===q)-Number(a[0].replaceAll('.','')===q);
    });
  }
  function safeProgress(raw, topics, cases) {
    let value; try { value=JSON.parse(raw); } catch { value={}; }
    if (!value || typeof value!=='object') value={};
    const ids=new Set(topics.map(t=>t.id));
    const clean=a=>Array.isArray(a)?[...new Set(a.filter(id=>ids.has(id)))]:[];
    const answers={};
    if(value.answers && typeof value.answers==='object') for(const c of cases) {
      const n=value.answers[c.id]; if(Number.isInteger(n) && n>=0 && n<c.choices.length) answers[c.id]=n;
    }
    return {read:clean(value.read),saved:clean(value.saved),answers};
  }
  const api={mdm,globalPeriod,searchCodes,safeProgress,levels};
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
  else root.CodeWireLearning=api;
})(typeof window!=='undefined'?window:globalThis);
