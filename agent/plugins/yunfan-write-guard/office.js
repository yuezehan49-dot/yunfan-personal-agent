// 纯计算，无网络、持久化或 OA 写权限。金额统一按分运算。
const DAY = 86400000
const iso = ms => new Date(ms).toISOString().slice(0, 10)
function date(value) {
  const ms = Date.parse(String(value) + 'T00:00:00Z')
  if (!Number.isFinite(ms) || iso(ms) !== value) throw Error('需要有效的日期 YYYY-MM-DD')
  return ms
}
export function calendar(now = new Date()) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(now)
  const ms = date(today)
  const monday = ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY
  const week = offset => Object.fromEntries([...'一二三四五六日'].map((d, i) => ['周' + d, iso(monday + (offset*7 + i)*DAY)]))
  return { 时区: 'Asia/Shanghai', 今天: today, 上周: week(-1), 本周: week(0), 下周: week(1) }
}
function integer(n, min = 0) {
  if (!Number.isSafeInteger(n) || n < min) throw Error('数量或计算结果超出范围')
  return n
}
function cents(n) {
  if (typeof n !== 'number' || !/^\d+(\.\d{1,2})?$/.test(String(n))) throw Error('金额需为非负数字，最多两位小数')
  return integer(Math.round(n * 100))
}
function compare(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) throw Error('请提供 OA 费用统计 rows 数组')
  const names = new Set()
  let actual = 0, budget = 0
  const departments = rows.map(({部门, 合计, 预算, 超支额}) => {
    if (typeof 部门 !== 'string' || !部门.trim() || names.has(部门.trim())) throw Error('部门缺失或重复')
    names.add(部门.trim())
    const a = cents(合计), b = cents(预算)
    actual = integer(actual + a)
    budget = integer(budget + b)
    const diff = (a-b)/100
    if (超支额 != null && 超支额 !== diff) throw Error('请重新核对 ' + 部门 + ' 的原始统计')
    return { 部门, 合计, 预算, 超支额:diff }
  }).sort((a,b) => b.超支额 - a.超支额)
  const over = departments.filter(row => row.超支额 > 0)
  const sum = list => list.reduce((acc,row) => acc + cents(row.超支额), 0)/100
  const top = over.slice(0,3)
  return { 单位:'元', 部门数:departments.length, 实际合计:actual/100, 预算合计:budget/100,
    净差额:(actual-budget)/100, 超支部门数:over.length, 超支额合计:sum(over), 前三名:top, 前三名超支合计:sum(top), 部门明细:departments }
}
function weekday(day) {
  return '周' + '日一二三四五六'[new Date(date(day)).getUTCDay()]
}
export function calculate({ rows, lines, start_date, end_date, deadline_days, check_date, closing_at, closing_source, proposed_at }, now = new Date()) {
  const result = { ...calendar(now) }
  if (check_date != null) result.日期核验 = { 日期:check_date, 星期:weekday(check_date) }
  if (proposed_at != null && closing_at == null) throw Error('比较拟提交时间时请提供月结通知时间和依据')
  if (closing_at != null || closing_source != null) {
    if (typeof closing_at !== "string" || !/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/.test(closing_at) ||
        typeof closing_source !== 'string' || !closing_source.trim()) throw Error('需月结时间 YYYY-MM-DD HH:mm 和通知依据')
    const day = closing_at.slice(0,10)
    result.月结 = { 依据:closing_source, 提交须早于:closing_at, 星期:weekday(day),
      已到截止时刻:now.getTime() >= Date.parse(closing_at.replace(' ','T')+':00+08:00'),
      提醒:'月结只决定处理批次，错过后按通知确认顺延规则，仍受有效期限制。发放取决于审核。' }
    result.月结.整点结论 = closing_at + ' 整提交已错过本批次，必须早于该时刻。'
    if (proposed_at != null) {
      if (typeof proposed_at !== 'string' || !/^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(proposed_at)) throw Error('拟提交时间格式 YYYY-MM-DD HH:mm 或 HH:mm:ss')
      date(proposed_at.slice(0,10))
      result.月结.拟提交时间 = proposed_at
      result.月结.批次结论 = proposed_at < closing_at ? '早于月结截止时刻' : '已错过本批次'
    }
  }
  if (start_date != null && end_date == null) throw Error('计算行程需提供实际结束日 end_date')
  if (end_date == null && deadline_days != null) {
    integer(deadline_days)
    result.缺少字段 = ['end_date']
    result.期限提示 = '未提供实际出差结束日，不能推算报销截止日期。请查原单或询问，不能用月结日代替。'
  }
  if (end_date != null) {
    const end = date(end_date)
    result.期间 = { 结束: end_date, 结束至今天数: (date(result.今天)-end)/DAY }
    if (start_date != null) {
      const nights = integer((end-date(start_date))/DAY)
      Object.assign(result.期间, { 开始:start_date, 自然日:nights+1, 跨夜数:nights })
    }
    if (closing_at?.slice(0,10) === end_date) result.日期提醒 = '结束日与月结日相同。请对照用户原话或出差单核实实际结束日，若误填则先重算。'
    if (deadline_days != null) {
      const due = iso(end + integer(deadline_days) * DAY)
      Object.assign(result.期间, { 截止日期: due, 截止星期: weekday(due), 已逾期: result.今天 > due })
    }
  }
  if (deadline_days != null && result.期间) {
    if (!result.月结) result.月结提示 = '请检索提交月份月结或年末通知并核对正文，首答须单列月结，未核实则明示。'
    else {
      result.先到限制 = result.期间.截止日期 < closing_at.slice(0,10) ? '报销有效期' : '月结'
      result.首句 = '报销有效期截至 '+result.期间.截止日期+'（'+result.期间.截止星期+'，含当天）。要赶上本批次，还须在 '+closing_at+'（'+result.月结.星期+'）前提交。'
    }
  }
  if (result.月结 && result.首句) {
    result.首句 += result.月结.整点结论
    if (proposed_at) result.首句 += '拟提交时间 ' + proposed_at + '，' + result.月结.批次结论 + '。'
  }
  if (rows != null) result.费用分析 = compare(rows)
  if (lines != null) {
    if (!Array.isArray(lines) || !lines.length || lines.length > 500) throw Error('请提供 1 至 500 项费用')
    let total = 0
    result.明细 = lines.map(({label, unit_price, quantity = 1}) => {
      if (typeof label !== 'string' || !label.trim()) throw Error('缺少费用项目')
      const amount = integer(cents(unit_price) * integer(quantity, 1))
      total = integer(total + amount)
      return { 项目: label, 单价: unit_price, 数量: quantity, 小计: amount/100 }
    })
    result.合计元 = total/100
    // 每行保留自己的核对字段，避免同额车票或同名费用被合并。
    if (lines.some(x=>/车票|火车|高铁|航班|机票|酒店|住宿|打车|出租车|网约车|市内交通/.test(x.label))) {
      result.票据核对清单 = lines.map(({label,quantity=1},i)=>{
        const dates=/酒店|住宿/.test(label)?['住宿费用日期','发票日期','入住日','离店日']:
          /车票|火车|高铁|动车/.test(label)?['每张票的实际乘车日期']:
          /机票|航班/.test(label)?['实际乘机日期']:['实际发生日期']
        return {序号:i+1,项目:label,数量:quantity,核对字段:[...dates,'票号或发票号','实际抬头']}
      })
      result.票据提示='办理报销时按序号逐行列出缺项，一次问齐。往返票分开核对日期。市内交通按实际日期汇总，日期未知不判断每日是否超标。仅咨询金额不用索要票据。'
    }
  }
  return result
}

