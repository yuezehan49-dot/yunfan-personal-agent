const steps=['确认场景','设计流程','拆解用例','确认入集']
function design(){
 const n=s.step,selected=s.sc.filter(c=>c.on)
 const intro=['哪些是这次要覆盖的核心场景？','每条流程应该怎样走？','这些用例能验证流程吗？','哪些用例要收入哪个评测集？']
 const hints=['请勾选本次范围，也可以补充场景或修改建议。','用 → 分隔步骤。同名节点会合并，重复写入已有节点名即可形成回路。','逐条核对用户输入和判定标准。可为同一流程新增多条用例。','可多选评测集。未指定归属的用例保留在设计草稿中。']
 return `<div class="row"><h1>评测设计</h1><span class="chip gray">草稿</span><button class="right" onclick="editPrd()">编辑 PRD</button><button class="primary" onclick="newPrd()">＋ 新建设计</button></div>
 <div class="steps">${steps.map((x,i)=>`${i?'<i></i>':''}<div class="step ${i===n?'active':i<n?'done':''}"><b>${i<n?'✓':i+1}</b>${x}</div>`).join('')}</div>
 ${n?mapView():'<button class="link" onclick="go(13)">预览完整业务流程 →</button>'}
 <div class="grid gap"><div><section class="brief"><div class="row"><span class="chip">PRD</span><small>需求原文</small></div><h2 class="gap">${h(s.title)}</h2><pre class="source">${h(s.prd)}</pre></section>
 <section><h3>历史问题对照</h3>${s.sc.some(c=>c.risk)?'<p>根据年假申请示例关联</p>':'<p>尚未关联历史问题</p>'}${s.sc.filter(c=>c.risk).map(c=>`<details><summary><span class="blue">${h(c.risk)}</span>　${h(c.name)}</summary>${h(c.rule)}</details>`).join('')}</section></div>
 <section><div class="row"><h2>${intro[n]}</h2>${n===0?'<button class="link right" onclick="sceneBox(-1)">＋ 添加场景</button>':''}</div><p>${hints[n]}</p>${n===3?`<select id="bulk"><option value="">批量加入…</option>${sets.map(t=>'<option>'+t+'</option>').join('')}</select><button onclick="bulkSets()">应用到未暂缓的题</button>`:''}
 ${n===0?s.sc.map((c,i)=>`<article class="${c.on?'checked':''}"><div class="row"><input aria-label="${h(c.name)}" type="checkbox" ${c.on?'checked':''} onchange="s.sc[${i}].on=this.checked;save();render()"><small class="sceneIndex">${String(i+1).padStart(2,"0")}</small><h3>${h(c.name)}</h3><button class="link right" onclick="sceneBox(${i})">编辑</button></div><p style="margin-left:36px">${h(c.desc)} ${c.risk?`<span class="chip amber">关联 ${c.risk}</span>`:''}</p></article>`).join(''):selected.map(c=>{
 const i=s.sc.indexOf(c)
 return `<article><div class="row"><h3>${h(c.name)}</h3>${n===2?`<button class="link right" onclick="extra(${i})">＋ 新增用例</button>`:''}</div>
 <div class="flow" id="flow${i}">${flow(c.flow)}</div>
 ${n===1?`<textarea rows="2" aria-label="操作流程" onchange="changeFlow(${i},this.value)">${h(c.flow)}</textarea>${nodeControls(c,i)}`:c.items.map((x,j)=>`<div class="line"></div><b id="case${x.id}" class="blue">${x.id}</b> ${n===2?`<label>用户输入</label><textarea rows="2" oninput="s.sc[${i}].items[${j}].q=this.value;save()">${h(x.q)}</textarea>${caseChecks(x,'s.sc['+i+'].items['+j+']')}<p>关联步骤 · ${h(x.nodes?.join('、')||'未关联，请点击图中节点')}</p>${j?`<button class="link" onclick="s.sc[${i}].items.splice(${j},1);save();render()">移除补充用例</button>`:''}`:`${h(x.q)}<p>${h(x.rule)}</p><label><input type="checkbox" ${x.defer?'checked':''} onchange="deferCase(${i},${j},this.checked)"> 暂不入库</label>${x.defer?'':setBoxes(x.sets,'assign('+i+','+j+',INDEX,this.checked)')}`}`).join('')}</article>`
 }).join('')}
 ${n===3?`<div class="note">从 ${latest().name} 创建 v1.${s.versions.length-1}。黄金集用于核心回归，必过集用于放行检查，错题集保存曾经失败的问题，挑战集用于探索边界。</div>`:''}</section></div>
 <div class="actions">${n?'<button onclick="s.step--;save();go(0)">← 上一步</button>':''}<span class="muted">已选 ${selected.length} 个场景 ${n===3?' · 计划入集 '+pending().length+' 题':''}</span><button class="primary right" onclick="nextStep()">${['确认场景，设计流程 →','确认流程，拆解用例 →','确认用例，选择评测集 →','预览入集变更 →'][n]}</button></div>`
}
function flow(t){return t.split('→').map(v=>`<span>${h(v)}</span>`).join(' → ')}
function extra(i){s.sc[i].items.push({id:'N'+String(++s.serial).padStart(2,'0'),q:'',rule:'',sets:[],checks:[],nodes:[]});save();render()}
function pending(){return s.sc.filter(c=>c.on).flatMap(c=>c.items.filter(x=>x.sets.length).map(x=>({...x,graph:graphId(c),flow:c.flow,name:c.name,source:s.title,risk:c.risk})))}
function assign(i,j,k,on){const x=s.sc[i].items[j];x.sets=on?[...x.sets,sets[k]]:x.sets.filter(t=>t!==sets[k]);save();render()}
function nextStep(){
 const a=s.sc.filter(c=>c.on)
 if(!a.length)return toast('请先选择至少一个核心场景')
 if(s.step===1){
 if(a.some(c=>nodes(c).some((t,n,r)=>t===r[n-1])))return toast('请移除连续重复的步骤')
 if(a.some(c=>!c.flow.includes('→')||c.flow.split('→').some(t=>!t.trim())))return toast('请确认每条流程至少有两个有效步骤')
 for(const c of a)c.items??=[starter(c)]
 }
 if(s.step===2)for(const c of a)for(const x of c.items){
 if(!x.checks.length||x.checks.some(b=>!b.text.trim()))return toast('请补全每条判分规则')
 x.rule=x.checks.map(b=>b.judge+' · '+b.text).join('\n')
 }
 if(s.step===2&&a.some(c=>c.items.some(x=>!x.nodes.length)))return toast('请点击流程图节点关联尚未绑定的草稿')
 if(s.step===2&&a.some(c=>c.items.some(x=>!x.q.trim()||!x.rule.trim())))return toast('请补全输入和标准')
 if(s.step===3){
 if(a.some(c=>c.items.some(x=>!x.defer&&!x.sets.length)))return toast('请逐题选集或明确暂不入库')
 if(!pending().length)return toast('请先给要入库的用例指定评测集')
 return openBox('确认发布到 v1.'+(s.versions.length-1),pending().map(x=>`<article>${x.id}　${h(x.q)}<p>${badges(x.sets)}</p></article>`).join('')+'<p>仅发布以上用例，历史版本保留。</p><button class="primary" onclick="publish()">确认发布新版本</button>')
 }
 s.step++;save();go(0)
}
function publish(){
 const a=pending()
 commit([...latest().cases,...a],'从「'+s.title+'」入集 '+a.map(x=>x.id+' '+x.sets.join('/')).join('、'))
 for(const c of s.sc.filter(c=>c.on)){c.items=c.items.filter(x=>!x.sets.length);if(!c.items.length){c.on=false;c.published=true;delete c.items;c.id='N'+String(++s.serial).padStart(2,'0')}}
 s.step=0;save();modal.close();filter=-1;query='';go(1)
}
function sceneBox(i){
 const c=s.sc[i]
 openBox('核心场景',`<label>场景名</label><input class="wide" id="sn" value="${h(c?.name)}"><label>纳入范围和原因</label><textarea id="sd">${h(c?.desc)}</textarea><button class="primary gap" onclick="saveScene(${i})">保存场景</button>`)
}
function custom(name,desc){return {name,desc,id:'N'+String(++s.serial).padStart(2,'0'),flow:'用户提出需求 → '+name+' → 核对结果',q:'',rule:desc}}
function saveScene(i){
 if(!val('sn')||!val('sd'))return alert('请补全场景')
 if(i<0)s.sc.push(custom(val('sn'),val('sd')))
 else if(confirm('修改后将重新设计本场景的流程与用例，继续吗？'))s.sc[i]=custom(val('sn'),val('sd'));else return
 modal.close();save();render()
}
function newPrd(){editPrd(true)}
function editPrd(blank=false){
 openBox('需求文档',`<label>设计名称</label><input class="wide" id="pt" value="${blank?'':h(s.title)}"><label>PRD 正文</label><textarea rows="10" id="pp">${blank?'':h(s.prd)}</textarea><p>原型按空行分段，每段首行为场景名。替换后会重置当前设计草稿，已发布的版本保留。</p><button class="primary" onclick="replacePrd()">生成场景草稿</button>`)
}
function replacePrd(){
 if(!val('pt')||!val('pp'))return alert('请填写名称与正文')
 if(!confirm('确认替换当前设计草稿？'))return
 s.title=val('pt');s.prd=val('pp');s.step=0
 flowFilter=-1;s.sc=s.prd.split(/\n\s*\n/).map(t=>custom(t.split('\n')[0].slice(0,45),t))
 modal.close();save();go(0)
}
