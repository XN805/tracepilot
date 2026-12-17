(() => {
'use strict';
const { sessions, issues, shops, intents, end } = window.DEMO;
const $ = q => document.querySelector(q);
const byId = list => new Map(list.map(x => [x.id, x]));
const shopMap = byId(shops), issueMap = byId(issues), chatMap = byId(sessions);
const paths = {
  home: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  shop: 'M4 11v10h16V11 M2 9l2-6h16l2 6a3 3 0 0 1-5 2 4 4 0 0 1-5 0 4 4 0 0 1-5 0 3 3 0 0 1-5-2Z M9 21v-6h6v6',
  intent:'M21 12a9 9 0 1 1-9-9v9z M16 2v6h6a8 8 0 0 0-6-6Z',
  issue:'M21 12h-5l-3 8-4-16-3 8H2',
  chat:'M20 14a4 4 0 0 1-4 4H9l-6 4V7a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z M8 8h7 M8 12h4',
  review:'M8 5H5a2 2 0 0 0-2 2v13h17V7a2 2 0 0 0-2-2h-3 M8 3h7v4H8z M8 13l3 3 5-5',
  right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',arrow:'M4 12h16m-7-7 7 7-7 7',
  guide:'M9 7v10l8-5z M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.2',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  date:'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1M7 3v4m10-4v4M3 10h18',
  done:'M21 12a9 9 0 1 1-9-9h3m-7 8 4 4L21 5',
  alert:'M10 4a2.4 2.4 0 0 1 4 0l8 14a2 2 0 0 1-2 3H4a2 2 0 0 1-2-3z M12 9v4m0 4v.2',
  spark:'M10 3c1 6 3 8 9 9-6 1-8 3-9 9-1-6-3-8-9-9 6-1 8-3 9-9Z M19 2v6m-3-3h6',
  close:'M6 6l12 12M18 6 6 18',search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',
  copy:'M9 9h12v12H9z M5 14H3V3h11v2', layers:'m12 2 10 5-10 5L2 7z M2 12l10 5 10-5M2 17l10 5 10-5',
  upload:'M3 16v5h18v-5M12 3v13m-5-5 5 5 5-5', menu:'M3 6h18M3 12h18M3 18h18',
  up:'M5 17 17 5H7m10 0v10',fall:'M5 5l12 12H7m10 0V7',
  signal:'M4 20v-5m5 5v-9m6 9V7m5 13V3',pin:'m3 11 18-8-8 18-2-8Z'
};
const icon = (k,n=18) => `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nav = { home:'运营总览',shop:'商家分析',intent:'需求洞察',issue:'问题诊断',chat:'会话证据库',review:'人工复核' };
const colors = ['#346af6','#18b5a5','#9272ed','#f6ae43','#f27778','#65b9ee'];
const fmt = n => n.toLocaleString('en-US');
const pct = (n,d) => d ? (100*n/d).toFixed(1)+'%' : '—';
const shift = n => new Date(Date.parse(end)-n*86400000).toISOString().slice(0,10);
const md = d => d.slice(5).replace('-','/');
const shopCount = rows => new Set(rows.map(r=>r.shopId)).size;
const failed = rows => rows.filter(r=>r.status==='未完成').length;
const problems = rows => rows.filter(r=>r.issueId).length;
const complete = rows => rows.length - failed(rows);
const indicators = rows => [rows.length,shopCount(rows),rows.length ? complete(rows)/rows.length*100 : 0,problems(rows)];
const makeRange = (n=0) => Array.from({length:days},(_,i)=>shift(days-1-i+n));
const key = 'tracepilot:v1:reviews';
let reviews = {}, memoryOnly=false;
try {
  const loaded = JSON.parse(localStorage.getItem(key) || '{}');
  for (const [id,item] of Object.entries(loaded)) {
    if (chatMap.get(id)?.issueId && ['确认问题','标记误判','待跟进'].includes(item?.result) && typeof item.note==='string')
      reviews[id] = {result:item.result,note:item.note.slice(0,300)};
  }
} catch { memoryOnly=true; }
let days=7, route='home', query={}, page=1, trend=0, list=[], feedback='', toastTimer;
let dates, now, prior, daily, weekly, grouped, shopStats, focusBefore, stack=[];
const batch=10;
const panel=$('#panel');
const textButton = (title,action,value='',cls='link',more='') => `<button type="button" class="${cls}" data-action="${action}" data-value="${esc(value)}" ${more}>${title}</button>`;
const tag = (label,kind='')=>`<span class="tag ${kind}">${esc(label)}</span>`;
const outcome = s=>tag(s,({'已完成':'good','已恢复':'blue','未完成':'hot','确认问题':'good','标记误判':'muted','待跟进':'warn'})[s]||'');
const sev = s=>tag(s+'优先级',s==='高'?'hot':s==='中'?'warn':'blue');
const storeLabel = id=>`<span class="store"><i style="--ink:${colors[+id.slice(1)%6]}">${shopMap.get(id).name[0]}</i>${shopMap.get(id).name}</span>`;
function compute(){
  dates=makeRange();
  now=sessions.filter(r=>r.date>=dates[0]);
  prior=sessions.filter(r=>r.date>=shift(days*2-1)&&r.date<dates[0]);
  daily=dates.map(d=>indicators(now.filter(r=>r.date===d)));
  weekly=makeRange(days).map(d=>indicators(prior.filter(r=>r.date===d)));
  grouped=issues.map(issue=>{
    const rows=now.filter(r=>r.issueId===issue.id);
    return {...issue,rows,before:prior.filter(r=>r.issueId===issue.id).length,counts:dates.map(d=>rows.filter(r=>r.date===d).length)};
  }).sort((a,b)=>b.rows.length-a.rows.length);
  shopStats=shops.map(shop=>{
    const rows=now.filter(r=>r.shopId===shop.id), before=prior.filter(r=>r.shopId===shop.id).length;
    const flag=!rows.length ? (before?'本期沉默':'无会话') : !before?'本期活跃新增':rows.length===before?'持平':rows.length>before?'使用上升':'使用下降';
    return {...shop,rows,before,flag};
  }).sort((a,b)=>b.rows.length-a.rows.length);
}
function flash(message){
  clearTimeout(toastTimer);
  $('#toast').textContent=message;
  $('#toast').classList.add('show');
  toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);
}
function frame(){
  $('#sidebar').innerHTML=`<a class="brand" href="#home"><img src="icon.svg" alt="" width="34" height="34">TracePilot</a>
    <div class="scope">${icon('layers',20)}<div><strong>零售运营助手</strong><small>智能体运营中心</small></div></div>
    <nav>${Object.entries(nav).map(([id,name])=>
    `${id==='home'?'<small>数据分析</small>':id==='issue'?'<small>体验管理</small>':''}<a href="#${id}" ${route===id?'aria-current="page"':''}>${icon(id,19)}${name}${id==='review'?`<b>${now.filter(s=>s.issueId&&!reviews[s.id]).length}</b>`:''}</a>`).join('')}</nav>
    <div class="side-end">${textButton(icon('help')+' 使用说明','help','','side-help')}
    <div class="profile"><strong>访</strong><div>访客体验<small>个人演示空间</small></div></div></div>`;
  $('#top').innerHTML=`${textButton(icon('menu',22),'toggle','','icon mobile','aria-label="打开导航"')}<div class="crumb">运营中心 ${icon('right',14)} <b>${nav[route]}</b></div><a class="brand mobile" href="#home"><img src="icon.svg" width="28" height="28" alt="">TracePilot</a>
    <div class="top-actions">${textButton('<i class="dot"></i>模拟数据','help','','badge') }
    ${textButton(icon('guide',17)+'<span>体验诊断</span>','guide','','primary','aria-label="体验诊断"')}</div>`;
}
function heading(){
  return `<div class="heading"><div><h1>${nav[route]}</h1><div class="range">${icon('date',15)}${dates[0].replaceAll('-','.')} – ${end.replaceAll('-','.')}<span>共 ${days} 天</span></div></div>
  <div class="tools"><div class="segment">${[7,14,30].map(n=>textButton(`近 ${n} 天`,'days',n,days===n?'active':'',`aria-pressed="${days===n}"`)).join('')}</div>
  ${textButton(icon('upload',16)+'<span>导出数据</span>','export','','outline','aria-label="导出数据"')}</div></div>`;
}
function delta(a,b,pp=false,bad=false){
  if(!b&&!pp)return `<span class="muted">${a?'新增':'持平'}</span>`;
  const v=pp?a-b:(a-b)/b*100;
  if(Math.abs(v)<0.05)return '<span class="muted">持平</span>';
  return `<span class="diff ${(v>0)!==bad?'positive':'negative'}">${icon(v>0?'up':'fall',14)}${Math.abs(v).toFixed(1)}${pp?'pp':'%'}</span>`;
}
function line(points){
  return points.map(([x,y],i)=>{
    if(!i)return `M${x} ${y}`;
    const [x0,y0]=points[i-1], t=(x-x0)*.4;
    return `C${x0+t} ${y0} ${x-t} ${y} ${x} ${y}`;
  }).join(' ');
}
function mini(series,color,uid){
  const low=Math.min(...series),dist=Math.max(...series)-low || 1;
  const path=line(series.map((v,i)=>[i*92/(series.length-1),32-27*(v-low)/dist]));
  return `<svg class="mini" aria-hidden="true" viewBox="0 0 92 42" preserveAspectRatio="none"><defs><linearGradient id="g${uid}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${color}" stop-opacity=".23"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${path}L92 42H0Z" fill="url(#g${uid})"/><path d="${path}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
const metrics=['会话总量','活跃商家','任务完成率','问题会话'];
function kpis(){
  const v=indicators(now), b=indicators(prior);
  return `<div class="kpis">${metrics.map((m,i)=>{
    const tone=[colors[0],colors[2],colors[1],'#ef8253'][i];
    return `<button class="kpi card" data-action="metric" data-value="${i}" style="--ink:${tone}" title="查看${m}趋势" aria-pressed="${trend===i}">
      <span class="metric"><i>${icon(['chat','shop','done','alert'][i],17)}</i>${m}</span>
      <strong>${i===2?v[i].toFixed(1)+'<em>%</em>':fmt(v[i])}</strong>
      <span class="baseline">较上期 ${delta(v[i],b[i],i===2,i===3)}</span>
      ${mini(daily.map(r=>r[i]),tone,'k'+i)}</button>`;
  }).join('')}</div>`;
}
function chart(){
  const values=daily.map(v=>v[trend]), prev=weekly.map(v=>v[trend]);
  const ceiling=trend===2?100:Math.ceil(Math.max(...values,...prev)/4/(trend===0?5:1))*4*(trend===0?5:1);
  const points=arr=>arr.map((n,i)=>[i*600/(days-1),176-176*n/ceiling]);
  const path=line(points(values));
  const indexes=Array.from({length:days===7?7:6},(_,i)=>Math.round(i*(days-1)/(days===7?6:5)));
  return `<section class="card trend"><div class="card-title"><h2>${metrics[trend]}趋势</h2><div class="legend"><span>本期</span><span>上期</span></div></div>
    <div class="plot">${[0,1,2,3,4].map(i=>`<div class="gridline" style="top:${i*25}%"><span>${ceiling-i*ceiling/4}${trend===2?'%':''}</span></div>`).join('')}
    <svg viewBox="0 0 600 176" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="shade" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#4271ff" stop-opacity=".22"/><stop offset="1" stop-color="#4271ff" stop-opacity=".015"/></linearGradient></defs>
      <path d="${path}V176H0Z" fill="url(#shade)"/>
      <path d="${line(points(prev))}" fill="none" stroke="#aab9d4" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>
      <path d="${path}" fill="none" stroke="#346af6" stroke-width="2.65" vector-effect="non-scaling-stroke"/>
    </svg>
    ${values.map((n,i)=>{
      const unit=x=>trend===2?x.toFixed(1)+'%':x;
      const tip=`${md(dates[i])} 本期 ${unit(n)} · ${md(shift(2*days-1-i))} 上期 ${unit(prev[i])}`;
      return `<button class="point" style="left:${i*100/(days-1)}%;--y:${100-n*100/ceiling}%;width:${Math.min(10,99/(days-1))}%" data-action="date" data-value="${dates[i]}" aria-label="${tip}，查看当日会话"><i></i><span style="--align:${i/(days-1)*-100}%">${tip}</span></button>`;
    }).join('')}
    ${indexes.map(i=>`<small style="left:${i*100/(days-1)}%">${md(dates[i])}</small>`).join('')}</div></section>`;
}
function distribution(){
  let start=0;
  const counts=intents.map(intent=>now.filter(r=>r.intent===intent).length);
  const arcs=counts.map((count,i)=>{
    const p=count*100/now.length;
    const arc=`<circle cx="60" cy="60" r="49" fill="none" stroke="${colors[i]}" stroke-width="17" pathLength="100" stroke-dasharray="${Math.max(0,p-.6)} 100" stroke-dashoffset="${-start}" data-action="intent" data-value="${intents[i]}"><title>${intents[i]} · ${count} 次</title></circle>`;
    start+=p;
    return arc;
  });
  return `<section class="card pie"><div class="card-title"><h2>需求分布</h2>${textButton('查看洞察'+icon('right',14),'go','intent')}</div><div class="split">
    <div class="ring"><svg viewBox="0 0 120 120">${arcs.join('')}</svg><div><b>${fmt(now.length)}</b>总会话</div></div>
    <div class="pie-list">${intents.map((name,i)=>textButton(`<i style="background:${colors[i]}"></i>${name}<strong>${pct(counts[i],now.length)}</strong>`,'intent',name,'pie-row')).join('')}</div></div></section>`;
}


const table = (headers,rows,cls='')=>`<div class="scroll-table"><table class="${cls}"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const choice = (name,label,items)=>`<select aria-label="${label}" data-filter="${name}"><option value="">${label}</option>${items.map(it=>{
  const [value,text]=typeof it==='string'?[it,it]:it;
  return `<option value="${esc(value)}" ${query[name]===value?'selected':''}>${esc(text)}</option>`;
}).join('')}</select>`;
const search = hint=>`<label class="search">${icon('search',16)}<input type="search" id="search" aria-label="${hint}" maxlength="60" value="${esc(query.q)}" placeholder="${hint}"></label>`;
const empty=()=>`<div class="empty">${icon('search',28)}<b>没有符合条件的记录</b>${textButton('清除筛选','reset')}</div>`;
function pager(){
  const pages=Math.ceil(list.length/batch);
  return `<div class="pager">共 ${fmt(list.length)} 条<span></span>${textButton(icon('left',16),'page',page-1,'square',`aria-label="上一页" ${page<=1?'disabled':''}`)}${page} / ${pages}${textButton(icon('right',16),'page',page+1,'square',`aria-label="下一页" ${page>=pages?'disabled':''}`)}</div>`;
}
const shown=()=>list.slice((page-1)*batch,page*batch);
const titleRow=(title,link='')=>`<div class="card-title"><h2>${title}</h2>${link}</div>`;
const largeStat=(label,text)=>`<div><small>${label}</small><b>${text}</b></div>`;
const matchingIssues=()=>grouped.filter(s=>!query.severity||s.severity===query.severity);
const headline=()=> {
  const item=matchingIssues()[0], n=item.rows.length-item.before;
  return `<div class="insight"><span>${icon('spark',19)}诊断摘要</span><p>「${item.title}」本期出现 <b>${item.rows.length}</b> 次，${n===0?'与上期持平':`较上期${n>0?'增加':'减少'} <b>${Math.abs(n)}</b> 次`}，影响 ${shopCount(item.rows)} 家商家。</p>${textButton('追溯原因'+icon('arrow',15),'issue',item.id)}</div>`;
};
function issueTable(all=false){
  const rows=matchingIssues();
  return table(['问题类型','优先级','问题会话','较上期','影响商家','趋势','操作'],rows.slice(0,all?rows.length:4).map((r,i)=>[
    textButton(`<span class="rank">${String(i+1).padStart(2,'0')}</span>${r.title}`,'issue',r.id,'row-name'),
    sev(r.severity),`<strong>${r.rows.length}</strong>`,delta(r.rows.length,r.before,false,true),shopCount(r.rows)+' 家',
    mini(r.counts,i===0?'#f3865d':'#608af6','t'+i),textButton('查看诊断'+icon('right',14),'issue',r.id)
  ]),'issues');
}
function home(){
  return kpis()+`<div class="charts">${chart()}${distribution()}</div><section class="card">
    ${titleRow('重点问题',textButton('全部问题'+icon('right',14),'go','issue'))}${headline()}${issueTable()}</section>`;
}
function issueView(){
  const scoped=matchingIssues().flatMap(s=>s.rows);
  return `<section class="card stats">
    ${largeStat('问题会话',scoped.length)}${largeStat('涉及商家',shopCount(scoped))}
    ${largeStat('未完成',failed(scoped))}${largeStat('纠正后恢复',scoped.length-failed(scoped))}</section>
    <section class="card">${titleRow('问题列表',choice('severity','全部优先级',['高','中','低']))}
    ${headline()}${issueTable(true)}</section>`;
}
function intentsView(){
  const sorted=intents.map((name,i)=>({name,i,rows:now.filter(r=>r.intent===name)})).sort((a,b)=>b.rows.length-a.rows.length);
  return `<section class="card">${titleRow('需求规模与完成表现')}<p class="intro">每次会话按主要意图归类。点击需求可查看商家的原始提问与任务结果。</p>
    ${table(['需求类型','会话量及占比','活跃商家','任务完成率','未完成','操作'],sorted.map(({name,i,rows})=>[
      textButton(`<i class="swatch" style="background:${colors[i]}"></i>${name}`,'intent',name,'row-name'),
      `<div class="bar"><b style="background:${colors[i]};width:${100*rows.length/sorted[0].rows.length}%"></b></div>${rows.length} <small>· ${pct(rows.length,now.length)}</small>`,
      shopCount(rows)+' 家',pct(complete(rows),rows.length),failed(rows),textButton('查看会话'+icon('right',14),'intent',name)
    ]))}</section>
    <section class="card">${titleRow('典型需求')}<div class="samples">${sorted.map(({name,i,rows})=>{
      const chat=rows.find(r=>r.status==='未完成')||rows[0];
      return textButton(`<b><i class="swatch" style="background:${colors[i]}"></i>${name}${icon('right',15)}</b><p>${esc(chat.messages[0].text)}</p><small>${shopMap.get(chat.shopId).name} · ${md(chat.date)}</small>`,'chat',chat.id,'case');
    }).join('')}</div></section>`;
}
function shopView(){
  list=shopStats.filter(s=>(!query.flag||query.flag===s.flag)&&(!query.industry||query.industry===s.industry)&&s.name.includes(query.q||''));
  const flags=[...new Set(shopStats.map(s=>s.flag))];
  return `<section class="card stats">${largeStat('活跃商家',shopCount(now))}${['本期活跃新增','使用下降','本期沉默'].map(f=>largeStat(f,shopStats.filter(s=>s.flag===f).length)).join('')}</section>
    <section class="card">${titleRow('商家列表')}<div class="filters">${search('搜索商家名称') + choice('industry','全部行业',[...new Set(shops.map(s=>s.industry))])+choice('flag','全部变化',flags)+textButton('重置','reset')}</div>
    ${!list.length?empty():table(['商家','行业','本期会话','上期会话','使用变化','任务完成率','操作'],shown().map(s=>[
      textButton(storeLabel(s.id),'shop',s.id,'row-name'),s.industry,s.rows.length,s.before,tag(s.flag,s.flag.includes('降')||s.flag.includes('沉默')?'warn':'blue'),pct(complete(s.rows),s.rows.length),textButton('查看详情'+icon('right',14),'shop',s.id)
    ]))+pager()}</section>`;
}
function chatView(review){
  const tabs=review?['待复核','已复核']:['全部会话','问题会话'];
  const tab=query.tab||tabs[0];
  const pool=review?now.filter(s=>s.issueId):now;
  const match=(r,t)=>review?Boolean(reviews[r.id])===(t==='已复核'):t==='全部会话'||r.issueId;
  const byText = (s,q)=>[s.id,shopMap.get(s.shopId).name,s.summary,...s.messages.map(m=>m.text),review?reviews[s.id]?.note:''].some(v=>v&&v.toLowerCase().includes(q.toLowerCase()));
  list=pool.filter(s=>match(s,tab)&&['date','intent','status','issueId','shopId'].every(f=>!query[f]||s[f]===query[f])&&(!query.result||reviews[s.id]?.result===query.result)&&(!query.q||byText(s,query.q)));
  return `<section class="card">
    <div class="tabs">${tabs.map(t=>textButton(t+` <b>${fmt(pool.filter(s=>match(s,t)).length)}</b>`,'tab',t,t===tab?'active':'')).join('')}</div>
    ${review?`<p class="intro">复核仅针对问题会话，结果保存在${memoryOnly?'当前页面，刷新后将丢失':'此浏览器'}，不会修改模拟分析数据。</p>`:''}
    <div class="filters">${search('搜索商家、会话编号或正文')+choice('intent','全部需求',intents)+choice('status','任务状态',['已完成','未完成','已恢复'].filter(x=>!review||x!=='已完成'))+choice('issueId','全部问题',issues.map(s=>[s.id,s.title]))+choice('shopId','全部商家',shops.map(s=>[s.id,s.name]))+choice('date','全部日期',dates.map(d=>[d,md(d)]))+(review&&tab==='已复核'?choice('result','复核结论',['确认问题','标记误判','待跟进']):'')+textButton('重置','reset')}</div>
    ${!list.length?empty():table(['会话 / 时间','商家','需求','任务状态',review?'复核结论':'问题类型','操作'],shown().map(s=>[
      textButton(s.id,'chat',s.id,'row-name')+`<small class="block">${md(s.date)} ${s.time}</small>`,storeLabel(s.shopId),s.intent,outcome(s.status),
      review?outcome(reviews[s.id]?.result||'待复核'):issueMap.get(s.issueId)?.title||'—',textButton((review?'查看复核':'查看证据')+icon('right',14),'chat',s.id)
    ]))+pager()}</section>`;
}
function render(keep=false){
  const focus=keep&&document.activeElement===searchBox();
  const caret=focus&&searchBox().selectionStart;
  frame();
  document.title=nav[route]+' · TracePilot';
  $('#workspace').innerHTML=heading()+({home,shop:shopView,intent:intentsView,issue:issueView,chat:()=>chatView(false),review:()=>chatView(true)})[route]()+`<footer>TracePilot <span>·</span> 全部商家、会话与分析均为模拟示例 ${textButton('指标说明','help')}</footer>`;
  if(focus){searchBox().focus({preventScroll:true});searchBox().setSelectionRange(caret,caret);}
}
function searchBox(){return $('#search');}
function navigate(next,filters={},push=true){
  if(panel.open)panel.close();
  document.body.classList.remove('menu');
  route=Object.hasOwn(nav,next)?next:'home';
  query=filters; page=1;
  if(push&&location.hash!=='#'+route)history.pushState(null,'','#'+route);
  render();
  window.scrollTo(0,0);
}
function details(title,body,extra=''){
  if(!panel.open)focusBefore=document.activeElement;
  panel.innerHTML=`<div class="panel-top">${stack.length>1?textButton(icon('left'),'back','','icon','aria-label="返回上一级"'):''}<h2 id="panel-title">${esc(title)}</h2>${textButton(icon('close',20),'close','','icon','aria-label="关闭"')}</div>
    <div class="panel-body">${body}</div>${extra?`<div class="panel-bottom">${extra}</div>`:''}`;
  if(!panel.open)panel.showModal();
  panel.querySelector('.panel-body').scrollTop=0;
  panel.querySelector('[data-action=close]').focus({preventScroll:true});
}
function examples(rows){
  return rows.map(s=>textButton(`<div>${outcome(s.status)}<b>${s.id}</b> <small>${shopMap.get(s.shopId).name} · ${md(s.date)}</small></div><p>${esc(s.summary)}</p>`,'chat',s.id,'example')).join('');
}
function diagnose(id,guide){
  const issue=grouped.find(r=>r.id===id),rows=issue.rows, sample=rows.find(s=>s.status==='未完成')||rows[0];
  const firms=shopStats.map(s=>({...s,count:rows.filter(r=>r.shopId===s.id).length})).filter(s=>s.count).sort((a,b)=>b.count-a.count);
  details(guide?'体验诊断 · 从问题到证据':'问题诊断',`
    <div class="flex">${sev(issue.severity)}<h3>${issue.title}</h3></div>
    <div class="stats">${largeStat('本期会话',rows.length)+largeStat('上期会话',issue.before)+largeStat('影响商家',firms.length)+largeStat('未完成',failed(rows))}</div>
    <div class="callout"><h4>${icon('spark')}${guide?'试着找出助手的错误':'问题表现'}</h4><p>${guide?'商家追加了筛选条件，人数为什么反而增加？查看下方示例，在对话中核对助手是否保留了第一轮的筛选范围。':issue.reason}</p>
    ${sample?textButton('查看会话证据 '+icon('arrow',16),'sample',sample.id,'primary'):''}</div>
    <h4>影响商家 <small>按问题会话数排序</small></h4>
    <div class="firms">${firms.slice(0,5).map(s=>textButton(storeLabel(s.id)+`<b>${s.count} 次</b>${icon('right',14)}`,'shop',s.id,'firm')).join('')}</div>
    <h4>优化建议</h4><p>${issue.action}</p>
    <h4>近期证据</h4>${examples(rows.slice(0,3))}`,textButton(`查看全部 ${rows.length} 条问题会话 ${icon('arrow',16)}`,'related',id,'outline'));
}
function merchant(id){
  const s=shopStats.find(item=>item.id===id);
  const r=s.rows, first=r[0];
  details('商家详情',`<div class="flex">${storeLabel(id)}${tag(s.industry)}${tag(s.flag,'blue')}</div>
    <div class="stats">${largeStat('本期会话',r.length)+largeStat('上期会话',s.before)+largeStat('问题会话',problems(r))+largeStat('完成率',pct(complete(r),r.length))}</div>
    <div class="callout"><h4>使用变化</h4><p>${s.name}本期${r.length?'有 '+r.length+' 次会话，最近一次为 '+first.date+' 的「'+first.intent+'」。':'没有会话。'}${s.before>r.length?'现有记录只能说明使用减少，无法确认原因，建议回访商家。':'活跃变化按相邻等长时段比较。'}</p></div>
    <h4>问题分布</h4>${grouped.filter(g=>g.rows.some(x=>x.shopId===id)).map(g=>textButton(g.title+`<b>${g.rows.filter(x=>x.shopId===id).length} 次</b>${icon('right',14)}`,'pair',id+'|'+g.id,'firm')).join('')||'<p>本期未发现问题会话。</p>'}
    ${first?'<h4>近期会话</h4>'+examples(r.slice(0,4)):''}`,first?textButton('查看全部会话'+icon('arrow',16),'byshop',id,'primary'):'');
}


function conversation(id){
  const s=chatMap.get(id),issue=issueMap.get(s.issueId), saved=reviews[id];
  feedback=`【${issue?.title||s.intent}】\n商家：${shopMap.get(s.shopId).name}（模拟）\n会话：${s.id} · ${s.date} ${s.time}\n结论：${s.summary}\n证据：${s.evidence}\n建议：${issue?.action||'无需修复'}\n复核：${saved?.result||'待复核'} ${saved?.note||''}`;
  details('会话证据 · '+id,`<div class="flex">${storeLabel(s.shopId)}${tag(s.intent)}${outcome(s.status)}</div>
    <small class="block">${s.date} · ${s.time}　${s.messages.length} 条模拟消息</small>
    <div class="callout"><h4>${icon('spark')}${issue?.title||'任务已完成'}</h4><p>${esc(s.summary)}</p></div>
    <h4>完整会话 <small>关键证据已高亮</small></h4><div class="thread">
    ${s.messages.map(m=>`<div class="bubble ${m.role}"><small>${m.role==='user'?'商家':'运营助手'}</small><p>${esc(m.text).replace(esc(s.evidence),x=>'<mark>'+x+'</mark>')}</p></div>`).join('')}</div>
    ${issue?`<div id="reviewzone"><h4>人工复核　${outcome(saved?.result||'待复核')}</h4>
    <p>优化建议 · ${issue.action}</p>
    <textarea maxlength="300" id="note" aria-label="复核备注" placeholder="添加复核备注（选填，请勿填写真实信息）">${esc(saved?.note)}</textarea>
    <div class="actions">${textButton('标记误判','reject',id,'outline')+textButton('待跟进','later',id,'outline')+textButton('确认问题','confirm',id,'primary')}</div>
    <small>${memoryOnly?'当前浏览器不支持保存，刷新后记录将丢失。':'仅保存至此浏览器，复核后可复制反馈。'}</small></div>`:''}`,
    issue?textButton(icon('copy',16)+'复制反馈','copy',id,'outline')+textButton(saved?'修改复核':'去复核'+icon('arrow',16),'scroll',id,'primary'):textButton('关闭','close','','outline'));
}
function help(){
  details('使用与指标说明',`<div class="callout"><h4>${icon('layers')}独立演示环境</h4>
  <p>TracePilot 展示零售运营助手的体验诊断流程。商家、会话和分析结论均为虚构，数据固定截至 2026 年 12 月 16 日，不连接客户系统或在线模型。</p></div>
  <h4>从哪里开始？</h4><p>点击「体验诊断」，查看一次人群筛选失误。核对高亮消息，复核后复制反馈。也可以点击指标切换趋势，或选择日期、需求查看会话。</p>
  <h4>统计口径</h4><p>本期为截至演示日期的连续自然日，上期取紧邻之前的等长时段。环比按上期作分母，pp 表示百分点。</p>
  <p>活跃商家按有会话的商家去重。本期活跃新增指上期无会话，本期沉默指上期有会话而本期无会话，均不代表商家注册或流失。</p>
  <p>每次会话归为一种需求。任务完成率 =（已完成 + 已恢复）÷ 全部会话。问题会话 = 未完成 + 已恢复。已恢复指中途出现问题，后续得到纠正并完成任务。</p>
  <h4>复核与导出</h4><p>所有结论均为预设示例。复核只记录个人判断，确认问题、标记误判与待跟进都计入已复核。备注只保存在当前浏览器，请勿录入真实资料。导出内容为当前视图全部匹配行，复核页包括已保存的备注。</p>`,
  textButton('体验诊断 '+icon('arrow',16),'guide','','primary'));
}
function show(kind,id='',back=false){
  if(!panel.open||kind==='guide')stack=[];
  if(!back)stack.push([kind,id]);
  if(kind==='guide'||kind==='issue')diagnose(kind==='guide'?'filter':id,kind==='guide');
  else if(kind==='chat')conversation(id);
  else if(kind==='shop')merchant(id);
  else help();
}
function saveReview(id,result){
  reviews[id]={result,note:$('#note').value.trim().slice(0,300)};
  try{ localStorage.setItem(key,JSON.stringify(reviews)); memoryOnly=false; }
  catch{memoryOnly=true;}
  if(route==='review'&&shown().length===1&&page>1&&
    (query.tab!=='已复核'||(query.result&&query.result!==result)))page--;
  render();
  conversation(id);
  $('#reviewzone').scrollIntoView({block:'nearest'});
  const state=$('#reviewzone small');
  state.setAttribute('role','status');
  state.textContent=memoryOnly?'仅本次有效，浏览器未保存':`已保存至此浏览器 · ${result}`;
  state.classList.add(memoryOnly?'negative':'positive');
}
function download(){
  let rows;
  if(route==='home')rows=[['日期',...metrics],...daily.map((r,i)=>[dates[i],r[0],r[1],r[2].toFixed(1)+'%',r[3]])];
  else if(route==='shop')rows=[['商家','行业','本期会话','上期会话','变化','任务完成率'],...list.map(s=>[s.name,s.industry,s.rows.length,s.before,s.flag,pct(complete(s.rows),s.rows.length)])];
  else if(route==='issue')rows=[['问题','优先级','会话量','上期','影响商家','未完成','建议'],...grouped.filter(s=>!query.severity||s.severity===query.severity).map(s=>[s.title,s.severity,s.rows.length,s.before,shopCount(s.rows),failed(s.rows),s.action])];
  else if(route==='intent')rows=[['需求','会话量','活跃商家','任务完成率','未完成'],...intents.map(name=>{const r=now.filter(s=>s.intent===name);return [name,r.length,shopCount(r),pct(complete(r),r.length),failed(r)];})];
  else rows=[['编号','日期','时间','商家','需求','状态','问题','证据',...(route==='review'?['复核结果','已存备注']:[])],...list.map(s=>[s.id,s.date,s.time,shopMap.get(s.shopId).name,s.intent,s.status,issueMap.get(s.issueId)?.title||'',s.evidence,...(route==='review'?[reviews[s.id]?.result||'待复核',reviews[s.id]?.note||'']:[])])];
  if(rows.length===1)return flash('暂无可导出的记录');
  const cell = v=>'"'+String(v).replace(/^[\s\uFEFF]*[=+@\-＝＋＠－]/,m=>"'"+m).replaceAll('"','""')+'"';
  const text=rows.map(r=>r.map(cell).join(',')).join('\r\n');
  const blob=new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download=`TracePilot-模拟数据-${nav[route]}-${days}天.csv`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
}
document.addEventListener('click',async e=>{
  if(document.body.classList.contains('menu')&&!e.target.closest('#sidebar,[data-action="toggle"]')){
    document.body.classList.remove('menu');return;
  }
  const a=e.target.closest('a[href^="#"]');
  if(a&&Object.hasOwn(nav,a.hash.slice(1))&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault();navigate(a.hash.slice(1));return;
  }
  const btn=e.target.closest('[data-action]');
  if(!btn)return;
  const {action,value:v}=btn.dataset;
  switch(action){
    case 'toggle':document.body.classList.toggle('menu');break;
    case 'days':
      days=Number(v);compute();page=1;
      if(!dates.includes(query.date))delete query.date;
      if(!shopStats.some(s=>s.flag===query.flag))delete query.flag;
      render();break;
    case 'go':navigate(v);break;
    case 'metric':trend=Number(v);render();break;
    case 'export':download();break;
    case 'date':navigate('chat',{date:v,tab:trend===3?'问题会话':'全部会话'});break;
    case 'intent':navigate('chat',{intent:v});break;
    case 'tab':query={tab:v};page=1;render();break;
    case 'reset':query={tab:query.tab};page=1;render();break;
    case 'page':page=Number(v);render();$('.filters').scrollIntoView({block:'nearest'});break;
    case 'related':navigate('chat',{tab:'问题会话',issueId:v});break;
    case 'byshop':navigate('chat',{shopId:v});break;
    case 'pair':{const [shopId,issueId]=v.split('|');navigate('chat',{shopId,issueId});break;}
    case 'issue':case 'shop':case 'chat':case 'guide':case 'help':
      document.body.classList.remove('menu');show(action,v);break;
    case 'sample':show('chat',v);break;
    case 'back':stack.pop();show(...stack[stack.length-1],true);break;
    case 'close':panel.close();break;
    case 'scroll':$('#note').focus();$('#reviewzone').scrollIntoView({block:'nearest'});break;
    case 'confirm':case 'reject':case 'later':saveReview(v,{confirm:'确认问题',reject:'标记误判',later:'待跟进'}[action]);break;
    case 'copy':{
      const content=feedback.replace(/\n复核：[\s\S]*$/,()=>'\n复核：'+(reviews[v]?.result||'待复核')+' '+$('#note').value.trim());
      try { await navigator.clipboard.writeText(content); btn.textContent='已复制反馈'; }
      catch {
        const field=document.createElement('textarea');
        field.readOnly=true;field.value=content;field.setAttribute('aria-label','待复制反馈');
        btn.replaceWith(field);field.select();
      }
      break;
    }
  }
});
document.addEventListener('change',e=>{
  const f=e.target.dataset.filter;
  if(f){query[f]=e.target.value;page=1;render();}
});
function filterSearch(e){
  if(e.target.id==='search'&&!e.isComposing){query.q=e.target.value;page=1;render(true);}
}
document.addEventListener('input',filterSearch);
document.addEventListener('compositionend',filterSearch);
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('menu');});
panel.addEventListener('close',()=>{if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true});});
panel.addEventListener('click',e=>{if(e.target===panel&&e.clientX<panel.getBoundingClientRect().left)panel.close();});
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1),{},false));
compute();
navigate(location.hash.slice(1),{},false);
})();
