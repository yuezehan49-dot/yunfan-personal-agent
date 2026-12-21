let showRemoved=false,mode='全部',searchText='',showDiff=true,showPerf=false,showRule=false,round=0,sortBy=0,manual=true,pageNo=0,limit=10,target=-1,metric='',density=0
const getRun=id=>s.runs.find(j=>j.id===id)
const effective=r=>manual&&!r.pending&&r.rating?{...r,...r.rating}:r
const statusOf=r=>r.pending?'待核':r.error?'异常':r.ok?'通过':'未过'
const tone=r=>r.pending?'gray':r.error?'amber':r.ok?'green':'red'
const avg=(a,key)=>a.reduce((sum,r)=>sum+r[key],0)/(a.length||1)
const ratio=a=>a.length?(100*a.filter(r=>r.ok).length/a.length).toFixed(1)+'%':'—'
const cols=()=>columnsIds.map(getRun).filter(Boolean)
function chooseCols(ids){
 if(!ids.length)return toast('请选择至少一列')
 columnsIds=[...ids];s.selection=columnsIds;save()
 target=-1;mode='全部';round=0;pageNo=0;sortBy=0;metric='';searchText='';go(5)
}
function compareBatch(){chooseCols(job.cols.map(j=>j.id))}
function moveCol(i,dest){const ids=columnsIds.slice();ids.splice(dest,0,...ids.splice(i,1));adjustCols(ids)}
function criteria(j,c){return JSON.stringify([j.source,j.trial,c.checks,j.k,c.q,c.vars,c.rule,j.threshold,j.rules.filter(a=>a.on&&(!a.scope||a.scope===c.id))])}
function pairs(){
 const all=new Map(),runs=cols()
 runs.forEach((j,i)=>j.rows.forEach(raw=>{
 const key=raw.id+'-'+raw.round,c=j.cases.find(c=>c.id===raw.id)
 if(!all.has(key))all.set(key,{id:raw.id,round:raw.round,cells:[],cases:[],types:[],case:c})
 const o=all.get(key);o.cells[i]=effective(raw);o.cases[i]=c
 }))
 return [...all.values()].map(o=>{
 const x=o.cells[0]
 o.types=runs.map((j,i)=>{
 const y=o.cells[i]
 if(!x||!y)return '单侧'
 if(!i)return '基线'
 return criteria(runs[0],o.cases[0])!==criteria(j,o.cases[i])?'口径变更':x.pending||y.pending?'待核':x.error||y.error?'异常':x.ok&&!y.ok?'退步':!x.ok&&y.ok?'改善':x.ok?'均通过':'均未过'
 })
 return o
 })
}
const comparable=t=>!['单侧','口径变更'].includes(t)
function matches(o,t){
 return o.types.some((kind,i)=>{
 if(target>=0&&i!==target)return false
 const r=o.cells[i]
 return t==='全部'||t==='裁判异议'&&r&&disputed(r)||t==='待核'&&r?.pending||t==='判分变化'&&['改善','退步'].includes(kind)||t===kind||t==='输出不同'&&r&&o.cells[0]&&o.cells[0].output!==r.output||t==='人工评分'&&r?.rating||t==='通过'&&r?.ok||t==='已标记'&&r?.star||t==='未过'&&r&&!r.ok&&!r.error&&!r.pending||t==='异常'&&r?.error
 })
}
function filtered(){
 let a=pairs().filter(o=>(!round||o.round===round)&&matches(o,mode)&&JSON.stringify(o).toLowerCase().includes(searchText.toLowerCase()))
 const i=target<0?Math.min(columnsIds.length-1,1):target
 const score=o=>metric?o.cells[i]?.parts.find(g=>g.metric===metric)?.score:o.cells[i]?.score
 if(sortBy)a.sort((x,y)=>sortBy===1?(score(x)??2)-(score(y)??2):(y.cells[i]?.ms||0)-(x.cells[i]?.ms||0))
 return a
}
function compare(){
 const runs=cols(),all=pairs()
 const filters=['全部','裁判异议','待核','判分变化','退步','改善','异常','均未过','均通过','单侧','口径变更','输出不同','未过','通过','人工评分','已标记']
 const opts=[...new Set(runs.flatMap(j=>j.rules.map(a=>a.metric)))]
 return `<div class="row"><h1>结果对比</h1><span class="chip">${runs.length} 列 · ${all.length} 行</span><button class="right" onclick="columnBox()">选择与排序</button><button onclick="exportBox()">导出 ↓</button><button class="primary" onclick="go(2)">＋ 新建评测</button></div>
 <p>按题号与轮次对齐。各列与首列独立比较，单侧缺失、口径变更不计入增减，执行待核和异常计入严格通过率分母。</p>
 <section class="results"><div class="row"><h2>逐题对照</h2><button onclick="compareStats()">筛选统计</button><button class="link" onclick="planDiff()">配置差异</button><button class="right" onclick="retrySet()">按问题复跑</button><button onclick="displayBox()">显示设置</button></div>
 <div class="row filters gap">${filters.map(t=>`<button class="${mode===t?'selected':''}" onclick="mode='${t}';pageNo=0;render()">${t} ${all.filter(o=>matches(o,t)).length}</button>`).join('')}</div>
 <div class="row gap compact"><input type="search" placeholder="搜索题号、回答、原因" value="${h(searchText)}" oninput="searchText=this.value;pageNo=0;repaint()"><select style="max-width:180px" onchange="target=+this.value-1;pageNo=0;render()">${options(['任一列',...runs.map((j,i)=>(i+1)+' · '+j.plan.name)],target+1)}</select><select onchange="round=+this.value;pageNo=0;repaint()">${options(['全部轮次',...Array.from({length:Math.max(...runs.map(j=>j.k))},(_,i)=>'第 '+(i+1)+' 轮')],round)}</select><select onchange="metric=this.value;repaint()"><option value="">综合得分</option>${opts.map(t=>`<option ${metric===t?'selected':''}>${h(t)}</option>`).join('')}</select><select onchange="sortBy=+this.value;repaint()">${options(['原始顺序','低分优先','耗时降序'],sortBy)}</select></div>
 <div id="matrix">${matrix()}</div></section>`
}
function repaint(){$('matrix').innerHTML=matrix()}
function matrix(){
 const runs=cols(),all=pairs(),rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/limit))
 pageNo=Math.min(pageNo,pages-1)
 return `<div class="scroll multi ${stickyHead?"":"looseHead"} ${breakChars?"":"wordWrap"} ${clipAt||prettyJson||richText?"textFormat":""} ${showFull?"expanded":""} ${pinBaseline?"freezeBase":""} ${showStatus?"":"noStatus"}"><table style="min-width:${156+runs.length*[132,164,248][density]}px"><thead><tr><th><b>用例 / 输入</b><p>${rows.length} 行匹配</p><small>按同口径统计</small></th>${runs.map((j,i)=>{
 const matched=all.filter(o=>comparable(o.types[i])),a=matched.map(o=>o.cells[i]),b=matched.map(o=>o.cells[0])
 const d=a.length?(100*a.reduce((z,r,n)=>z+Number(r.ok)-Number(b[n].ok),0)/a.length):null
 const measured=a.filter(r=>r.ms!=null);const metrics=a.flatMap(r=>r.parts.filter(p=>p.metric===metric))
 return `<th><div class="row"><button class="link" onclick="moveCol(${i},0)">${i?'设为基线':'◆ 当前基线'}</button><button class="link right" title="本列详情" onclick="colInfo(${i})">•••</button></div>
 <div class="colMove"><button class="link" title="左移" ${i?'':'disabled'} onclick="moveCol(${i},${i-1})">←</button><button class="link" title="右移" ${i===runs.length-1?'disabled':''} onclick="moveCol(${i},${i+1})">→</button><button class="link" ${runs.length===1?'disabled':''} onclick="adjustCols(columnsIds.filter(x=>x!==${j.id}))">隐藏</button></div><b>${h(j.plan.model)}</b><br><small>${h(j.plan.template)} · ${j.version}</small><div class="rate">${metric?(metrics.length?avg(metrics,'score').toFixed(2):'—'):ratio(a)} ${i&&!metric&&d!==null?`<small class="${d<0?'down':'up'}">${d>0?'+':''}${d.toFixed(1)} pp</small>`:''}</div>
 ${!metric && a.length?`<div class="scoreTrack"><i style="width:${ratio(a)}"></i></div>`:""}<small>${a.length} 组 · ${measured.length?Math.round(avg(measured,'ms'))+' ms':'未计时'}</small></th>`
 }).join('')}</tr></thead><tbody>${rows.slice(pageNo*limit,(pageNo+1)*limit).map(o=>`<tr><td><b>${o.id} · ${h(o.case.name)}</b><p>${h(o.case.q)}</p>${showVars?`<pre>${h(JSON.stringify(o.case.vars||{},null,2))}</pre>`:''}${showRule?h(o.case.rule):''}<button class="link" onclick="inspectRow('${o.id}',${o.round})">第 ${o.round} 轮 · 详情</button></td>
 ${runs.map((j,i)=>{
 const r=o.cells[i],base=o.cells[0],t=o.types[i]
 if(!r)return '<td>— 单侧缺失</td>'
 const txt=formatAnswer(r,base,i)
 const score=metric?r.parts.find(p=>p.metric===metric)?.score:r.score
 return `<td><button class="cell" onclick="evidence(getRun(${j.id}),${r.index})"><span class="chip ${tone(r)}">${statusOf(r)} ${score??'—'}</span> <small class="${t==='退步'?'down':t==='改善'?'up':''}">${disputed(r)?'⚑ ':r.star?'★ ':''}${r.rating?'人工 ':''}${['基线','均通过','均未过','异常'].includes(t)?'':t}</small><div>${txt||h(r.msg)}</div>${resultExtras(r,o.cases[i],j)}${showPerf?`<small>${r.ms??'—'} ms · ${r.tokens??'—'} tok · $${r.cost?.toFixed(4)??'—'}</small>`:''}${!r.ok&&!r.error?`<small class="fail">${h(r.msg)}</small>`:''}</button></td>`
 }).join('')}</tr>`).join('')}</tbody></table></div>
 <div class="row gap"><small>pp 表示百分点 · 点击单元格查看判分依据</small><select class="right" onchange="limit=+this.value;pageNo=0;repaint()">${[5,10,25,50].map(n=>`<option value="${n}" ${limit===n?'selected':''}>${n} 行 / 页</option>`).join('')}</select><button ${pageNo?'':'disabled'} onclick="pageNo--;repaint()">上一页</button>${pageNo+1} / ${pages}<button ${pageNo+1<pages?'':'disabled'} onclick="pageNo++;repaint()">下一页</button></div>`
}
function displayBox(){openBox('显示设置',[['固定表头','stickyHead',stickyHead],['格式化 JSON','prettyJson',prettyJson],['基础 Markdown','richText',richText],['允许任意字符换行','breakChars',breakChars],['固定基线列（宽屏）','pinBaseline',pinBaseline],['展开完整回答','showFull',showFull],['显示通过状态','showStatus',showStatus],['显示实际提示词','showPrompt',showPrompt],['显示用例变量','showVars',showVars],['逐项指标','showMetrics',showMetrics],['显示通过理由','showReasons',showReasons],['高亮相对基线的变化','showDiff',showDiff],['同时显示删除的文字','showRemoved',showRemoved],['耗时、用量与费用','showPerf',showPerf],['显示判据','showRule',showRule],['计入人工评分','manual',manual]].map(([t,key,v])=>`<label><input type="checkbox" ${v?'checked':''} onchange="${key}=this.checked;render()"> ${t}</label>`).join('')+`<label>列宽</label><select onchange="density=+this.value;repaint()">${options(['紧凑','标准','舒展'],density)}</select>${outputTools()}`)}
function columnBox(){
 openBox('选择列 · 首列为基线',`<p>已选列可上移、下移或取消。可从历史批次追加多列。</p><input class="wide" type="search" placeholder="搜索历史方案" oninput="columnQuery=this.value;drawChoices()"><div id="chooser"></div><button class="primary gap" onclick="applyCols()">应用排列</button>`)
 columnQuery="";pendingCols=columnsIds.slice();drawChoices()
}
let pendingCols=[],columnQuery=""
function drawChoices(){
 $('chooser').innerHTML=[...pendingCols,...s.runs.map(j=>j.id).filter(id=>!pendingCols.includes(id))].map((id,i)=>{
 const j=getRun(id),on=pendingCols.includes(id);if(!on&&!j.name.toLowerCase().includes(columnQuery.toLowerCase()))return ""
 return `<article class="row"><input type="checkbox" ${on?'checked':''} onchange="pendingCols=this.checked?[...pendingCols,${id}]:pendingCols.filter(x=>x!==${id});drawChoices()"><div>${h(j.name)}<br><small>${j.version} · ${j.total} 次</small></div>${on?`<button class="right" ${i?'':'disabled'} onclick="shiftPending(${i},-1)">↑</button><button ${i===pendingCols.length-1?'disabled':''} onclick="shiftPending(${i},1)">↓</button>`:''}</article>`
 }).join('')
}
function shiftPending(i,d){pendingCols.splice(i+d,0,...pendingCols.splice(i,1));drawChoices()}
function applyCols(){if(!pendingCols.length)return alert('请选择列');modal.close();adjustCols(pendingCols)}
function colInfo(i){
 const j=cols()[i]
 openBox(j.name,`<pre>${h(j.plan.prompt)}</pre><p>${j.rows.length} 次 · ${j.rows.some(r=>r.tokens==null)?'—':j.rows.reduce((n,r)=>n+r.tokens,0)} tokens · $${j.rows.some(r=>r.cost==null)?'—':(avg(j.rows,'cost')*j.total).toFixed(4)}</p><button onclick="modal.close();reportId=${j.id};go(3)">本列报告</button> <button onclick="modal.close();cloneRun(${j.id})">复用</button> <button ${columnsIds.length<2?'disabled':''} onclick="modal.close();adjustCols(columnsIds.filter(x=>x!==${j.id}))">隐藏此列</button>`)
}
function planDiff(){openBox('各列配置',cols().map(j=>`<article><b>${h(j.name)}</b><pre>${h(j.plan.prompt)}\n${j.version} · ${j.k} 轮 · 阈值 ${j.threshold}</pre><details><summary>模型与断言快照</summary><pre>${h(jsyaml.dump({provider:j.plan.config,rules:j.rules}))}</pre></details></article>`).join(''))}
