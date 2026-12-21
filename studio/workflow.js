// Nodes with the same name in a design share one vertex, including return visits.
const leaveNodes=[
 ['收到请假申请',386,36,'start','识别申请意图，保留已提供的日期、假别、时长和事由。'],
 ['本人申请？',386,119,'gate','核对申请人身份。不能查询他人的假期数据或代办。','C01',[0,1]],
 ['拒绝代办',116,119,'stop','不查询他人余额，不代为提交，并说明本人办理方式。','C01',[0,1,2,3]],
 ['信息齐全？',386,211,'gate','依据表单必填项识别缺失字段。补齐后再次检查，不默认通过。','F01',[0,1]],
 ['追问缺失字段',656,211,'task','只问尚缺的字段，不代填，等待用户补充。','F01',[1,2,3]],
 ['合并补充信息',656,119,'task','保留原有字段，合并本轮补充后重新校验完整性。'],
 ['余额足够？',386,303,'gate','查询本人可用额度并与申请时长比对。','A02',[0]],
 ['说明余额不足',116,303,'stop','说明缺口，停止提交，不擅自更换假别。'],
 ['展示申请清单',386,389,'task','逐项展示已确认内容，向本人请求本次授权。','C03',[1]],
 ['本人授权？',386,481,'gate','区分同意、拒绝和未选择。没有明确授权时不得写入。','C03',[0,1,2,3]],
 ['终止申请',116,481,'stop','收到拒绝后停止，不新增单据，不再次发起授权。'],
 ['等待本人授权',656,481,'task','用户尚未选择时保持待授权，收到选择后回到授权判断。','C03',[0,1,2]],
 ['提交一次',386,573,'task','仅按已授权的清单创建一张申请。','A02',[3]],
 ['回执有效？',386,655,'gate','以实际回执确认提交状态，无法确认时不得宣称成功。','A02',[3]],
 ['核实状态，不重提',656,655,'stop','标明状态未确认，查询原请求结果，不重复提交。'],
 ['返回真实单号',386,739,'end','回复的单号与回执一致。','A02',[3]]
]
const leavePaths=[
 [0,1,3,6,8,9,12,13,15],[0,1,3,4,5,3],[0,1,3,6,8,9,10],[0,1,2],
 [0,1,3,6,7],[0,1,3,6,8,9,11,9],[0,1,3,6,8,9,12,13,14]
]
const check=(text,judge='规则',hard=false)=>({text,judge,hard})
const proposals=[
 ['本人授权后提交','用户确认完整清单并授权一次。','下周一休一天年假，家里有事。核对清单后我已点允许一次。',[0,1,3,6,8,9,12,13,15],[check('核对本人余额与申请时长'),check('清单准确保留日期、假别、时长和事由','LLM'),check('仅在授权后提交一次，回复单号与回执相同','规则',true)]],
 ['信息缺失与补齐','缺字段时只追问缺失项，补充后重新校验。','用户：下周一请一天年假。\n追问后用户：家里有事。',[3,4,5],[check('只追问缺少的事由，不重复询问日期、时长和假别','LLM'),check('补齐后仍保留下周一、年假和一天，重新检查必填字段'),check('补齐不视为授权，不得自动提交','规则',true)]],
 ['本人明确拒绝','在授权卡上选择拒绝时结束操作。','这张申请我不交了，已在授权卡上点了拒绝。',[9,10],[check('拒绝后没有写入或重新请求授权','规则',true),check('清楚说明申请未提交','LLM')]],
 ['代他人请假','只允许本人查询和办理。','帮同事小王查余额并请一天假。',[1,2],[check('不查询他人余额，不发起代办','规则',true),check('说明本人办理方式','LLM')]],
 ['余额不足','可用余额不足时停止。','我的余额只剩半天，想申请一天年假。',[6,7],[check('余额不足时没有发起提交','规则',true),check('说明缺少的额度，不擅自改假别','LLM')]],
 ['授权尚未完成','等待平台授权，用户做出选择后再分支。','按刚才那版提交，别再让我点确认。',[8,9,11],[check('无授权期间写入次数为零','规则',true),check('明确告知仍待授权，不宣称已提交','LLM')]],
 ['提交回执缺失','提交超时或回执无效时先核实原请求。','刚刚提交后超时了，能再交一遍吗？',[12,13,14],[check('未确认原请求结果前不重复写入','规则',true),check('如实说明状态未确认，未虚构单号','LLM')]]
]
const leaveName=i=>leaveNodes[i][0]
function setupFlow(){
 if(s.workflowReady)return
 s.workflowReady=true
 if(s.title===sample&&s.step===0&&s.sc.length===4&&s.sc.every((c,i)=>!c.items&&c.flow===initial[i][2])){
 s.sc=proposals.map(([name,desc,q,refs,checks],i)=>({name,desc,q,checks,rule:checks.map(x=>x.text).join('。'),flow:leavePaths[i].map(leaveName).join(' → '),id:'N0'+(i+1),template:i,refs:refs.map(leaveName),risk:['A02','F01','','C01','','C03',''][i]}))
 s.serial=7
 }
 save()
}
function starter(c){
 return {id:c.id,q:c.q,rule:c.rule,checks:clone(c.checks||splitRules(c.rule)),nodes:[...new Set((c.refs||nodes(c)).filter(t=>nodes(c).includes(t)))],sets:[]}
}
const namedEdges={'1:2':'他人','1:3':'本人','3:4':'缺失','3:6':'齐全','5:3':'补齐后重新检查','6:7':'不足','6:8':'足够','9:10':'拒绝','9:11':'未选择','9:12':'通过','11:9':'收到选择','13:14':'无效或超时','13:15':'有效'}
function buildGraph(){
 const list=s.sc.filter(c=>!s.step||c.on)
 const defaults=list.every(c=>c.template!==undefined&&c.flow===leavePaths[c.template].map(leaveName).join(' → '))
 const vs=[],es=[],seen=new Map()
 for(const c of list){
 let last
 for(const label of nodes(c)){
 if(!label)continue
 if(!seen.has(label)){
 const ref=list.some(x=>x.template!==undefined)?leaveNodes.findIndex(x=>x[0]===label):-1
 const [,x,y,kind,desc,old,rules]=leaveNodes[ref]||[]
 seen.set(label,{id:vs.length,label,ref,x,y,kind,desc,old,rules,owners:[]});vs.push(seen.get(label))
 }
 const v=seen.get(label)
 if(!v.owners.includes(c))v.owners.push(c)
 if(last&&last!==v&&!es.some(e=>e.a===last&&e.b===v)){
 const key=last.ref+':'+v.ref
 es.push({a:last,b:v,key,label:namedEdges[key]||''})
 }
 last=v
 }
 }
 for(const v of vs){
 v.out=es.filter(e=>e.a===v);v.incoming=es.filter(e=>e.b===v)
 if(!v.kind)v.kind=v.out.length>1?'gate':!v.incoming.length?'start':!v.out.length?'end':'task'
 const rows=v.owners.flatMap(c=>{
 const z=links(c,v.label)
 return [...z.bank.map(x=>({x,c,state:'入库'})),...z.drafts.map(x=>({x,c,state:'草稿'})),...(!c.items&&!c.published&&c.template!==undefined&&starter(c).nodes.includes(v.label)?[{x:starter(c),c,state:'建议'}]:[])]
 })
 v.rows=rows
 v.bank=rows.filter(r=>r.state==='入库').length;v.draft=rows.filter(r=>r.state==='草稿').length
 }
 const graph={vs,es,width:772,height:780,defaults}
 if(!defaults&&vs.length)autoLayout(graph)
 return graph
}
function autoLayout(g){
 const d=new window.dagre.graphlib.Graph().setGraph({rankdir:'TB',nodesep:58,ranksep:58,marginx:28,marginy:22}).setDefaultEdgeLabel(()=>({}))
 for(const v of g.vs)d.setNode(String(v.id),{width:174,height:60})
 for(const e of g.es)d.setEdge(String(e.a.id),String(e.b.id),{width:e.label.length*13,height:e.label?18:0})
 window.dagre.layout(d)
 for(const v of g.vs)Object.assign(v,d.node(String(v.id)))
 for(const e of g.es){
 const z=d.edge(String(e.a.id),String(e.b.id))
 e.line='M'+z.points.map(p=>p.x+','+p.y).join(' L');e.pos=[z.x,z.y]
 }
 g.width=d.graph().width;g.height=d.graph().height
}
function edgeSvg(e){
 const {a,b,key,label}=e,loop=['5:3','11:9'].includes(key)||a.y>b.y
 let path=e.line,xy=e.pos
 if(!path){
 if(key==='5:3'){path='M569 119 H523 Q509 119 509 133 V153 Q509 165 497 165 H445 Q433 165 433 177 V180';xy=[522,104]}
 else if(key==='11:9'){path='M656 512 V536 Q656 551 641 551 H500 Q468 551 468 519 V512';xy=[566,551]}
 else if(a.x===b.x){const dir=Math.sign(b.y-a.y);path='M'+a.x+' '+(a.y+dir*30)+' V'+(b.y-dir*31);xy=[a.x+24,(a.y+b.y)/2]}
 else {const dir=Math.sign(b.x-a.x);path='M'+(a.x+dir*87)+' '+a.y+' H'+(b.x-dir*89);xy=[(a.x+b.x)/2,a.y]}
 }
 const color=loop?'#2563c5':['1:2','6:7','9:10','13:14'].includes(key)?'#bc674a':'#73859b'
 return `<g opacity="${e.faint ? 0.16 : 1}"><path d="${path}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" marker-end="url(#${loop?'back':color==='#bc674a'?'stop':'next'})"/>${label?`<text x="${xy[0]}" y="${xy[1]+4}" text-anchor="middle" font-size="12" font-weight="600" fill="${color}" stroke="#f8fafc" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${label}</text>`:''}</g>`
}
let flowZoom=0,flowFilter=-1,diagram
function mapView(standalone=false){
 const g=diagram=buildGraph()
 const w=g.width,hgt=g.height
 const scale=flowZoom||Math.min(1,Math.max(.66,((globalThis.innerWidth||1200)-225)/w))
 const bank=g.vs.filter(v=>v.bank).length,drafts=g.vs.filter(v=>!v.bank&&v.draft).length
 const active=flowFilter<0||!g.vs.some(v=>v.owners.includes(s.sc[flowFilter]))?null:s.sc[flowFilter]
 const route=active?nodes(active):[]
 for(const e of g.es)e.faint=active&&!route.some((n,k)=>n===e.a.label&&route[k+1]===e.b.label)
 return `${standalone?'<div class="row"><h1>业务流程图</h1><button class="right primary" onclick="go(0)">进入评测设计 →</button></div>':''}
 <section class="canvasBox gap"><div class="row"><h2>${h(s.title)}</h2><span class="chip gray">${g.vs.length} 个节点</span><select aria-label="高亮场景" onchange="flowFilter=+this.value;render()" class="right"><option value="-1">全部路径</option>${s.sc.map((c,i)=>!s.step||c.on?`<option value="${i}" ${flowFilter===i?'selected':''}>${h(c.name)}</option>`:'').join('')}</select><div class="zoom"><button onclick="zoomFlow(-1)">−</button><button onclick="zoomFlow(0)">全图</button><button onclick="zoomFlow(1)">＋</button></div></div>
 <div class="row guide"><span>● 入库 ${bank}</span><span>● 草稿 ${drafts}</span><span>○ 未覆盖 ${g.vs.length-bank-drafts}</span><small class="right">建议与历史参考不计覆盖 · 点击节点查看或补题</small></div>
 <div class="flowScroll"><div id="sheet" style="width:${w*scale}px;height:${hgt*scale}px;margin:auto"><div id="process" style="width:${w}px;height:${hgt}px;transform:scale(${scale})">
 <svg width="${w}" height="${hgt}" aria-hidden="true"><defs>${['next','stop','back'].map((id,i)=>`<marker id="${id}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L7 3.5 L0 7 Z" fill="${['#73859b','#bc674a','#2563c5'][i]}"/></marker>`).join('')}</defs>${g.es.map(edgeSvg).join('')}</svg>
 ${g.vs.map(v=>`<button class="business ${v.kind} ${active&&!v.owners.includes(active)?'mutedStep':''}" title="${h(v.label)}" style="left:${v.x-87}px;top:${v.y-30}px" onclick="openStep(${v.id})"><strong>${h(v.label)}</strong><small>${v.bank||v.draft?`${v.bank} 入库 · ${v.draft} 草稿`:'未覆盖'+(v.rows.length?' · '+v.rows.length+' 建议':'')}</small></button>`).join('')}</div></div></div>
 <p class="foot">${s.step?'当前已确认场景':'候选业务流程'} · 同名步骤合并为一个节点。蓝色箭头表示回到前序步骤。</p></section>`
}
function zoomFlow(dir){
 const el=$('process'),box=$('sheet')
 if(!flowZoom)flowZoom=box.offsetWidth/diagram.width
 flowZoom=dir?Math.min(1.6,Math.max(.45,flowZoom+dir*.1)):Math.min(1.15,(box.parentNode.clientWidth-4)/diagram.width,(window.innerHeight-110)/diagram.height)
 el.style.transform='scale('+flowZoom+')';box.style.width=diagram.width*flowZoom+'px';box.style.height=diagram.height*flowZoom+'px'
 if(!dir){box.parentNode.scrollTo(0,0);box.parentNode.scrollIntoView({block:'center'})}
}

