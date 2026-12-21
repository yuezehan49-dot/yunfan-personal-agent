function agents(){
 return `<div class="row"><h1>Agent 接入中心</h1><button class="right" onclick="offlineBox()">导入离线结果</button><button class="primary" onclick="connectBox()">＋ 接入 Agent</button></div>
 <p>选择多个 Agent 后，进入执行页选择提示词组合。只在本机配置，未连接的接口不会发送数据。</p>
 <section><h2>评测对象</h2>${s.models.map((m,i)=>`<article class="row"><input type="checkbox" ${m.on?'checked':''} onchange="toggleAxis('models',${i},this.checked)"><div><b>${h(m.name)}</b><br><small>${h(m.protocol||'内置演示')} · ${h(m.owner||'本机')}</small></div><span class="chip right ${m.protocol&&!m.records?'amber':'gray'}">${m.records?m.records.length+' 条离线记录':m.protocol?'未连接':'模拟'}</span><button class="link" onclick="${m.protocol&&!m.records?'connectBox('+i+')':'assetBox(&quot;models&quot;,'+i+')'}">配置</button></article>`).join('')}<button class="primary gap" onclick="go(2)">同题评测 →</button></section>
 <section><h2>离线交接</h2><p>模板包含当前用例版本、题面、判据、提示词和轮次。让同事补齐回答与证据后导入。缺记录、版本或规则不一致均标记待核。</p><button onclick="exportTemplate()">下载当前执行计划模板</button></section>`
}
function connectBox(i=-1){if(job?.busy)return toast('执行中，配置已锁定')
 const a=s.models[i]||{}
 openBox('接入向导 · 1 / 2',`<label>接口类型</label><select id="protocol">${['HTTP','OpenAI 兼容','Promptfoo Provider'].map(x=>`<option ${a.protocol===x?'selected':''}>${x}</option>`).join('')}</select>
 <label>Agent 名称</label><input id="agent" value="${h(a.name)}"><label>负责人</label><input id="owner" value="${h(a.owner)}"><label>接口地址或 Provider ID</label><input id="endpoint" class="wide" value="${h(a.id)}"><label>环境变量名 · 不要填写实际凭据</label><input id="env" value="${h(a.env||'AGENT_KEY')}">
 <label>回答字段路径</label><input id="field" value="${h(a.field||'choices.0.message.content')}"><button class="primary right" onclick="connectionPreview(${i})">检查映射 →</button><div id="mapping"></div>`)
}
let candidate
function connectionPreview(i){
 const a={protocol:val('protocol'),name:val('agent'),owner:val('owner'),id:val('endpoint'),env:val('env'),field:val('field'),on:true,temp:.3}
 if(!a.name||!a.owner||!a.field||!a.id||!/^\w+$/.test(a.env)||a.protocol!=='Promptfoo Provider'&&!/^https?:\/\//.test(a.id))return alert('请检查名称、负责人、连接地址、环境变量和回答路径')
 candidate=a
 $('mapping').innerHTML=`<div class="note">2 / 2 · 仅预览映射，不调用接口</div><textarea id="responseExample">{"choices":[{"message":{"content":"示例回复"}}]}</textarea><button onclick="checkMapping(${i})">解析并保存配置</button>`
}
function checkMapping(i){
 try{const output=candidate.field.split('.').reduce((o,key)=>o[key],JSON.parse(val('responseExample')))
 if(typeof output!=='string')throw Error('找不到文本字段')
 if(!confirm('解析结果 · '+output+'\n保存未连接的配置？'))return
 s.models[i<0?s.models.length:i]=candidate;save();modal.close();render()
 }catch(e){alert(e.message)}
}
function fingerprint(c,rules=s.rules,threshold=s.threshold){return JSON.stringify([c.q,c.rule,c.checks,c.vars,threshold,rules.filter(a=>a.on&&(!a.scope||a.scope===c.id))])}
function expected(c,rules=s.rules){
 const items=c.checks?.length?c.checks.map(a=>({metric:a.text,judge:({LLM:'模型',规则:'规则',人工:'复核'})[a.judge],hard:a.hard,weight:1})):rules.filter(a=>a.on&&(!a.scope||a.scope===c.id)).map(a=>({metric:a.metric,judge:judgeOf(a)==='模型'?'模型':localTypes.includes(a.type)?'规则':'复核',hard:a.hard,weight:a.weight}))
 return items.map(a=>({...a,pass:null,msg:''}))
}
function exportTemplate(){
 const rows=[]
 for(const p of s.prompts.filter(x=>x.on))for(const c of batch())for(let i=1;i<=k;i++)rows.push({id:c.id,version:s.versions[rv].name,question:c.q,rule:c.rule,criteria:fingerprint(c),prompt:[p.prefix,p.body,p.suffix].filter(Boolean).join('\n'),round:i,output:'',session:'',tools:[],ms:null,tokens:null,cost:null,parts:expected(c)})
 if(!rows.length)return toast('请先选中用例和提示词')
 download(rows,'Agent离线结果模板')
}
function offlineBox(){
 openBox('导入同事的离线结果',`<label>Agent 名称</label><input id="agent"><label>负责人</label><input id="owner"><label>上传已填写的模板</label><input type="file" accept=".json" onchange="this.files[0].text().then(x=>$('records').value=x)"><textarea id="records" rows="6"></textarea><p>每条 parts 包含 metric、judge（模型、规则或复核）、pass（布尔值）、msg。未提供判分项的记录只展示回答。</p><button class="primary" onclick="importAgent()">校验并导入</button>`)
}
function importAgent(){
 try{
 const records=JSON.parse(val('records')),seen=new Set()
 if(!val('agent')||!val('owner')||!Array.isArray(records)||!records.length)throw Error('请填写名称、负责人和结果')
 for(const r of records){
 const key=JSON.stringify([r.id,r.version,r.round,r.prompt])
 if(seen.has(key)||!r.id||typeof r.output!=='string'||!Number.isInteger(r.round)||r.round<1||!Array.isArray(r.parts)||!r.parts.every(p=>['模型','规则','复核'].includes(p.judge)&&(p.pass===null||typeof p.pass==='boolean')&&typeof p.metric==='string'&&typeof p.msg==='string')||![r.ms,r.tokens,r.cost].every(x=>x==null||typeof x==='number'&&x>=0))throw Error('记录重复或格式有误 · '+r.id)
 seen.add(key)
 }
 if(job?.busy)throw Error('请等待执行完成');s.models.push({name:val('agent'),id:'offline-'+Date.now(),owner:val('owner'),protocol:'离线导入',on:true,records})
 save();modal.close();render()
 }catch(e){alert(e.message)}
}
function evidenceRow(j,c,index,round){
 const m=j.plan.config
 const match=m.records?.find(r=>r.id===c.id&&r.round===round&&r.version===j.version&&r.prompt===j.plan.prompt&&r.criteria===fingerprint(c,j.rules,j.threshold)&&r.question===c.q&&r.rule===c.rule)
 const items=expected(c,j.rules)
 const parts=(match?.parts||[]).map(p=>({metric:p.metric,judge:p.judge,pass:p.pass,msg:p.msg,score:Number(p.pass),hard:!!p.hard}))
 const pending=!match?.output?.trim()||!items.length||items.length!==parts.length||items.some((a,i)=>a.metric!==parts[i]?.metric||a.judge!==parts[i]?.judge||parts[i]?.pass==null||!parts[i].msg.trim())
 const score=pending?null:items.reduce((n,p,i)=>n+p.weight*parts[i].score,0)/items.reduce((n,p)=>n+p.weight,0)
 const ok=!pending&&score>=j.threshold&&items.every((p,i)=>!p.hard||parts[i].pass)
 const msg=pending?m.records?'缺少匹配的回答或逐项判分':m.protocol?'接口尚未连接':'新增或修订用例，需新证据':ok?'离线判分通过':parts.filter(p=>!p.pass).map(p=>p.metric).join('、')
 const r={id:c.id,index,round,output:match?.output||'',parts,session:match?.session,tools:Array.isArray(match?.tools)?match.tools:[],ms:match?.ms??null,tokens:match?.tokens??null,cost:match?.cost??null,pending,ok,error:false,score,msg}
 j.rows.push(r);j.log.push(stamp()+' · '+c.id+' #'+round+' · '+j.plan.name+' · '+msg)
 return r
}