const day = { type: 'string', description: 'YYYY-MM-DD，按上海时间' }
export const officeTool = {
  name: 'yunfan_check', host: 'independent', isConcurrencySafe: () => true,
  description: '只读。空参数查今天和上、本、下周各日日期。可传起止日算天数、晚数和距今时间。仅算报销期限只需实际结束日 end_date 与 deadline_days。仅核金额只传 lines。deadline_days 取现行报销期限。lines 按元逐行精确计算单价×数量和总额，已是总额时数量填 1。可传 query_expense_stats 的完整 rows 计算部门超支排名、前三名合计与净差额。不会核准或提交单据。',
  parameters: { type:'object', additionalProperties:false, properties:{
    rows:{type:'array',items:{type:'object',required:['部门','合计','预算'],properties:{
      部门:{type:'string'},合计:{type:'number'},预算:{type:'number'},超支额:{type:'number'}
    }}},
    check_date:day, closing_at:{type:'string',description:'通知规定须早于的上海时间 YYYY-MM-DD HH:mm'},
    closing_source:{type:'string',description:'已核实的通知文号或标题'},
    proposed_at:{type:'string',description:'用户拟提交的上海时间 YYYY-MM-DD HH:mm，须与月结通知一起传'},
    start_date:{...day,description:'真实行程开始日，未知时省略'},
    end_date:{...day,description:'真实行程结束或返程日期 YYYY-MM-DD，严禁填月结日或拟提交日'},
    deadline_days:{ type:'integer',minimum:0 },
    lines: { type:'array', items:{ type:'object', required:['label','unit_price'], additionalProperties:false,
      properties:{ label:{type:'string'}, unit_price:{type:'number',minimum:0}, quantity:{type:'integer',minimum:1} } } }
  } },
  output: { schema:{type:'string'}, render:(_, value) => [{type:'text', text:value}] },
  async execute(args) { return JSON.stringify(calculate(args)) }
}

