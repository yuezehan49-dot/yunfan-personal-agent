let showPrompt=false,showMetrics=false,showReasons=false,showFull=false,showVars=false,showStatus=true,pinBaseline=false
function resultExtras(r,c,j){
 return (showPrompt?`<small class="outPrompt">${h(interpolate(j.plan.prompt,c))}</small>`:'')+
 (showMetrics?r.parts.map(p=>`<small class="metricItem">${h(p.metric)} ${h(p.score??'—')}</small>`).join(''):'')+
 (showReasons?r.parts.filter(p=>p.pass).map(p=>`<small class="whyPass">✓ ${h(p.metric)} · ${h(p.msg||'通过')}</small>`).join(''):'')
}
function diffOutput(r,base,i){
 if(!showDiff||!i||!r.output||!base?.output)return h(r.output)
 return Diff.diffChars(base.output,r.output).map(x=>x.removed?(showRemoved?`<del>${h(x.value)}</del>`:''):x.added?`<mark class="d1">${h(x.value)}</mark>`:h(x.value)).join('')
}
function adjustCols(ids){
 if(!ids.length)return toast('至少保留一列')
 const focus=columnsIds[target]
 columnsIds=ids;s.selection=ids.slice();target=ids.indexOf(focus)
 if(!cols().some(j=>j.rules.some(r=>r.metric===metric)))metric=''
 if(!cols().some(j=>j.k>=round))round=0
 save();render()
}
function inspectRow(id,n){
 const list=filtered(),idx=list.findIndex(x=>x.id===id&&x.round===n)
 const o=list[idx]||pairs().find(x=>x.id===id&&x.round===n)
 if(!o)return
 const step=d=>list[idx+d]?`onclick="inspectRow('${list[idx+d].id}',${list[idx+d].round})"`:'disabled'
 const cards=cols().map((j,i)=>{
 const r=o.cells[i],c=o.cases[i]
 return `<article><small>${i===0?'基线':'第 '+(i+1)+' 列'} · ${h(o.types[i])}</small><h3>${h(j.plan.name)}</h3>
 ${!r?'<p>单侧缺失</p>':`<p><span class="chip ${tone(r)}">${statusOf(r)} · ${r.score??'—'}</span>　${r.ms??'—'} ms</p>
 <details><summary>输入与判据</summary><p>${h(c.q)}</p><pre>${h(interpolate(j.plan.prompt,c))}</pre>${h(c.rule)}</details>
 <div class="answerText">${diffOutput(r,o.cells[0],i)||h(r.msg)}</div>
 <p>${h(r.msg)}</p>${r.parts.map(p=>`<details><summary>${p.pass?'✓':'×'} ${h(p.metric)} · ${h(p.score??'—')}</summary>${h(p.msg)}${showParts(p.children)}</details>`).join('')}
 <div class="row gap"><button onclick="modal.close();evidence(getRun(${j.id}),${r.index})">查看证据</button><button onclick="modal.close();editCase('${id}',getRun(${j.id}).name,getRun(${j.id}).cases.find(c=>c.id==='${id}').rule)">修订标准</button></div>`}</article>`
 }).join('')
 openBox(id+' · 第 '+n+' 轮 · '+cols().length+' 列',`<div class="row"><button ${step(-1)}>上一行</button><button ${step(1)}>下一行</button><small>${idx>=0?(idx+1)+' / '+list.length:''}</small><label class="right"><input type="checkbox" ${showDiff?'checked':''} onchange="showDiff=this.checked;repaint();inspectRow('${id}',${n})"> 高亮差异</label></div><p>${h(o.case.q)}</p><div class="answerStrip">${cards}</div>`)
}
function compareStats(){
 const data=filtered()
 openBox('筛选结果 · '+data.length+' 行',`<p>按当前筛选统计每列实际存在的记录。通过率包含待核与异常，增减仅计同口径行。</p><div class="scroll"><table class="columnStats"><tr><th>方案</th><th>通过率</th><th>改善 / 退步</th><th>待核 / 异常</th><th>平均耗时</th><th>总用量</th><th>费用 USD</th></tr>
 ${cols().map((j,i)=>{
 const a=data.map(x=>x.cells[i]).filter(Boolean),time=a.filter(x=>x.ms!=null)
 const sum=k=>!a.length||a.some(x=>x[k]==null)?'—':a.reduce((s,x)=>s+x[k],0).toFixed(k==='cost'?5:0)
 return `<tr><td>${h(j.plan.name)}</td><td>${ratio(a)} · ${a.length} 轮</td><td>${i?['改善','退步'].map(t=>data.filter(x=>x.types[i]===t).length).join(' / '):'基线'}</td><td>${a.filter(r=>r.pending).length} / ${a.filter(r=>r.error).length}</td><td>${time.length?Math.round(avg(time,'ms'))+' ms':'—'}</td><td>${sum('tokens')}</td><td>${sum('cost')}</td></tr>`
 }).join('')}</table></div>`)
}
