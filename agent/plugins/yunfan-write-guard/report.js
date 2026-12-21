import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { realpath, mkdir, writeFile } from 'node:fs/promises'
import { calculate, officeTool } from './office.js'

const python = '/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime/dependencies/python/bin/python3'
const script = fileURLToPath(new URL('./quarter.py',import.meta.url))
export const reportTool = {
  name:'yunfan_report', host:'independent', isConcurrencySafe:()=>false,
  description:'以本轮 OA 季度差旅统计生成可编辑的一页 PPT，自动保存到云帆Work产出。传全部部门（含结余）和总计。生成后用 present 交付。',
  parameters:{type:'object',additionalProperties:false,required:['quarter','rows','total','department','employee'],properties:{
    quarter:{type:'string',pattern:'^[0-9]{4}Q[1-4]$'},rows:officeTool.parameters.properties.rows,
    total:{type:'object',required:['合计','预算'],properties:{合计:{type:'number'},预算:{type:'number'}}},
    department:{type:'string'},employee:{type:'string'}
  }},
  output:officeTool.output,
  async execute({quarter,rows,total,department,employee}) {
    if (typeof quarter !== 'string' || !/^\d{4}Q[1-4]$/.test(quarter)) throw Error('季度应为 YYYYQn')
    const {今天,费用分析:r}=calculate({rows})
    if (total?.合计!==r.实际合计 || total?.预算!==r.预算合计) throw Error('OA 合计或预算不符，请核对全部部门')
    if (r.部门数>10 || [department,employee,...r.部门明细.map(d=>d.部门)].some(x=>typeof x!=='string'|| !/^[\p{L}\p{N}· _-]{1,10}$/u.test(x.trim()) || x!==x.trim()))
      throw Error('单页支持最多十个部门，姓名及部门限十字，请核对名称或改用明细表')
    const root=await realpath(process.env.YUNFAN_WORKDIR)
    const out=resolve(root,'云帆Work产出')
    await mkdir(out,{recursive:true})
    if (await realpath(out)!==out) throw Error('产出目录不能为链接')
    const data=await new Promise((ok,fail)=>{
      const child=execFile(python,['-I',script],{cwd:root,env:{LANG:'en_US.UTF-8'},encoding:'buffer',timeout:30000},
        (err,buf)=>err?fail(err):ok(buf))
      child.stdin.on('error',fail)
      child.stdin.end(JSON.stringify({quarter,department,r}))
    })
    const base=今天.replaceAll('-','')+'_'+quarter+'差旅费分析_'+employee
    for(let i=0;i<1000;i++){
      const path=join(out,base+(i?'_'+i:'')+'.pptx')
      try { await writeFile(path,data,{flag:'wx',mode:0o600}) }
      catch(e){if(e.code==='EEXIST')continue;throw e}
      return JSON.stringify({path,回读:"已核验页数、标题及各部门带符号差额。请直接 present，无需再调用图片渲染。",页数:1,部门数:r.部门数,净差额:r.净差额,前三名超支合计:r.前三名超支合计})
    }
    throw Error('同名报告过多')
  }
}