const names = { TRIP:'出差申请', TRAVEL_EXPENSE:'差旅报销', LEAVE:'请假调休', DISCOUNT:'报价折扣', COUPON:'优惠券发放', SEAL:'合同用印' }
const labels = {
  trip_no:'关联出差单', description:'说明', over_standard_approval_no:'超标审批单', destination:'目的地', start_date:'开始日期', end_date:'结束日期',
  purpose:'事由', visit_target:'拜访对象', transport_mode:'交通方式', transport_budget:'往返交通费（元）', lodging_per_night:'住宿单价（元）',
  nights:'晚数', local_transport_budget:'市内交通费（元）', over_standard_reason:'超标说明', leave_type:'假别', days:'天数', reason:'原因', medical_cert:'医院证明',
  doc_name:'文件', doc_type:'文件类型', counterparty:'对方单位', contract_amount:'合同金额（元）', seal_type:'印章', legal_review_no:'法务审核编号', copies:'份数',
  customer_name:'客户', product:'产品', list_price:'原价（元）', discount:'折扣（折）', campaign_name:'活动', face_value:'面额（元）', quantity:'张数', threshold:'门槛（元）',
  valid_days:'有效天数', channel:'渠道', type:'类型', date:'日期', amount:'金额（元）', invoice_no:'票号', invoice_title:'发票抬头', note:'备注'
}
const clean = x => String(typeof x === 'object' ? JSON.stringify(x) : x).replace(/[\r\n\t\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, ' ')
const field = ([k, v]) => clean(Object.hasOwn(labels,k) ? labels[k] : k) + '　' + clean(v)
function amount(code, data) {
  let lines
  if (code === 'TRAVEL_EXPENSE') lines = data.items.map(x => ({label:x.type, unit_price:x.amount}))
  if (code === 'TRIP') {
    const nights = integer(data.nights || (date(data.end_date)-date(data.start_date))/DAY)
    lines = [{label:'往返',unit_price:data.transport_budget},{label:'市内',unit_price:data.local_transport_budget}]
    if (nights) lines.push({label:'住宿',unit_price:data.lodging_per_night, quantity:nights})
  }
  if (code === 'COUPON') lines = [{label:'优惠券',unit_price:data.face_value,quantity:integer(data.quantity,1)}]
  if (lines) return calculate({lines}).合计元
}
export function review(exec) {
  const args = exec.arguments || {}
  const end = '允许一次将立即写入 OA。如需修改，请先拒绝，再说明改动。'
  if (exec.name.endsWith('withdraw_application')) {
    return ['云帆 OA · 撤回申请','单号　' + clean(args.application_no || '未提供'),'原因　' + clean(args.reason || '未填写'), end].join('\n')
  }
  const {form_code:code, data} = args
  const title = Object.hasOwn(names,code) ? names[code] : clean(code || '申请')
  const rows = ['云帆 OA · 提交' + title]
  if (!data || typeof data !== 'object') return rows.concat('参数异常，请拒绝并核对申请内容。').join('\n')
  try {
    const total = amount(code, data)
    if (total != null) rows.push('合计　¥ ' + total.toLocaleString('zh-CN', {minimumFractionDigits:2}))
  } catch { rows.push('无法核算合计，请先拒绝并核对金额。') }
  for (const entry of Object.entries(data)) {
    if (entry[0] !== 'items' || !Array.isArray(entry[1])) rows.push(field(entry))
    else entry[1].forEach((it, i) => rows.push('第 ' + (i+1) + ' 笔　' + Object.entries(it || {}).map(field).join(' · ')))
  }
  return rows.concat(end).join('\n')
}
