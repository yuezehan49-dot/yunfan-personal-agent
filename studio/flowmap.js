let pickedNode=null
const nodes=c=>c.flow.split('→').map(t=>t.trim()).filter(Boolean)
const graphId=c=>c.graph??=s.title+'|'+c.id
function links(c,node){
 const included=x=>x.nodes?.includes(node)
 const drafts=(c.items||[]).filter(x=>included(x)&&!x.defer)
 const bank=latest().cases.filter(x=>x.graph===graphId(c)&&included(x))
 return {drafts,bank,total:drafts.length+bank.length}
}
function changeFlow(i,value){
 const c=s.sc[i];c.flow=value
 for(const x of c.items||[])x.nodes=(x.nodes||[]).filter(t=>nodes(c).includes(t))
 save();render()
}
function adjustNode(i,n,d){
 const ns=nodes(s.sc[i])
 if(d===0){if(ns.length<=2)return toast('请保留至少两个步骤');ns.splice(n,1)}
 else if(d===2){const name=prompt('新增节点名称');if(!name?.trim()||ns.includes(name.trim()))return;ns.splice(n+1,0,name.trim())}
 else ns.splice(n+d,0,...ns.splice(n,1))
 changeFlow(i,ns.join(' → '))
}
function nodeControls(c,i){return nodes(c).map((t,n,a)=>`<div class="row editNode"><span>${n+1} · ${h(t)}</span><button class="link right" ${n?'':'disabled'} onclick="adjustNode(${i},${n},-1)">↑</button><button class="link" ${n<a.length-1?'':'disabled'} onclick="adjustNode(${i},${n},1)">↓</button><button class="link" onclick="adjustNode(${i},${n},2)">新增</button><button class="link" onclick="adjustNode(${i},${n},0)">移除</button></div>`).join('')}
function splitRules(text){return String(text).split(/[。；\n]/).map(x=>x.trim()).filter(Boolean).map(text=>({text,judge:'LLM',hard:false}))}
function caseChecks(x,path){
 return `<label>独立判分项 · 请逐项确认裁判</label>${x.checks.map((a,k)=>`<div class="checkItem"><div class="row"><select onchange="${path}.checks[${k}].judge=this.value;save()">${['LLM','规则','人工'].map(t=>`<option ${t===a.judge?'selected':''}>${t}</option>`).join('')}</select><label><input type="checkbox" ${a.hard?'checked':''} onchange="${path}.checks[${k}].hard=this.checked;save()"> 必过</label><button class="link right" onclick="removeCheck(${path},${k})">移除</button></div><textarea rows="2" oninput="${path}.checks[${k}].text=this.value;save()">${h(a.text)}</textarea></div>`).join('')}<button class="link" onclick="removeCheck(${path},-1)">＋ 添加判分项</button>`
}
function removeCheck(x,k){
 if(k<0)x.checks.push({text:'',judge:'规则',hard:false})
 else x.checks.splice(k,1)
 if(x===stepDraft){$('stepChecks').innerHTML=caseChecks(x,'stepDraft');return}
 if(x===editing){$('checkForm').innerHTML=caseChecks(x,'editing');return}
 save();render()
}
function deferCase(i,j,on){const x=s.sc[i].items[j];x.defer=on;if(on)x.sets=[];save();render()}
function bulkSets(){
 const k=val('bulk')
 if(!k)return toast('请选择目标集')
 for(const c of s.sc.filter(c=>c.on))for(const x of c.items)if(!x.defer)x.sets=[...new Set([...x.sets,k])]
 save();render()
}
