function criteriaCard(x,state,ref){
 const rules=x.checks||splitRules(x.rule)
 return `<article class="criteria"><div class="row"><b>${h(x.id)}</b><span class="chip ${state==='入库'?'green':'gray'}">${state}</span>${x.sets?.length?badges(x.sets):''}</div><pre>${h(x.q)}</pre>
 ${rules.map((r,i)=>ref&&!ref.includes(i)?'':`<div class="criterion"><span class="chip ${r.judge==='规则'?'green':r.judge==='人工'?'amber':''}">${h(r.judge)}裁判</span><span>${h(r.text)} ${r.hard?'<b class="fail">必过</b>':''}</span></div>`).join('')||'<small>待补充标准</small>'}</article>`
}
function openStep(id){
 const v=diagram.vs[id]
 const archiveCase=v.old&&s.versions[0].cases.find(x=>x.id==='H-'+v.old)
 openBox(v.label,`<div class="row"><span class="chip gray">${v.owners.length} 条相关路径</span><button class="primary right" onclick="addStepCase(${id})">＋ 为此节点补题</button></div>
 <p>${h(v.desc||v.owners[0].desc)}</p>
 ${v.out.length?`<div class="row">${v.out.map(e=>`<button class="link" onclick="openStep(${e.b.id})">${h(e.label||'下一步')} → ${h(e.b.label)}</button>`).join('')}</div>`:''}
 <div class="line"></div><h3>覆盖用例 · 入库 ${v.bank} / 草稿 ${v.draft}</h3>
 ${v.rows.filter(r=>r.state!=='建议').map(r=>criteriaCard(r.x,r.state)).join('')||'<p>当前没有已入库用例或有效草稿。</p>'}
 ${v.rows.some(r=>r.state==='建议')?'<h3 class="gap">待确认建议</h3>':''}
 ${v.rows.filter(r=>r.state==='建议').map(r=>criteriaCard(r.x,'建议')).join('')}
 ${archiveCase?`<h3 class="gap">历史参考 · 仅展示相关判据</h3>${criteriaCard(archiveCase,'历史专项',v.rules)}`:''}
 <details><summary>关联已有草稿与场景</summary>${v.owners.map(c=>{
 const i=s.sc.indexOf(c)
 return `<p>${h(c.name)}</p>${(c.items||[]).map((x,j)=>`<label><input type="checkbox" ${x.nodes.includes(v.label)?'checked':''} ${x.defer?'disabled':''} onchange="linkStep(${id},${i},${j},this.checked)"> ${x.id}　${h(x.q)} ${x.defer?'暂缓':''}</label>`).join('')}
`
 }).join('')}</details>`)
 modal.scrollTop=0
}
function refreshStep(id){
 const x=$('sheet').parentNode.scrollLeft,y=$('sheet').parentNode.scrollTop
 render();$('sheet').parentNode.scrollLeft=x;$('sheet').parentNode.scrollTop=y
 openStep(id)
}
function linkStep(id,i,j,on){
 const x=s.sc[i].items[j],name=diagram.vs[id].label
 x.nodes=on?[...new Set([...x.nodes,name])]:x.nodes.filter(a=>a!==name)
 save();refreshStep(id)
}
let stepDraft
function addStepCase(id){
 const v=diagram.vs[id]
 stepDraft={checks:[check(v.desc||'','LLM')]}
 openBox('为「'+v.label+'」补题',`<label>所属场景</label><select class="wide" id="ownerScene">${v.owners.map(c=>`<option value="${s.sc.indexOf(c)}" ${s.sc[flowFilter]===c?'selected':''}>${h(c.name)}</option>`).join('')}</select>
 <label>用户输入或多轮对话</label><textarea id="stepInput" rows="3" placeholder="例如，第一轮缺事由，第二轮只补充事由"></textarea>
 <div id="stepChecks">${caseChecks(stepDraft,'stepDraft')}</div><p>保存后关联当前节点，保留为草稿。发布前仍需确认场景、流程、用例和归属。</p>
 <div class="row"><button onclick="openStep(${id})">取消</button><button class="primary right" onclick="saveStepCase(${id})">保存并关联节点</button></div>`)
 modal.scrollTop=0
}
function saveStepCase(id){
 const v=diagram.vs[id],c=s.sc[+val('ownerScene')],q=val('stepInput'),checks=stepDraft.checks
 if(!q||!checks.length||checks.some(r=>!r.text.trim()))return alert('请填写输入和至少一条完整标准')
 if(c.items?.some(x=>x.q===q))return alert('此场景已有相同草稿，请选择关联已有草稿')
 c.items??=[]
 c.items.push({id:'N'+String(++s.serial).padStart(2,'0'),q,rule:checks.map(r=>r.judge+' · '+r.text).join('\n'),nodes:[v.label],checks:clone(checks),sets:[]})
 if(s.step===3)s.step=2
 save();refreshStep(id)
}
