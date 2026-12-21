let inspected
function evidence(j,i){
 const r=j.rows[i],c=j.cases.find(x=>x.id===r.id)
 inspected=j
 openBox(c.id+' · 第 '+r.round+' 轮 · '+j.source,`<b>${h(j.plan.model)}</b><pre>${h(interpolate(j.plan.prompt,c))}</pre><label>原始输出</label>${h(r.output||r.msg)}
 <div class="note">${h(j.grader==='业务判据'?c.rule:j.needle)}<br>记录判定　${statusOf(r)} · ${r.score??'—'} / 1　${h(r.msg)}</div>
 ${verdicts(r.parts,i)}<details><summary>调用时间线与原始记录</summary><pre>会话　${h(r.session||'未记录')} · ${r.ms==null?'耗时未记录':r.ms+' ms'}
${r.tools?.length?h(r.tools.map((t,k)=>(k+1)+' · '+(t?.name||'未命名')+' · '+(t?.status||'未知')).join('\n')):'无工具记录'}\n${h(JSON.stringify(r,null,2))}</pre></details>
 ${r.pending?'<p>待核项需要补充证据。</p>':r.error?'<p>请求异常无有效输出，请在结果页复跑。</p>':`<label>人工评分（0 至 1） · 达到 ${j.threshold} 计通过</label><input id="rating" type="number" min="0" max="1" step=".05" value="${r.rating?.score??r.score}"><textarea class="gap" id="why" placeholder="填写改判理由">${h(r.rating?.msg)}</textarea><button class="primary gap" onclick="rate(${i})">保存评分</button> <button onclick="rate(${i},true)">恢复原判</button>`}
 <button onclick="inspected.rows[${i}].star=!inspected.rows[${i}].star;save();modal.close();render()">${r.star?'取消标记':'☆ 标记'}</button>`)
}
function rate(i,clear=false){
 const j=inspected,r=j.rows[i]
 if(clear)delete r.rating
 else{
 const score=Number(val('rating'))
 if(!val('why')||!val('rating')||score<0||score>1)return alert('请填写有效分数和理由')
 r.rating={author:s.author||"本机评审",score,ok:score>=j.threshold,msg:val('why')}
 }
 save();modal.close();render();toast('已保存。对比页可切换原判，报告保留自动原判。')
}
