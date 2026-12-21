"""Render the checked OA rows as editable bars with explicit signed labels."""
import json, sys, io
from pptx import Presentation
from pptx.oxml.xmlchemy import OxmlElement
from pptx.dml.color import RGBColor
from pptx.util import Pt
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR

args = json.load(sys.stdin)
r = args['r']
rows = r['部门明细']
ppt = Presentation()
ppt.slide_width, ppt.slide_height = Pt(960), Pt(540)
slide = ppt.slides.add_slide(ppt.slide_layouts[6])
ink, gray, red, teal, blue = '1F2328', '475766', 'D93025', '08776C', '1F6FEB'
def box(x,y,w,h,color,name):
    s = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE,Pt(x),Pt(y),Pt(w),Pt(h))
    s.name = name
    s.fill.solid()
    s.fill.fore_color.rgb = RGBColor.from_string(color)
    s.line.fill.background()
    s.shadow.inherit = False

def label(x,y,w,h,value,size=14,color=ink,bold=False,right=False):
    t = slide.shapes.add_textbox(Pt(x),Pt(y),Pt(w),Pt(h)).text_frame
    t.margin_left=t.margin_right=t.margin_top=t.margin_bottom=0
    t.word_wrap=False
    t.auto_size=None
    t.vertical_anchor=MSO_ANCHOR.MIDDLE
    p=t.paragraphs[0]
    p.alignment=PP_ALIGN.RIGHT if right else PP_ALIGN.LEFT
    p.text=value
    f=p.runs[0].font
    east=OxmlElement("a:ea")
    east.set("typeface","PingFang SC")
    f._rPr.append(east)
    f.name='PingFang SC'
    f.size=Pt(min(size,w/sum(1 if ord(c)>127 else .64 for c in value)))
    f.bold=bold
    f.color.rgb=RGBColor.from_string(color)

def money(n):
    return f'{n:,.2f}'.rstrip('0').rstrip('.')

net=r['净差额']
conclusion=('净超支' if net>0 else '净结余')+' '+money(abs(net))+' 元' if net else '与预算持平'
label(36,22,888,44,args['quarter']+' 差旅费'+conclusion,29,ink,True)
label(36,74,880,25,'实际支出 '+money(r['实际合计'])+' 元    /    预算 '+money(r['预算合计'])+' 元',16,gray)
box(36,114,888,2,blue,'分隔线')
label(36,130,148,26,'部门',14,gray,True)
label(184,130,116,26,'结余 ←',14,teal,True,True)
label(308,130,18,26,'0',13,gray)
label(332,130,115,26,'→ 超支',14,red,True)
label(450,130,145,26,'差额（元）',14,gray,True,True)
step=300/len(rows)
peak=max(abs(d['超支额']) for d in rows) or 1
for i,d in enumerate(rows):
    n=d['超支额']
    color=red if n>0 else teal if n<0 else gray
    y=166+(i+.5)*step
    length=143*abs(n)/peak
    label(36,y-13,132,26,d['部门'],15,ink,i<3 and n>0)
    if n:
        box(313-length if n<0 else 313,y-7,max(length,.01),14,color,d['部门'])
    sign='+' if n>0 else '-' if n<0 else ''
    label(461,y-13,134,26,sign+money(abs(n)),15,color,True,True)
box(312.5,166,1,300,'8593A1','零轴')
box(625,133,299,334,'F6F8FA','摘要底色')
top=r['前三名']
facts=[('超支部门合计',str(r['超支部门数'])+' 个部门共 '+money(r['超支额合计'])+' 元'),
       ('超支前三名合计' if len(top)==3 else '超支部门数不足三个',money(r['前三名超支合计'])+' 元' if top else '无超支部门'),
       ('建议','优先核对'+top[0]['部门']+'的差旅明细' if top else '复核预算执行情况')]
for i,(title,value) in enumerate(facts):
    label(645,156+103*i,259,26,title,14,gray)
    label(645,186+103*i,259,30,value,17,ink,True)
label(36,490,450,25,'来源  OA 费用统计 · '+args['quarter'],12,gray)
label(490,490,434,25,'云帆科技 · '+args['department']+' · 内部资料',12,gray,False,True)
buf=io.BytesIO()
ppt.save(buf)
buf.seek(0)
check=Presentation(buf)
texts=[s.text for s in check.slides[0].shapes if s.has_text_frame]
if len(check.slides)!=1 or not any(conclusion in text for text in texts):
    raise ValueError('报告页数或标题不符')
for d in rows:
    n=d['超支额']
    expected=('+' if n>0 else '-' if n<0 else '')+money(abs(n))
    if d['部门'] not in texts or expected not in texts:
        raise ValueError('部门或差额不符')
sys.stdout.buffer.write(buf.getvalue())
