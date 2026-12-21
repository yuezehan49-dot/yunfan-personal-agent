function initV3(){
 if(!s.models){
 s.models=['云帆 2.0','云帆 2.1'].map((name,i)=>({name,id:'yunfan:v'+(i+1),on:true,temp:.3}))
 s.prompts=[{name:'基础版',body:'根据公司制度回答。\n{{question}}',on:true},{name:'核验版',body:'先确认权限、保留已知信息。\n{{question}}',on:true}]
 s.skip=[];initRules();s.workspace='云帆 Work';s.cache=false
 }
 initSeed()
 columnsIds=s.selection?.filter(id=>getRun(id))||[]
 if(!columnsIds.length)columnsIds=s.runs.filter(j=>j.batch===s.runs[0].batch).reverse().map(j=>j.id)
 if(s.pending){job=s.pending;job.paused=true;job.busy=true;rv=job.rv;scope=job.scope;size=job.size;group=job.group;pct=job.pct;parallel=job.parallel;delay=job.delay;k=job.k;tab=2}
}
function combos(){
 return s.models.flatMap((m,i)=>s.prompts.map((p,n)=>({name:m.name+' · '+p.name,model:m.name,provider:m.id,config:m,template:p.name,prompt:[p.prefix,p.body,p.suffix].filter(Boolean).join('\n'),demo:m.demo??i*2+n,key:i+'-'+n,on:m.on&&p.on&&!s.skip.includes(i+'-'+n)})))
}
function toggleCombo(key,on){s.skip=on?s.skip.filter(k=>k!==key):[...s.skip,key];save();render()}
function toggleAxis(axis,i,on){s[axis][i].on=on;if(on)s.skip=s.skip.filter(x=>Number(x.split('-')[axis==='models'?0:1])!==i);save();render()}
function comboPanel(){
 return `<div class="row gap"><h3>模型 × 提示词</h3><span class="chip">已选 ${active().length} 个组合</span><button class="link right" onclick="s.skip=[];[...s.models,...s.prompts].forEach(x=>x.on=true);save();render()">全选组合</button><button class="link" onclick="clearCombos()">清空组合</button><button onclick="planBox()">预览组合与试跑题</button><button class="link" onclick="assetBox('models')">＋ 模型</button><button class="link" onclick="assetBox('prompts')">＋ 提示词</button></div>
 <div class="scroll"><table class="combo"><tr><th>勾选整行或整列</th>${s.prompts.map((p,n)=>`<th><input type="checkbox" ${p.on?'checked':''} onchange="toggleAxis('prompts',${n},this.checked)"><button class="link" onclick="assetBox('prompts',${n})">${h(p.name)}</button></th>`).join('')}</tr>
 ${s.models.map((m,i)=>`<tr><td><input type="checkbox" ${m.on?'checked':''} onchange="toggleAxis('models',${i},this.checked)"><button class="link" onclick="assetBox('models',${i})">${h(m.name)}</button></td>${s.prompts.map((p,n)=>`<td><label><input type="checkbox" ${m.on&&p.on?'':'disabled'} ${m.on&&p.on&&!s.skip.includes(i+'-'+n)?'checked':''} onchange="toggleCombo('${i}-${n}',this.checked)"> ${h(m.name)} × ${h(p.name)}</label></td>`).join('')}</tr>`).join('')}</table></div>`
}
function assets(){
 return `<div class="row"><h1>模型与提示词</h1><button class="right" onclick="configBox()">导入 / 导出 YAML</button><button class="primary" onclick="go(2)">执行组合 →</button></div>
 <p>已选 ${active().length} 个组合 · 勾选模型和提示词后，可在执行页单独调整每个组合。</p><div class="assetShelf">${['models','prompts'].map((key,n)=>`<section><div class="row"><h2>${n?'提示词模板':'模型提供方'}</h2><button class="right" onclick="assetBox('${key}')">＋ 新增</button></div>
 ${s[key].map((x,i)=>`<article><div class="row"><input type="checkbox" aria-label="选择 ${h(x.name)}" ${x.on?'checked':''} ${job?.busy?'disabled':''} onchange="toggleAxis('${key}',${i},this.checked)"><b>${h(x.name)}</b><button class="link right" onclick="assetBox('${key}',${i})">编辑</button><button class="link" onclick="assetBox('${key}',${i},true)">复制</button><button class="link" onclick="removeAsset('${key}',${i})">移除</button></div><pre>${h(n?x.body:x.id)}</pre>
 <details><summary>关联记录与表现</summary>${s.runs.filter(j=>n?j.plan.template===x.name:j.plan.provider===x.id).map(j=>`<p>${h(j.name)} · ${ratio(j.rows)} <button class="link" onclick="reportId=${j.id};go(3)">报告 →</button></p>`).join('')||'暂无记录'}</details></article>`).join('')}</section>`).join('')}</div>`
}
function removeAsset(axis,i){if(job?.busy)return toast('运行中');if(s[axis].length<2)return toast('至少保留一个选项');s.skip=shiftSkips(axis,i);s[axis].splice(i,1);save();render()}
function assetBox(axis,i=-1,copy=false){
 if(job?.busy)return toast('任务进行中')
 const m=axis==='models',a=s[axis][i]||{}
 openBox(m?'模型连接设置':'提示词编辑器',`<label>名称</label><input class="wide" id="an" value="${h(a.name)+(copy?' 副本':'')}">${m?`<label>Provider ID 或 HTTP 地址</label><input class="wide" id="aid" value="${h(a.id)}"><label>温度</label><input id="temp" type="number" step=".1" value="${a.temp??.3}"><label>环境变量名（不填写实际密钥）</label><input id="env" value="${h(a.env||'MODEL_KEY')}"><label>从 Postman Collection 读取首个请求地址</label><input type="file" accept=".json" onchange="postman(this)"><p id="conn"></p><button onclick="$('conn').textContent=val('aid')?'模拟连接通过，未访问地址':'缺少模型标识'">模拟连接</button>`:`<label>前缀</label><input class="wide" id="prefix" value="${h(a.prefix)}"><label>模板</label><textarea rows="4" id="bodyText">${h(a.body||'{{question}}')}</textarea><label>后缀</label><input class="wide" id="suffix" value="${h(a.suffix)}"><button onclick="$('bodyText').value+=' 请先核验权限，并列出尚缺信息。'">添加优化建议</button><button onclick="$('preview').textContent=interpolate([val('prefix'),val('bodyText'),val('suffix')].join(' '),latest().cases[0])">预览变量</button><pre id="preview"></pre>`}
 <button class="primary gap" onclick="saveAsset('${axis}',${copy?-1:i})">保存并选用</button>`)
}
async function postman(el){try{let x=JSON.parse(await el.files[0].text());while(x.item)x=x.item[0];$('aid').value=(x.request.url.raw||x.request.url).split('?')[0]}catch{alert('无法读取请求地址')}}
function saveAsset(axis,i){
 const a={...(i>=0?s[axis][i]:{}),name:val('an'),on:true,...(axis==='models'?{id:val('aid'),temp:+val('temp'),env:val('env')}:{body:val('bodyText'),prefix:val('prefix'),suffix:val('suffix')})}
 if(!a.name||!(a.id||a.body)||s[axis].some((x,n)=>n!==i&&x.name===a.name))return alert('请填写唯一名称和内容')
 s[axis][i<0?s[axis].length:i]=a;save();modal.close();render()
}
function interpolate(text,c){return text.replace(/\{\{\s*([\w\u4e00-\u9fff]+)\s*\}\}/g,(raw,key)=>({question:c.q,rule:c.rule,...c.vars})[key]??raw)}
function normalize(x){
 const type=x.type.replace(/^not-/,'')
 if(!types.includes(type))throw Error('不支持的类型 '+type)
 const a={...newRule(type),...x,type,neg:x.neg??x.type.startsWith('not-'),value:Array.isArray(x.value)?x.value.join(','):typeof x.value==='object'?JSON.stringify(x.value):String(x.value??'')}
 if(typeof a.metric!=='string'||typeof a.weight!=='number'||a.weight<0||typeof a.threshold!=='number'||a.threshold<0||a.scope&&!s.versions.some(v=>v.cases.some(c=>c.id===a.scope)))throw Error('断言参数不正确')
 if(type==='assert-set')a.assert=x.assert.map(normalize)
 return a
}
function applyConfig(){
 if(job?.busy)return alert('运行中')
 try{
 const c=jsyaml.load(val('yamlText')),u=parseGrid(c),o=c.evaluateOptions||{}
 const models=u.models,prompts=u.prompts
 const rules=(u?.rules||c.defaultTest?.assert||s.rules).map(x=>checkRule(normalize(x)))
 const nums=[o.repeat??k,o.maxConcurrency??parallel,o.delay??delay],t=c.defaultTest?.threshold??.8
 if(!models.length||!prompts.length||!models.every(m=>typeof m.id==='string'&&typeof m.name==='string'&&m.name.trim()&&m.id.trim()&&(m.temp==null||Number.isFinite(m.temp)))||!prompts.every(p=>typeof p.body==='string'&&typeof p.name==='string'&&p.body.trim()&&p.name.trim())||!nums.every((n,i)=>Number.isInteger(n)&&n>=[1,1,0][i]&&n<=[10,8,3000][i])||typeof t!=='number'||t<0||t>1||!Array.isArray(u?.skip||[]))throw Error('请检查模型、模板和运行参数')
 if((u.skip||[]).some(x=>typeof x!=='string'||!/^\d+-\d+$/.test(x)))throw Error('组合坐标无效')
 Object.assign(s,{models,prompts,rules,skip:u?.skip||[],threshold:t,titleRun:String(c.description||s.titleRun)})
 ;[k,parallel,delay]=nums;save();modal.close();go(2)
 }catch(e){alert(e.message)}
}
