const localTypes='contains icontains contains-all contains-any icontains-all icontains-any equals starts-with regex is-json contains-json is-xml latency cost word-count finish-reason levenshtein max-score assert-set'.split(' ')
const titles={'contains':'包含文本','icontains':'包含文本 · 忽略大小写','contains-all':'包含全部','contains-any':'包含任一','equals':'完全相等','starts-with':'开头匹配','regex':'正则匹配','is-json':'JSON 结构','contains-json':'包含 JSON','is-xml':'XML 结构',latency:'耗时上限 ms',cost:'成本上限 USD','word-count':'词数范围',levenshtein:'编辑距离','llm-rubric':'模型裁判','assert-set':'加权断言组',human:'人工评分','select-best':'择优','max-score':'最高分',similar:'语义相似',javascript:'脚本',python:'脚本',webhook:'外部回调','agent-rubric':'智能体裁判'}
const labelOf=t=>(titles[t]||'')+' '+t
function newRule(type='contains',value=''){return {type,value,metric:titles[type]||type,weight:1,threshold:type==='levenshtein'?5:type==='latency'?1400:type==='cost'?0.01:0.8,on:true,scope:'',neg:false,hard:false}}
function initRules(){
 s.rules=[{...newRule('llm-rubric','{{rule}}'),weight:4,metric:'业务正确性',provider:'模拟裁判'},{...newRule('contains','事由'),scope:'F01',hard:true,metric:'只追问缺失字段'},newRule('latency')]
}
function evalOne(a,o){
 const t=a.type,v=interpolate(String(a.value??''),o),x=o.output||''
 let pass=false,score,msg='',children
 try{
 if(t==='assert-set'){
 const g=scoreRules(a.assert,o,a.threshold)
 pass=g.ok;score=g.score;children=g.parts;msg='组内加权'
 }else if(/^i?contains(-all|-any)?$/.test(t)){
 const norm=str=>t.startsWith('i')?str.toLowerCase():str
 const list=t.includes('-')?v.split(/[,，\n]/).map(z=>z.trim()).filter(Boolean):[v]
 pass=!!list.length&&list[t.endsWith('any')?'some':'every'](z=>norm(x).includes(norm(z)))
 }else if(t==='equals')pass=x===v
 else if(t==='starts-with')pass=x.startsWith(v)
 else if(t==='regex')pass=new RegExp(v,'u').test(x)
 else if(t==='is-json'||t==='contains-json'){
 const data=JSON.parse(t==='is-json'?x:x.match(/\{[\s\S]*\}|\[[\s\S]*\]/)?.[0]||'')
 pass=true
 if(v){const validate=new Lib.Ajv({strict:false}).compile(JSON.parse(v));pass=validate(data);msg=pass?'结构符合要求':validate.errors[0].message}
 }else if(t==='is-xml')pass=!new DOMParser().parseFromString(x,'application/xml').querySelector('parsererror')
 else if(t==='finish-reason')pass=!!o.finish&&v.toLowerCase()===o.finish.toLowerCase()
 else if(t==='word-count'){
 const n=x.trim().split(/\s+/).filter(Boolean).length,b=wordLimits(v,a.threshold)
 pass=n>=(b.min??0)&&n<=(b.max??Infinity);msg=n+' 词 · 范围 '+(b.min??0)+'–'+(b.max??'不限')
 }else if(t==='levenshtein'){const d=distanceTo(x,v);pass=d<=a.threshold;msg='编辑距离 '+d+' / 上限 '+a.threshold}
 else if(t==='max-score')throw Error('请在多方案执行中比较同题得分')
 else if(['latency','cost'].includes(t)){
 const n=t==='latency'?o.ms:o.cost
 pass=n<=a.threshold;msg=n.toFixed(t==='cost'?6:0)+' / 上限 '+a.threshold
 }else{
 score=a.demoScore??o.demoScore??0.5;pass=score>=a.threshold;msg='模拟 · '+(o.reason||'按预设分数演示')+' · 阈值 '+a.threshold
 }
 if(a.neg){pass=!pass;if(score!==undefined)score=1-score}
 if(a.weight===0&&t!=='assert-set'){score=score??Number(pass);pass=true;msg='只记录指标 · '+(msg||score)}
 }catch(e){pass=false;msg='校验失败 · '+e.message}
 return {metric:a.metric,type:t,pass,score:score??Number(pass),weight:a.weight,hard:a.hard,msg:msg||(pass?'符合预期':'未满足条件')+(v?' · '+v:''),children}
}
function scoreRules(rules,o,threshold){
 const parts=rules.filter(a=>a.type!=='max-score'&&a.on!==false&&(!a.scope||a.scope===o.id)).map(a=>evalOne(a,o))
 return aggregate(parts,threshold)
}
function aggregate(parts,threshold){
 const score=parts.length&&parts.every(r=>r.weight===0)?1:+(parts.reduce((n,r)=>n+r.score*r.weight,0)/(parts.reduce((n,r)=>n+r.weight,0)||1)).toFixed(4)
 return {score,parts,ok:!!parts.length&&score>=threshold&&!parts.some(r=>r.hard&&!r.pass)}
}
function showParts(parts){return (parts||[]).map(r=>`<article><div class="row"><span class="chip ${r.pass?'green':'red'}">${r.pass?'通过':'未过'}</span><b>${h(r.metric)}</b> <small>${h(r.type)} · 权重 ${r.weight} ${r.hard?' · 必过':''}</small><b class="right">${r.score}</b></div><p>${h(r.msg)}</p>${showParts(r.children)}</article>`).join('')}
function rulesPage(){return `<div class="row"><h1>断言配置</h1><span class="chip">${types.length} 种类型与组合</span><button class="right" onclick="probe()">试判样例</button><button onclick="ruleBox(-1,false,'assert-set')">＋ 断言组</button><button class="primary" onclick="ruleBox(-1)">＋ 添加断言</button></div>
 <p>逐题按权重计算分数，低于整体阈值或任一必过项失败即未过。外部模型、脚本和工具仅模拟评分。</p>
 <section><div class="row"><h2>当前规则</h2><label class="right">整体通过阈值 <input type="number" style="width:90px" step=".05" value="${s.threshold}" onchange="s.threshold=Math.max(.01,Math.min(1,+this.value));save();render()"></label></div>
 ${ruleShelf()}
 <div class="actions"><small>修改只影响下一批评测，历史判分保留。</small><button class="right" onclick="configBox()">查看 YAML</button><button class="primary" onclick="go(2)">配置执行 →</button></div></section>`}
