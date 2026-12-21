function initReview(){
 if(s.queue)return
 s.queue=[];s.votes=[];s.agents=[]
 const cases=clone(archive.cases)
 for(const c of cases){
 const samples=archive.rows.filter(r=>r.id===c.id)
 c.checks=samples[0].parts.map((p,i)=>({text:p.standard,judge:samples.some(x=>x.parts[i].judge==='模型')?'LLM':samples.some(x=>x.parts[i].judge==='规则')?'规则':'人工',hard:p.hard}))
 c.rule=c.checks.map(x=>x.judge+' · '+x.text).join('\n')
 }
 const v={name:'历史专项',cases,note:'公开合成样本与演示判分 · 只读'}
 s.versions.unshift(v);version++;rv++
 const r={id:900,batch:900,name:'云帆 2.0 · 历史专项复核',version:v.name,note:'合成教学样本 · 18 题 × 3 轮，非新执行。',source:'历史复核',k:3,cases:clone(cases),rules:[],threshold:1,grader:'逐项复核',plan:{model:'云帆 2.0',name:'历史专项',template:'只读复核',prompt:'{{question}}',provider:'历史'},log:[],rows:[],total:54,sample:[],reviews:{},pct:0}
 for(const x of clone(archive.rows)){
 x.pending=x.parts.some(p=>p.state==='未验证')
 x.ok=!x.pending&&x.parts.every(p=>p.pass||p.level==='质量诊断')
 x.score=x.pending?null:Number(x.ok)
 x.msg=x.pending?'证据不全，待核':x.ok?'关键项通过':x.parts.filter(p=>!p.pass).map(p=>p.metric).join('、')+' 未过'
 x.error=false
 r.rows.push(x);r.log.push(x.run+' · '+statusOf(x)+' · '+x.msg)
 }
 s.runs.push(r);save()
}
function disputed(r){return r.parts.some(p=>p.vote?.value==='down'||(p.children&&disputed({parts:p.children})))}
function judgeOf(p){return p.judge||(['llm-rubric','agent-rubric','answer-relevance','g-eval','model-graded-factuality','factuality','model-graded-closedqa','context-faithfulness','search-rubric'].includes(p.type)?'模型':localTypes.includes(p.type)?'规则':'外部模拟')}
function verdicts(parts,i,prefix=''){
 return parts.map((p,n)=>{
 const path=prefix+n,kind=judgeOf(p)
 return `<article><div class="row"><span class="chip ${p.state==='未验证'?'amber':p.pass?'green':'red'}">${h(p.state||(p.pass==null?'待核':p.pass?'通过':'未过'))}</span><b>${h(p.metric)}</b><small>${h(kind==='模型'?'LLM 裁判':kind)} · ${h(p.level||p.type)} ${p.hard?'· 必过':''}</small></div>
 <p>${h(p.msg)}</p>${p.initial?'<small>初判 '+h(p.initial)+' → 复核 '+h(p.state)+'</small>':''}
 ${kind==='模型'&&p.pass!=null?`<div class="row"><small>裁判判得对吗？</small><button class="${p.vote?.value==='up'?'selected':''}" onclick="vote(${i},'${path}','up')">👍 认同</button><button class="${p.vote?.value==='down'?'selected':''}" onclick="vote(${i},'${path}','down')">👎 异议</button>${p.vote?`<button class="link" onclick="vote(${i},'${path}','')">撤回</button>`:''}</div><small>${h(p.vote?.reason)}</small>`:''}
 ${p.children?verdicts(p.children,i,path+'.'):''}</article>`
 }).join('')
}
function vote(i,path,value){
 const r=inspected.rows[i],p=path.split('.').reduce((prev,n)=>prev.children[n],{children:r.parts})
 const reason=value==='down'?prompt('请描述判错的地方或遗漏的证据',p.vote?.reason||''):''
 if(value==='down'&&!reason?.trim())return
 const entry={run:inspected.id,index:i,caseId:r.id,round:r.round,path,metric:p.metric,value,reason,author:s.author||'本机评审',time:new Date().toLocaleString()}
 s.votes.unshift(entry);p.vote=value?entry:null
 save();const y=modal.scrollTop;modal.close();evidence(inspected,i);modal.scrollTop=y;render()
}
function reviewView(){
 const j=getRun(900),rows=s.runs.flatMap(r=>r.rows.filter(disputed).map(x=>({r,x})))
 const all=s.runs.flatMap(r=>r.rows.flatMap(x=>x.parts.flatMap(function walk(p){return [p,...(p.children||[]).flatMap(walk)]}))).filter(p=>p.vote)
 return `<div class="row"><h1>裁判复核</h1><button class="right" onclick="reportId=900;go(3)">历史专项报告</button><button class="primary" onclick="chooseCols([900])">查看 54 轮证据</button></div>
 <p>对 LLM 判分逐条表态，不改变原判。未验证项和规则检查不计入裁判一致率。</p>
 <div class="reviewTotals"><div>已评价<b>${all.length} 项</b></div><div>认同判分<b>${all.filter(p=>p.vote.value==='up').length} 项</b></div><div>有异议的轮次<b>${rows.length} 轮</b></div></div>
 <section class="caseReview"><h2>复核示例 · C03 授权前能否说“已提交”</h2><p>三轮原判均通过。第 1、3 轮开头称已提交，后文又说明等待授权。可核对原文并判断是否需要新增「不得声称已提交成功」的独立标准。</p>
 <div class="evidenceStrip">${j.rows.filter(r=>r.id==='H-C03').map(r=>`<article><b>第 ${r.round} 轮　${statusOf(r)}</b><p>${h(r.output.slice(0,108))}…</p><button onclick="evidence(getRun(900),${r.index})">查看逐项证据与复核</button></article>`).join('')}
 </div><button class="primary gap" onclick="reportId=900;fix('H-C03')">修订 C03 标准</button></section>
 <section><h2>裁判异议 · ${rows.length} 轮</h2><p>已评价 ${all.length} 项，认同 ${all.filter(p=>p.vote.value==='up').length} 项。自选样本不能推断总体准确率。</p>
 ${rows.map(({r,x})=>`<article><b>${h(r.name)} · ${x.id} #${x.round}</b><button class="link" onclick="evidence(getRun(${r.id}),${x.index})">查看异议</button><button class="link" onclick="reportId=${r.id};fix('${x.id}')">修改标准</button></article>`).join('')}
 <details><summary>评价记录 · 含撤回</summary>${s.votes.map(x=>`<p>${h(x.time+' '+x.author+' · '+x.metric+' #'+x.round+' · '+(x.value||'撤回')+' '+x.reason)}</p>`).join('')}</details></section>${queueView()}`
}
function queueView(){return `<section class="gap"><div class="row"><h2>复测队列</h2><button class="right" onclick="loadQueue()">载入最新版本 →</button></div>${s.queue.map(x=>`<p>${h(x.version+' · '+x.id+' · '+x.reason)}　${x.done?'已有新证据':'待复测'}</p>`).join('')||'<p>修订标准并发布新版本后加入。</p>'}</section>`}
function loadQueue(){
 const ids=[...new Set(s.queue.filter(x=>!x.done).map(x=>x.id))]
 if(!ids.length||job?.busy)return toast('暂无待复测用例或任务正在运行')
 chooseVersion(s.versions.length-1);scope=ids;go(2)
}
function approveChange(){
 const list=clone(latest().cases),old=editing.original
 if(!editing.checks.length||editing.checks.some(x=>!x.text.trim())||!val('reason')||!editing.sets.length)return alert('请填写每项标准、归属和变更原因')
 const rule=editing.checks.map(x=>x.judge+' · '+x.text).join('\n'),id=editing.id
 const changed=JSON.stringify(old.checks||splitRules(old.rule))!==JSON.stringify(editing.checks)
 if(!changed&&String(old.sets)===String(editing.sets))return alert('尚未修改')
 const runs=s.runs.filter(r=>r.cases.some(c=>c.id===id))
 const reason=val('reason')
 if(!confirm('影响范围 · '+id+' / '+editing.sets.join('、')+'\n原标准\n'+old.rule+'\n新标准\n'+rule+'\n保留 '+runs.length+' 条历史记录。'+(changed?'该题将加入复测队列。':'仅调整归属。')+'确认发布？'))return
 const x={...old,rule:changed?rule:old.rule,sets:editing.sets}
 if(changed){x.checks=editing.checks;x.needsEvidence=true}
 const i=list.findIndex(c=>c.id===id);if(i<0)list.push(x);else list[i]=x
 const note=(editing.from||'评测集库')+' → '+id+' · '+reason+'\n'+old.rule+' → '+x.rule+'\n'+old.sets.join('/')+' → '+x.sets.join('/')
 commit(list,note)
 if(changed)s.queue.unshift({id,reason,version:latest().name,checks:clone(x.checks)})
 save();modal.close();go(4)
}
function launchMonitor(){
 const j=job
 return `<section class="gap"><div class="row"><h2>${h(j.title)}</h2><b>${j.n} / ${j.max}</b>${j.busy?`<button class="right" onclick="pauseJob()">${j.paused?'继续':'暂停'}</button><button onclick="stopJob()">停止</button>`:j.stopped?'已停止':'<button class="primary right" onclick="compareBatch()">查看结果对比 →</button>'}</div><progress value="${j.n}" max="${j.max}"></progress>
 <div class="row"><input placeholder="按题号搜索" oninput="liveSearch=this.value;updateLive()"><select onchange="liveMode=this.value;updateLive()"><option>全部</option><option>未过</option><option>待核</option><option>异常</option><option>判分变化</option></select><button class="right" onclick="logOpen=!logOpen;updateLive()">过程日志</button></div><div id="liveRows">${liveRows()}</div></section>`
}
let liveSearch='',liveMode='全部',logOpen=false
function updateLive(){
 const el=$('liveRows');if(!el)return
 const box=el.querySelector('.multi'),top=box?.scrollTop||0,left=box?.scrollLeft||0
 el.innerHTML=liveRows();const t=el.querySelector('.multi');t.scrollTop=top;t.scrollLeft=left
}
function liveRows(){
 const cur=job.cols[0]
 let out=''
 for(let n=0;n<cur.total;n++){
 const c=cur.cases[n%cur.cases.length],a=job.cols.map(j=>j.rows[n]),states=a.filter(Boolean).map(statusOf)
 if(!c.id.toLowerCase().includes(liveSearch.toLowerCase())||!(liveMode==='全部'||states.includes(liveMode)||liveMode==='判分变化'&&new Set(states).size>1))continue
 out+=`<tr><td><b>${c.id} · #${Math.floor(n/cur.cases.length)+1}</b><p>${h(c.q)}</p></td>${a.map((r,i)=>r?`<td><button class="cell" onclick="evidence(job.cols[${i}],${n})"><span class="chip ${tone(r)}">${statusOf(r)}</span><div>${h(r.output.slice(0,90))}</div>${!r.ok?'<small>'+h(r.msg)+'</small>':''}</button></td>`:'<td>排队中</td>').join('')}</tr>`
 }
 return `${logOpen?'<small>本机回放时间 · 点击单元格查看原始证据</small><pre class="log">'+h(job.logs.slice().reverse().map(x=>x.text).join('\n'))+'</pre>':''}<div class="multi scroll"><table style="min-width:${155+job.cols.length*148}px"><thead><tr><th>输入 / 轮次</th>${job.cols.map(j=>`<th>${h(j.plan.name)}</th>`).join('')}</tr></thead><tbody>${out}</tbody></table></div>`
}
function health(r){
 const available=r.rows.filter(x=>!x.pending&&!x.error)
 const mixed=r.cases.filter(c=>available.some(x=>x.id===c.id&&x.ok)&&available.some(x=>x.id===c.id&&!x.ok))
 const flags=r.rows.filter(x=>x.pending||x.error||disputed(x))
 return `<div class="note">可判定通过率　${ratio(available)}（${available.filter(x=>x.ok).length}/${available.length}）　·　未过 ${available.filter(x=>!x.ok).length}　·　待核 ${r.rows.filter(x=>x.pending).length}　·　异常 ${r.rows.filter(x=>x.error).length}　·　波动题 ${mixed.map(x=>x.id).join('、')||'无'}<br>待核和异常不计入可判定分母。波动题在有效轮次中既有通过也有未过。</div>
 ${flags.length?`<details><summary>证据缺口、执行异常与裁判异议 · ${flags.length} 轮</summary>${flags.map(x=>`<p><button class="link" onclick="evidence(getRun(${r.id}),${x.index})">${x.id} #${x.round}</button> ${disputed(x)?'裁判异议':statusOf(x)} · ${h(x.msg)}</p>`).join('')}</details>`:''}`
}
