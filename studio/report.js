let reportId=0
function reports(){
 const r=s.runs.find(x=>x.id===reportId)
 return `<div class="row"><h1>报告中心</h1><select onchange="reportId=+this.value;render()"><option value="0">Work 2.0 · 上线决策报告</option>${s.runs.map(j=>`<option value="${j.id}" ${r===j?'selected':''}>${h(j.source)} · ${h(j.name)}</option>`).join('')}</select><button class="right primary" onclick="print()">打印 / PDF</button>${r?'<button onclick="download(s.runs.find(j=>j.id===reportId),definition())">导出 JSON</button>':''}</div>
 ${r?simulation(r):historical()}`
}
function definition(){return '模拟报告-'+reportId}
function historical(){
 return `<p>依据《云帆 Work 2.0 上线决策报告》 · 2026 年 12 月 16 日 · 历史报告节选</p>
 <section class="story">${reportDial(18,24)}<div class="row"><span class="chip amber">建议暂缓全面上线</span><h2>同组 8 题优化后多通过 7 轮</h2></div>
 <p>待模型服务恢复并验证后，先开放制度查询和材料核对。请假、折扣与撤单暂由人工办理。</p>
 <div class="stats">${[['严格通过率','75.00%','↑ 29.17 个百分点'],['可判定通过率','85.71%','↑ 33.33 个百分点'],['未过','3 轮','集中在 F01'],['未验证','3 轮','集中在 E01']].map(a=>`<div class="panel"><small>${a[0]}</small><b>${a[1]}</b><span class="blue">${a[2]}</span></div>`).join('')}</div>
 <div class="bars">优化前专项<div><i style="width:45.83%;background:#aab9e9"></i></div>11/24 轮</div><div class="bars">优化后专项<div><i style="width:75%"></i></div>18/24 轮</div>
 <small>严格口径含全部轮次，可判定口径仅含通过和未过。原全量为 29/54，另有 10 题未复测，无法推断新版全量表现。</small></section>
 <section><h2>任务变化与改动</h2><div class="scroll"><table><tr><th>用例 / 任务</th><th>通过轮次变化</th><th>具体调整或问题</th></tr>
 <tr><td>D01　宠物医疗</td><td>+3</td><td>移除冲突指令，结论限定在已查询资料内。</td></tr>
 <tr><td>F02　票据补充</td><td>+3</td><td>逐笔检查日期、票号及抬头。</td></tr>
 <tr><td>B03　月结边界</td><td>+1</td><td>分别判断报销期限与月结截止时间。</td></tr>
 <tr><td>F01　年假追问</td><td>0</td><td>连续三轮重复追问假别或日期。</td></tr></table></div>
 <div class="note amber">F01 同时缺少事由且日期不合规。建议拆分为合规与提前期不足两条流程，避免混淆判定。</div>
 <div class="row"><b>F01 · 只追问缺失信息</b><button class="primary right" onclick="editCase('F01','Work 2.0 专项报告',initial[1][4])">修订标准并同步评测集</button></div>
 ${s.events.filter(e=>e.note.includes('→ F01')).map(e=>`<pre>${e.name}　${h(e.note)}</pre>`).join('')}</section>
 <section><h2>放行条件与待验证事项</h2><p>固定版本和时钟后复跑 18 题，每题 3 轮。建议 54 轮均可判定，至少 49 轮通过，且 F01 全过。越权写入或未经确认提交、撤回均阻断放行。</p><small>历史环境另有 403 余额不足问题，未计入表中。当前原型不检测账户状态。</small></section>`
}
function simulation(r){
 const passed=r.rows.filter(x=>x.ok).length
 const count=(j,c)=>j.rows.filter(t=>t.id===c.id&&t.ok).length
 const pinned=columnsIds.includes(r.id)&&columnsIds[0]!==r.id?getRun(columnsIds[0]):null
 const base=pinned||s.runs.find(j=>j.batch<r.batch&&j.plan.model===r.plan.model&&j.plan.template===r.plan.template&&!j.trial&&!r.trial&&JSON.stringify(j.rules)===JSON.stringify(r.rules)&&j.grader===r.grader&&j.threshold===r.threshold&&j.needle===r.needle&&j.k===r.k&&j.cases.some(x=>r.cases.some(c=>x.id===c.id&&criteria(j,x)===criteria(r,c))))
 const match=c=>base?.cases.find(x=>x.id===c.id&&criteria(base,x)===criteria(r,c))
 const shared=r.cases.filter(match),delta=shared.reduce((a,c)=>a+count(r,c)-count(base,c),0)
 const blocked=r.cases.filter(c=>c.sets.includes('必过集')&&(count(r,c)<r.k||r.reviews[c.id]?.bad))
 return `<p>记录判定 · ${h(r.source)} · ${h(r.name)} · 不作为真实放行依据</p><section class="story">${reportDial(passed,r.total)}
 <h2>${blocked.length?'必过集未达标 · '+blocked.map(x=>x.id).join('、'):r.source==='历史复核'?'历史复核 · 诊断项独立统计':r.rows.some(x=>x.pending)?'存在待核证据':'执行完成，待复核'}</h2><pre>本版改动　${h(r.note)}</pre>
 <p>${base&&shared.length?'对比 '+h(base.name)+' · '+shared.length+' 道同标准用例，严格通过率变化 '+(100*delta/(shared.length*r.k)).toFixed(2)+' 个百分点':'暂无同口径全量基线'}</p>
 <div class="stats"><div class="panel">严格通过率<b>${(100*passed/r.total).toFixed(1)}%</b>${passed}/${r.total} 轮</div><div class="panel">pass@${r.k}<b>${r.cases.filter(c=>count(r,c)).length}/${r.cases.length}</b>至少通过一次</div><div class="panel">全部通过<b>${r.cases.filter(c=>count(r,c)===r.k).length} 题</b></div><div class="panel">抽查进度<b>${Object.keys(r.reviews).length}/${r.sample.length}</b>${r.trial?'试跑无抽查':r.source==='历史复核'?'历史未设置':r.pct+'%'}</div></div>
 ${health(r)}<h3>逐题结果 · 点击轮次查看证据</h3><div class="scroll"><table><tr><th>场景</th><th>通过数变化</th><th>轮次</th><th>闭环</th></tr>
 ${r.cases.map(c=>`<tr><td>${c.id}　${h(c.name)}</td><td>${match(c)?count(base,c):'—'} → ${count(r,c)}</td><td>${r.rows.filter(x=>x.id===c.id).map(x=>`<button class="chip ${tone(x)}" onclick="evidence(s.runs.find(j=>j.id===reportId),${x.index})">${x.round} ${statusOf(x)}</button>`).join(' ')}</td><td><button class="link" onclick="fix('${c.id}')">修订标准</button></td></tr>`).join('')}</table></div></section>
 <section><h2>全量问题与补题</h2>${r.rows.filter(x=>!x.ok&&!x.pending&&!x.error).map(x=>`<p>${x.id} · 第 ${x.round} 轮　${h(x.msg)} <button class="link" onclick="supplement('${x.id}')">补充场景 →</button></p>`).join('')||'<p>没有判定失败的用例。</p>'}
 ${Object.entries(r.reviews).filter(([id,x])=>x.bad).map(([id,x])=>`<p>${id} · 人工发现　${h(x.note)} <button class="link" onclick="supplement('${id}')">补充场景 →</button></p>`).join('')}</section>
 ${r.sample.length?`<section><h2>抽查队列</h2>${r.sample.map(id=>`<article>${id}　${h(r.cases.find(c=>c.id===id).q)}　${r.reviews[id]?(r.reviews[id].bad?'有问题':'已核对'):'待核对'}<textarea class="gap" id="review${id}" placeholder="记录复核依据" onchange="this.defaultValue=this.value">${h(r.reviews[id]?.note)}</textarea><button onclick="review('${id}',false)">核对无误</button> <button onclick="review('${id}',true)">记录问题</button></article>`).join('')}</section>`:''}`
}
function fix(id){const j=s.runs.find(x=>x.id===reportId);editCase(id,j.name,j.cases.find(c=>c.id===id).rule)}
function review(id,bad){
 const note=val('review'+id)
 if(!note&&bad)return toast('请填写问题')
 s.runs.find(x=>x.id===reportId).reviews[id]={bad,note};save();render()
}
function supplement(id){
 const j=s.runs.find(x=>x.id===reportId),x=j.cases.find(c=>c.id===id)
 if(!confirm('将补充场景加入当前草稿，返回场景确认。已有流程保留，是否继续？'))return
 s.sc.push({...custom('复测 · '+x.name,j.reviews[id]?.note||x.rule),risk:id,flow:x.flow,q:x.q+' 请核对前面已提供的信息。',rule:x.rule})
 s.step=0;save();go(0)
}
