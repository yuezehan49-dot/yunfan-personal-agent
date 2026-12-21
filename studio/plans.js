let trialIds=[]
function trialCases(){
 const cases=batch(),n=Math.min(size,cases.length)
 return [...cases.filter(c=>trialIds.includes(c.id)),...cases.filter(c=>!trialIds.includes(c.id))].slice(0,n)
}
function planBox(){
 if(!active().length||!batch().length)return toast('请先选择组合和用例')
 openBox('组合预览与试跑范围',`<p>按已选版本渲染每个组合。当前使用本机回放，模板和参数不会发送给外部模型。</p>
 <h3>试跑 ${trialCases().length} 题 · 每题每方案 1 轮</h3>
 <div class="trialPicker">${batch().map((c,i)=>`<label><input name="trialPick" type="checkbox" value="${i}" ${trialCases().includes(c)?'checked':''}> ${h(c.id)} · ${h(c.name)}</label>`).join('')}</div>
 <div class="row gap"><h3>预览输入</h3><select id="previewCase" onchange="drawPlan()">${options(batch().map(c=>c.id+' · '+c.name),batch().indexOf(trialCases()[0]))}</select></div>
 <div id="planPreview"></div><div class="actions"><button onclick="selectTrials(false)">保存试跑范围</button><button class="primary right" onclick="selectTrials(true)">开始试跑</button></div>`)
 drawPlan()
}
function drawPlan(){
 const c=batch()[+$('previewCase').value]
 $('planPreview').innerHTML=active().map(p=>`<article><b>${h(p.name)}</b><p>${h(p.provider)} · 温度 ${p.config.temp??'默认'} · ${p.config.protocol?'离线证据':'模拟'}</p><pre>${h(interpolate(p.prompt,c))}</pre></article>`).join('')
}
function selectTrials(start){
 const ids=[...modal.querySelectorAll('input[name=trialPick]:checked')].map(e=>batch()[+e.value].id)
 if(ids.length!==trialCases().length)return alert('请选择 '+trialCases().length+' 题，或在执行页调整试跑题数')
 trialIds=ids;modal.close();render();if(start)launch(true)
}
function missingVars(){
 const missing=new Set()
 for(const p of active())for(const c of batch()){
 for(const m of p.prompt.matchAll(/\{\{\s*([\w\u4e00-\u9fff]+)\s*\}\}/g)){
 if(!['question','rule'].includes(m[1])&&!Object.hasOwn(c.vars||{},m[1]))missing.add(c.id+' · '+m[1])
 }}
 return [...missing]
}
function clearCombos(){s.skip=combos().map(x=>x.key);save();render()}
function shiftSkips(axis,index){
 const pos=axis==='models'?0:1
 return s.skip.flatMap(key=>{const ids=key.split('-').map(Number);if(ids[pos]===index)return [];if(ids[pos]>index)ids[pos]--;return [ids.join('-')]})
}
function nativeRule(r){
 const out={type:(r.neg?'not-':'')+r.type,weight:r.weight,metric:r.metric}
 if(r.type==='assert-set')out.assert=r.assert.filter(a=>a.on!==false).map(nativeRule)
 else if(r.type==='word-count')out.value=r.value?JSON.parse(r.value):{max:r.threshold}
 else if(r.value!==''&&r.value!=null)out.value=['max-score','is-json','contains-json'].includes(r.type)?JSON.parse(r.value):/^i?contains-(any|all)$/.test(r.type)?r.value.split(/[,，\n]/).map(x=>x.trim()):r.value
 if(!localTypes.includes(r.type)||['assert-set','latency','cost','levenshtein'].includes(r.type))out.threshold=r.threshold
 if(r.provider&&r.provider!=='模拟裁判')out.provider=r.provider
 if(r.config&&Object.keys(r.config).length)out.config=r.config
 return out
}
function planYaml(extended){
 const picked=new Set(active().map(p=>p.key))
 const providers=s.models.map((m,i)=>({id:m.id,label:m.name,config:{...m.config,...(m.temp!=null?{temperature:m.temp}:{})},prompts:s.prompts.filter((p,n)=>picked.has(i+'-'+n)).map(p=>p.name)})).filter(m=>m.prompts.length)
 const prompts=s.prompts.filter(p=>providers.some(m=>m.prompts.includes(p.name))).map(p=>({label:p.name,raw:[p.prefix,p.body,p.suffix].filter(Boolean).join('\n')}))
 const cfg={description:s.titleRun,providers,prompts,defaultTest:{assert:s.rules.filter(a=>!a.scope&&a.on).map(nativeRule),threshold:s.threshold},evaluateOptions:{repeat:k,maxConcurrency:parallel,delay}}
 if(extended)cfg.yunfan={models:s.models,prompts:s.prompts,rules:s.rules,skip:s.skip}
 return cfg
}
function parseGrid(c){
 if(c.yunfan)return c.yunfan
 if(!Array.isArray(c.prompts)||!Array.isArray(c.providers))throw Error('请提供 prompts 和 providers 数组')
 const prompts=c.prompts.map((p,i)=>({name:p.label||'模板 '+(i+1),body:typeof p==='string'?p:p.raw,on:true}))
 if(new Set(prompts.map(p=>p.name)).size!==prompts.length)throw Error('提示词标签重复')
 const skip=[]
 const models=c.providers.map((p,i)=>{
 const id=typeof p==='string'?p:p.id
 if(p.prompts!=null){
 if(!Array.isArray(p.prompts)||p.prompts.some(label=>!prompts.some(t=>t.name===label)))throw Error('模型的 prompts 必须引用存在的提示词标签')
 prompts.forEach((t,n)=>{if(!p.prompts.includes(t.name))skip.push(i+'-'+n)})
 }
 return {id,name:p.label||id,on:true,config:p.config,temp:p.config?.temperature}
 })
 return {models,prompts,skip}
}
function configBox(){
 openBox('YAML 配置',`<p>支持模型、温度、提示词标签与限定组合、默认断言和运行参数。用例单独管理。云帆版优先读取 yunfan 字段，原生字段版不含停用项、逐题范围和必过标记。请勿粘贴密钥。</p>
 <div class="row"><button onclick="loadYaml(true)">载入云帆版</button><button onclick="loadYaml(false)">载入原生字段版</button></div><textarea class="gap" id="yamlText" rows="16"></textarea><input type="file" onchange="this.files[0].text().then(t=>$('yamlText').value=t)"><button onclick="fileOut('云帆.yaml',val('yamlText'))">导出</button><button class="primary" onclick="applyConfig()">应用</button>`)
 loadYaml(true)
}
function loadYaml(ext){$('yamlText').value=jsyaml.dump(planYaml(ext),{noRefs:true})}