let draft
function ruleBox(i,copy=false,kind='contains'){
 draft=i<0?newRule(kind):clone(s.rules[i])
 openBox('断言编辑器',`<input class="wide" placeholder="搜索类型，如 JSON、包含、rubric" oninput="fillTypes(this.value)"><label>断言类型</label><select class="wide" id="rtype" onchange="draft=newRule(this.value);ruleFields()"></select><div id="fields"></div><div class="actions"><button onclick="testDraft()">试判</button><button class="primary right" onclick="saveRule(${copy?-1:i})">保存断言</button></div>`);fillTypes('');ruleFields()
}
function fillTypes(q){$('rtype').innerHTML=types.filter(t=>labelOf(t).toLowerCase().includes(q.toLowerCase())).map(t=>`<option value="${t}" ${draft.type===t?'selected':''}>${labelOf(t)} · ${localTypes.includes(t)?'本地':'模拟'}</option>`).join('');if($('rtype').value&&$('rtype').value!==draft.type)$('rtype').onchange();if(!$('rtype').value)$('fields').innerHTML='<p>没有匹配的类型</p>';else if(!$('metric'))ruleFields()}
function ruleFields(){
 const a=draft,t=a.type,sim=!localTypes.includes(t),group=t==='assert-set'
 $('fields').innerHTML=`<div class="row"><label>指标名称<br><input id="metric" value="${h(a.metric)}"></label><label>适用范围<br><select id="scope"><option value="">全部用例</option>${s.versions[rv].cases.map(c=>`<option value="${c.id}" ${a.scope===c.id?'selected':''}>${c.id} · ${h(c.name)}</option>`).join('')}</select></label></div>
 ${ruleHints[t]?`<p>${h(ruleHints[t])}</p>`:''}${group?groupEditor()+'<details><summary>高级 · 子断言 JSON</summary>':''}
 <label>${group?'子断言 JSON 数组':t==='max-score'?'聚合配置 JSON，如 {"method":"average","weights":{"contains":2}}':t.includes('json')?'JSON Schema（可选）':sim?'判分要求、参考答案或脚本（只保存）':'预期值（多项用逗号分隔）'}</label>
 <textarea id="expect" rows="3" ${group?`onchange="drawChildren()"`:""}>${h(group?JSON.stringify(a.assert||[newRule('contains','事由'),newRule('latency')],null,2):a.value)}</textarea>${group?"</details>":""}
 <div class="row"><label>权重（0 仅记录）<br><input id="weight" type="number" style="width:86px" value="${a.weight}"></label>${sim||group||['cost','latency','levenshtein'].includes(t)?`<label>阈值 / 上限<br><input type="number" step="any" style="width:100px" value="${a.threshold}" id="threshold"></label>`:''}
 <label><input type="checkbox" id="hard" ${a.hard?'checked':''}> 必过</label><label><input type="checkbox" id="neg" ${a.neg?'checked':''} ${types.indexOf(t)>=types.indexOf('select-best')?'disabled':''}> 反向</label></div>
 ${sim?`<div class="row"><label>裁判模型 / 工具名称<br><input id="judge" value="${h(a.provider||'模拟裁判')}"></label><label>指定模拟分数 0–1<br><input id="demo" type="number" step=".1" placeholder="沿用样例" value="${a.demoScore??''}"></label></div>`:''}
 <details><summary>高级参数</summary><label>配置 JSON · 只保存</label><textarea id="adv">${h(JSON.stringify(a.config||{}))}</textarea></details>
 <details id="scratch"><summary>试判输出</summary><textarea id="scratchText">已记录年假，请补充事由。</textarea><div id="scratchResult"></div></details>`
 if(group)drawChildren()
}
function readDraft(){
 if(!$('rtype').value)throw Error('请先选择断言类型')
 const a={...draft,metric:val('metric'),value:val('expect'),weight:+val('weight'),scope:val('scope'),hard:$('hard').checked,neg:$('neg').checked,config:JSON.parse(val('adv'))}
 if($('threshold'))a.threshold=+val('threshold')
 if($('judge')){a.provider=val('judge');a.demoScore=val('demo')===''?undefined:+val('demo')}
 if(a.type==='assert-set'){a.assert=JSON.parse(a.value);a.value='';if(!Array.isArray(a.assert)||!a.assert.length)throw Error('请填写子断言');a.assert=a.assert.map(r=>normalize(r))}
 if(!val('weight')||$('threshold')&&!val('threshold')||!a.metric||a.weight<0||a.threshold<0||a.demoScore>1||a.demoScore<0)throw Error('请检查名称、权重和阈值')
 
 if(/^(i?contains(-all|-any)?|regex|starts-with)$/.test(a.type)&&!a.value)throw Error('预期值不能为空')
 return checkRule(a)
}
function saveRule(i){try{s.rules[i<0?s.rules.length:i]=readDraft();ruleGroup=0;ruleQuery='';save();modal.close();render()}catch(e){alert(e.message)}}
function testDraft(){try{const a=readDraft();if(a.type==='max-score')return alert('请至少选择两个方案，在试跑中查看胜出列');$('scratch').open=true;$('scratchResult').innerHTML=showParts([evalOne(a,{output:val('scratchText'),ms:900,cost:.002,finish:'stop',demoScore:.9})]);$('scratch').scrollIntoView()}catch(e){alert(e.message)}}
function probe(){
 openBox('断言试判',`<select id="probeId" onchange="probeLoad()">${latest().cases.map(c=>`<option value="${c.id}">${c.id} · ${h(c.name)}</option>`).join('')}</select><textarea class="gap" id="probeText"></textarea><div class="row"><label>模拟耗时 ms <input type="number" style="width:94px" id="probeMs" value="920"></label><label>模拟裁判分 <input type="number" style="width:80px" id="probeScore" value="0.9" step=".1"></label><button class="primary right" onclick="probeRun()">重新试判</button></div><div id="probeResult"></div>`);probeLoad()
}
function probeLoad(){$('probeText').value=examples[val('probeId')]?.[1]||'';probeRun()}
function probeRun(){const c=latest().cases.find(c=>c.id===val('probeId')),g=scoreRules(s.rules,{...c,output:val('probeText'),finish:'stop',ms:+val('probeMs'),demoScore:Math.min(1,Math.max(0,+val('probeScore'))),cost:.002},s.threshold);$('probeResult').innerHTML=`<h2 class="gap">${g.ok?'通过':'未过'} · ${g.score} / 1</h2>${showParts(g.parts)}${s.rules.some(a=>a.on&&a.type==='max-score')?'<p>最高分在多列执行后计算，单条试判仅显示基础得分。</p>':''}`}
