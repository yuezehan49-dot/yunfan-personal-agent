function pagePin(){
 const on=s.pins.includes(tab)
 $('pagePin').hidden=tab===16
 $('pagePin').innerHTML=heartIcon(on)
 $('pagePin').title=(on?'取消收藏':'收藏')+names[tab]
 $('pagePin').ariaLabel=$('pagePin').title
 $('pagePin').ariaPressed=String(on)
}
function otherBoards(){
 return [[0,'流程设计',s.sc.filter(x=>x.on).length+' 个已选场景',1],
 [7,'执行评测',s.models.length+' 个模型 · '+s.prompts.length+' 条提示词',2],
 [6,'结果复盘',s.runs.length+' 条评测记录',3],
 [3,'结果复盘','对比轮次与任务变化',4],
 [4,'流程设计',s.versions.length+' 个版本',5],
 [11,'流程设计','导入题面与预览媒体',6],
 [8,'执行评测','本地安全回归与审计',7],
 [9,'执行评测','查看模拟范围与接入进度',8],
 [12,'配置管理','评审人、缓存与日志',9]].map(([id,cat,caption,n])=>{
 const [paper,ink]=[['#ffdcd3','#9a3324'],['#e1edea','#135443'],['#eee4fb','#623795'],['#ffe8b7','#8c5019'],['#dfe9fc','#234b8c']][n%5]
 const path=['','M6 4H18V20H6Z M9 8H15 M9 12H15 M9 16H12','M4 6H20 M4 12H20 M4 18H20 M9 4V8 M16 10V14 M8 16V20','M3 12A9 9 0 1 0 6 5L3 8 M3 3V8H8 M12 7V12L16 15','M4 20V13H7V20Z M11 20V6H14V20Z M18 20V10H21V20Z','M12 3 2 8 12 13 22 8Z M2 12 12 17 22 12 M2 16 12 21 22 16','M4 4H20V20H4Z M4 17 10 10 14 15 17 12 20 15 M16 8H16.1','M12 2 20 5V11Q20 18 12 22Q4 18 4 11V5Z M8 11 11 14 16 9','M3 5H21V19H3Z M3 10H21 M9 5V19','M3 6H21 M3 18H21 M8 4V8 M16 16V20 M3 12H21 M12 10V14'][n]
 return [id,names[id],cat,caption,svg(188,`<rect width="320" height="188" fill="${paper}"/><g transform="translate(160 94)"><rect x="-67" y="-63" width="134" height="126" rx="27" fill="${ink}" opacity=".2" transform="rotate(-15)"/><rect x="-62" y="-58" width="124" height="116" rx="24" fill="white" transform="rotate(7)"/><path d="${path}" transform="translate(-36 -36) scale(3)" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>`)]
 })
}
let ruleGroup=0,ruleQuery=''
function ruleShelf(){
 const groups=['全部','已启用','必过','本地','模拟']
 const cards=s.rules.map((a,i)=>({a,i,local:localTypes.includes(a.type)}))
 const match=({a,local},g)=>[true,a.on,a.hard,local,!local][g]
 const visible=cards.filter(x=>match(x,ruleGroup))
 return `<div class="row shelfFilters">${groups.map((g,i)=>`<button class="${i===ruleGroup?'selected':''}" onclick="ruleGroup=${i};render()">${g} ${cards.filter(x=>match(x,i)).length}</button>`).join('')}<input class="right" id="ruleQuery" type="search" placeholder="搜索规则、类型或题号" value="${h(ruleQuery)}" oninput="ruleQuery=this.value;searchRules()"></div>
 <div class="tiles">${visible.map(({a,i,local})=>`<article class="ruleTile ${a.on?'':'off'}" data-match="${h([a.metric,labelOf(a.type),a.scope,a.value].join(' '))}" ${matchesRule(a)?'':'hidden'}>
 <div class="ruleCover ${local?'local':''}"><div class="row"><span>${local?'本地':'模拟'} · ${h(a.provider||a.type)}</span><label class="right"><input type="checkbox" ${a.on?'checked':''} onchange="s.rules[${i}].on=this.checked;save();render()">启用</label></div><h2>${h(a.metric)}</h2><div>${a.neg?'取反 · ':''}${h(labelOf(a.type))}</div></div>
 <div class="tileBody"><div>${a.hard?'<span class="chip red">必过</span> ':''}${h(a.scope||'全体用例')} · 权重 ${a.weight}</div><pre>${h(a.value||(a.assert?a.assert.length+' 条子断言':'阈值 '+a.threshold))}</pre>
 <div class="row"><button onclick="ruleBox(${i})">编辑</button><button onclick="ruleBox(${i},true)">复制</button><button class="right link" onclick="s.rules.splice(${i},1);save();render()">删除</button></div></div></article>`).join('')}</div><p id="noRule" ${visible.some(x=>matchesRule(x.a))?'hidden':''}>没有匹配的断言。<button class="link" onclick="ruleQuery='';ruleGroup=0;render()">重置筛选</button></p>`
}
function matchesRule(a){return [a.metric,labelOf(a.type),a.scope,a.value].join(' ').toLowerCase().includes(ruleQuery.trim().toLowerCase())}
function searchRules(){
 const tiles=[...main.querySelectorAll('.ruleTile')]
 tiles.forEach(t=>t.hidden=!t.dataset.match.toLowerCase().includes(ruleQuery.trim().toLowerCase()))
 $('noRule').hidden=tiles.some(t=>!t.hidden)
}
function batchStrip(batches){
 return `<div class="batchStrip">${batches.slice(0,5).map((b,i)=>{
 const js=s.runs.filter(j=>j.batch===b),rows=js.flatMap(j=>j.rows)
 return `<button class="batchCard" onclick="pickBatch(${i})"><small>批次 ${h(b)} · ${h(js[0].version)}</small><b>${ratio(rows)}</b><span class="scoreTrack"><i style="width:${ratio(rows)}"></i></span>勾选该批 ${js.length} 列</button>`
 }).join('')}</div>`
}
function pickBatch(i){
 const b=[...new Set(s.runs.map(j=>j.batch))][i]
 $('historyQuery').value=''
 main.querySelectorAll('input[name=history]').forEach(e=>e.checked=getRun(+e.value).batch===b)
 filterHistory()
}
function filterHistory(){
 const q=$('historyQuery').value.trim().toLowerCase()
 main.querySelectorAll('input[name=history]').forEach(e=>{
 const j=getRun(+e.value)
 e.closest('tr').hidden=![j.batch,j.name,j.author||'本机',j.plan.model,j.plan.template,j.version,j.tag].join(' ').toLowerCase().includes(q)
 })
 historyCount()
}
function historyCount(){
 const visible=[...main.querySelectorAll('input[name=history]')].filter(e=>!e.closest('tr').hidden)
 const n=visible.filter(e=>e.checked).length,all=historyChecked().length
 $('historyAll').checked=n>0&&n===visible.length
 $('historyAll').indeterminate=n>0&&n<visible.length
 $('historyCount').textContent='已选 '+all+' 列'+(all>n?'（含隐藏 '+(all-n)+' 列）':'')
 $('historyEmpty').hidden=visible.length>0
}
