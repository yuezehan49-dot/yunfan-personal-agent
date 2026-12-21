function pauseJob(){
 job.paused=!job.paused;clearInterval(clock)
 if(!job.paused)clock=setInterval(tick,180+delay)
 save();render()
}
function advancedRun(){
 openBox('运行选项',`<p>在当前版本内按编号、来源、业务和标签筛选。随机抽题可用种子复现。</p><label>关键词</label><input id="kw"><div class="row">${[['from','起始题序',1],['to','结束题序',s.versions[rv].cases.length],['pickN','抽题数（0 为全选）',0],['seedN','随机种子',42]].map(([id,t,n])=>`<label>${t}<br><input type="number" style="width:110px" id="${id}" value="${n}"></label>`).join('')}</div>
 <label><input type="checkbox" id="cache" ${s.cache?'checked':''}> 复用相同输入、配置和轮次的历史模拟结果</label>
 <button class="primary gap" onclick="applyAdvanced()">确认筛选</button>`)
}
function applyAdvanced(){
 let a=s.versions[rv].cases.slice(Math.max(+val('from')-1,0),+val('to')).filter(c=>JSON.stringify(c).includes(val('kw')))
 let n=+val('seedN')>>>0
 if(+val('pickN')>0){
 for(let i=a.length-1;i>0;i--){n=(1664525*n+1013904223)>>>0;const z=n%(i+1);[a[z],a[i]]=[a[i],a[z]]}
 a=a.slice(0,+val('pickN'))
 }
 if(!a.length)return alert('没有匹配用例')
 scope=a.map(c=>c.id);group=-1;s.cache=$('cache').checked;modal.close();save();render()
}
function restore(j){
 if(j.source==='历史复核')return toast('历史证据只读，请先修订并入库')
 chooseVersion(s.versions.findIndex(v=>v.name===j.version));scope=j.cases.map(c=>c.id)
 s.models.forEach(m=>m.on=false);s.prompts.forEach(p=>p.on=false)
 let m=s.models.find(m=>m.id===j.plan.provider&&m.temp===j.plan.config.temp)
 if(!m)s.models.push(m=clone(j.plan.config))
 let p=s.prompts.find(p=>[p.prefix,p.body,p.suffix].filter(Boolean).join('\n')===j.plan.prompt)
 if(!p)s.prompts.push(p={name:j.plan.template,body:j.plan.prompt})
 m.on=p.on=true;s.skip=[];k=j.k;pct=j.pct;s.rules=clone(j.rules);s.threshold=j.threshold;s.tag=j.tag;save()
}
function cloneRun(id){if(id===900){chooseCols([900]);return}if(job?.busy)return toast('请先等待当前任务完成');restore(getRun(id));go(2)}
function retrySet(){
 openBox('按当前筛选复跑',`<label>指定目标列</label><select id="retryCol" onchange="retryPreview()">${options(cols().map(j=>j.name),cols().length-1)}</select><p>按当前范围提取题号，指定列重跑所有轮次并保留旧结果。</p><div id="retryPreview"></div>`);retryPreview()
}
function retryIds(error){
 return [...new Set(filtered().filter(o=>{const r=o.cells[+val('retryCol')];return r&&(error?r.error:!r.ok&&!r.error&&!r.pending)}).map(o=>o.id))]
}
function retryPreview(){$('retryPreview').innerHTML=[0,1].map(i=>`<button ${retryIds(i).length?'':'disabled'} onclick="retryNow(${i})">${i?'异常':'未过'} · ${retryIds(i).length} 题</button>`).join(' ')}
function retryNow(i){
 if(job?.busy)return alert('当前有任务执行中')
 if(cols()[+val('retryCol')].id===900)return alert('历史证据只读，请先修订并入库')
 const j=cols()[+val('retryCol')],ids=retryIds(i)
 if(j.rules.some(a=>a.on&&a.type==='max-score'))return alert('该列包含最高分断言，请在执行评测中选择至少两列共同复跑')
 restore(j);scope=ids;modal.close();go(2);launch(false,true)
}
function exportBox(){
 openBox('导出与分享',`<p>导出所有筛选行和可见方案，包括当前页之外的结果。</p>${['CSV','JSON','JSONL','HTML','JUnit XML','YAML'].map(t=>`<button onclick="exportData('${t}')">${t}</button>`).join(' ')}<button onclick="modal.close();print()">打印</button><div class="line"></div><label>分享预览 · 不发送、不上传</label><select id="access"><option>仅本人</option><option>项目成员只读</option><option>指定评审人</option></select><button onclick="$('policy').textContent=val('access')+' · '+filtered().length+' 行 · 未发布'">预览权限</button><p id="policy"></p>`)
}
function exportData(t){
 const data=filtered().flatMap(o=>cols().map((j,i)=>{
 const r=o.cells[i]
 return {run:j.name,model:j.plan.model,prompt:j.plan.template,id:o.id,round:o.round,input:o.cases[i]?.q||'',output:r?.output||'',result:r?statusOf(r):'缺失',change:o.types[i],score:r?.score??'',reason:r?.msg||'',ms:r?.ms??'',tokens:r?.tokens??'',cost:r?.cost??''}
 }))
 if(!data.length)return alert('无匹配项')
 const rows=[Object.keys(data[0]),...data.map(Object.values)]
 if(t==='CSV')return fileOut('对比.csv','\ufeff'+rows.map(row=>row.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'))
 if(t==='HTML')return fileOut('对比.html','<!doctype html><meta charset="utf-8"><table border="1">'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+h(x)+'</td>').join('')+'</tr>').join('')+'</table>')
 if(t==='JUnit XML')return fileOut('对比.xml','<testsuite tests="'+data.length+'">'+data.map(x=>`<testcase name="${h(x.run)} ${x.id} #${x.round}">${x.result==='通过'?'':x.result==='缺失'?'<skipped/>':x.result==='异常'?'<error/>':'<failure>'+h(x.reason)+'</failure>'}</testcase>`).join('')+'</testsuite>')
 if(t==='YAML')return fileOut('对比.yaml',jsyaml.dump(data))
 if(t==='JSONL')return fileOut('对比.jsonl',data.map(x=>JSON.stringify(x)).join('\n'))
 download({columns:cols().map(j=>({name:j.name,plan:j.plan,rules:j.rules})),rows:filtered()},'对比')
}
function historyView(){
 const batches=[...new Set(s.runs.map(j=>j.batch))]
 return `<div class="row"><h1>评测历史</h1><button class="right" onclick="historyTag()">批量标签</button><button onclick="download(historyChecked().map(getRun),'历史记录')">导出勾选</button><button class="primary" onclick="chooseCols(historyChecked())">并排比较 →</button></div>
 <section class="gap"><h2>近期批次 · 自动原判</h2>${batchStrip(batches)}
 <div class="row historyTools"><input id="historyQuery" type="search" placeholder="搜索批次、作者、模型或标签" oninput="filterHistory()"><b id="historyCount">已选 ${columnsIds.length} 列</b><button class="link" onclick="main.querySelectorAll('input[name=history]').forEach(e=>e.checked=false);historyCount()">清空选择</button></div>
 <p id="historyEmpty" hidden>没有匹配的记录。</p>
 <div class="scroll"><table><thead><tr><th><input id="historyAll" type="checkbox" onchange="main.querySelectorAll('tbody input').forEach(e=>{if(!e.closest('tr').hidden)e.checked=this.checked});historyCount()"> 选择</th><th>评测记录</th><th>通过率</th><th>操作</th></tr></thead>
 <tbody>${s.runs.map(j=>`<tr><td><input name="history" type="checkbox" onchange="historyCount()" value="${j.id}" ${columnsIds.includes(j.id)?'checked':''}></td><td><b>${h(j.name)}</b><br>批次 ${h(j.batch)} · ${h(j.version)} · ${h(j.tag)} · ${h(j.author||'本机')} · ${j.total} 次</td><td>${ratio(j.rows)}</td><td><button class="link" onclick="recordBox(${j.id})">管理</button><button class="link" onclick="cloneRun(${j.id})">复用</button><button class="link" onclick="reportId=${j.id};go(3)">报告</button></td></tr>`).join('')}</tbody></table></div></section>`
}
function historyChecked(){return [...document.querySelectorAll('input[name=history]:checked')].map(e=>+e.value)}
function historyTag(){const tag=prompt('批量设置标签');if(tag){historyChecked().forEach(id=>getRun(id).tag=tag);save();render()}}
function removeRun(id){
 if(id===900)return alert('历史证据只读')
 if(!confirm('删除此条模拟记录？'))return
 s.runs=s.runs.filter(j=>j.id!==id);columnsIds=columnsIds.filter(x=>x!==id);if(!columnsIds.length)columnsIds=[s.runs[0].id];s.selection=columnsIds
 if(job?.cols.some(j=>j.id===id))job=null
 save();modal.close();render()
}
function recordBox(id){
 const j=getRun(id)
 openBox('评测记录 · '+id,`<input id="rename" class="wide" value="${h(j.name)}"><label>标签</label><input id="tagName" value="${h(j.tag)}"><pre class="log">${h(j.log.join('\n'))}</pre>
 <button onclick="download(getRun(${id}),'评测记录')">导出 JSON</button> <button onclick="fileOut('日志.txt',getRun(${id}).log.join(String.fromCharCode(10)))">导出日志</button> <button class="primary" onclick="const j=getRun(${id});j.name=val('rename')||j.name;j.tag=val('tagName');save();modal.close();render()">保存</button>
 <button onclick="removeRun(${id})" ${s.runs.length<=2?'disabled':''}>删除示例记录</button>`)
}
