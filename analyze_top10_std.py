import csv, json, re, unicodedata, zipfile
from datetime import datetime, timedelta
from xml.etree import ElementTree as ET

XLSX=r'C:\Proyectos\Global\MorosidadSis11_work.xlsx'; CSV=r'C:\Proyectos\Global\MorosidadSis9_export_tmp.csv'
def local(tag): return tag.rsplit('}',1)[-1]
def colnum(ref):
    n=0
    for c in re.match(r'[A-Z]+', ref.upper()).group(): n=n*26+ord(c)-64
    return n-1
def xlsx_rows(path):
    with zipfile.ZipFile(path) as z:
        ss=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            root=ET.fromstring(z.read('xl/sharedStrings.xml'))
            for si in root:
                if local(si.tag)=='si': ss.append(''.join(t.text or '' for t in si.iter() if local(t.tag)=='t'))
        with z.open('xl/worksheets/sheet1.xml') as f:
            for _,elem in ET.iterparse(f, events=('end',)):
                if local(elem.tag)!='row': continue
                arr=[]
                for c in list(elem):
                    if local(c.tag)!='c': continue
                    i=colnum(c.attrib.get('r','A1')); arr += ['']*(i-len(arr)+1)
                    v=next((ch.text for ch in c if local(ch.tag)=='v'), None)
                    if c.attrib.get('t')=='s' and v is not None: v=ss[int(v)]
                    elif c.attrib.get('t')=='inlineStr': v=''.join(ch.text or '' for ch in c.iter() if local(ch.tag)=='t')
                    arr[i]=v or ''
                yield arr
                elem.clear()
def txt(v): return '' if v is None else str(v).strip()
def num(v):
    s=txt(v)
    if not s:return None
    try:return float(s)
    except:return None
def dt(v):
    s=txt(v)
    for fmt in ('%d/%m/%Y','%Y-%m-%d','%m/%d/%Y'):
        try:return datetime.strptime(s,fmt)
        except:pass
    try:return datetime(1899,12,30)+timedelta(days=float(s))
    except:return datetime.min
def norm(v, zero=False):
    s=''.join(c for c in unicodedata.normalize('NFKD',txt(v)) if not unicodedata.combining(c)).upper()
    s=s.replace('�','O')
    return '' if zero and s in ('','0','NAN','NONE','NULL') else s
def make11(r):
    return dict(code=txt(r[2] if len(r)>2 else ''),emision=dt(r[6]),desde=dt(r[7]),hasta=dt(r[8]),plan=txt(r[5]),cuotas=num(r[16]),forma=txt(r[17]),prestamo=txt(r[19]),facturado=num(r[21]),pagado=num(r[22]),pendiente=num(r[24]),corriente=num(r[25]),m30=num(r[26]),m60=num(r[27]),m90=num(r[28]),m120=num(r[29]),porvencer=num(r[30]),vencido=num(r[31]),estatus=txt(r[35] if len(r)>35 else ''))
def make9(r):
    return dict(code=txt(r[0]),emision=dt(r[4]),desde=dt(r[8]),hasta=dt(r[9]),plan=txt(r[12]),cuotas=num(r[10]),forma=txt(r[18]),prestamo=txt(r[19]),facturado=num(r[21]),pagado=num(r[22]),pendiente=num(r[23]),corriente=num(r[24]),m30=num(r[25]),m60=num(r[26]),m90=num(r[27]),m120=num(r[28]),porvencer=num(r[29]),vencido=num(r[30]),estatus=txt(r[6]))
def latest(rows): return max(rows,key=lambda x:(x['desde'],x['emision']))
a={}; rows=list(xlsx_rows(XLSX))
for r in rows[6:]:
    if len(r)<32: continue
    o=make11(r)
    if o['code']:a.setdefault(o['code'],[]).append(o)
b={}
with open(CSV,encoding='utf-8-sig',errors='replace',newline='') as f:
    for i,r in enumerate(csv.reader(f)):
        if i<2:continue
        o=make9(r)
        if o['code']:b.setdefault(o['code'],[]).append(o)
fields=['emision','desde','hasta','plan','cuotas','forma','prestamo','facturado','pagado','pendiente','corriente','m30','m60','m90','m120','porvencer','vencido','estatus']
nums={'cuotas','facturado','pagado','pendiente','corriente','m30','m60','m90','m120','porvencer','vencido'}; dates={'emision','desde','hasta'}
out=[]
for code in a.keys() & b.keys():
    x,y=latest(a[code]),latest(b[code]); dif={}
    for f in fields:
        av,bv=x[f],y[f]
        same=abs(av-bv)<.005 if f in nums and av is not None and bv is not None else (av==bv if f in nums|dates else ((norm(av, f=='prestamo')==norm(bv, f=='prestamo'))))
        if not same:dif[f]={'sis9':bv,'sis11':av}
    if dif:out.append({'code':code,'recent':x['desde'].strftime('%Y-%m-%d'),'differences':dif})
print(json.dumps(sorted(out,key=lambda z:(z['recent'],z['code']),reverse=True)[:10],ensure_ascii=False,default=str))
