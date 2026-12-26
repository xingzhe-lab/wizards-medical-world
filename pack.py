from pathlib import Path
import re,json,hashlib,gzip,collections,sys,shutil
sections={'--xiyi':('西医/','xiyi-'),'--zhongyi':('中医/','zhongyi-'),'--brain':('脑病/','brain-'),'--yihua':('医话_md/','yihua-')}
flags=[key for key in sections if key in sys.argv]
if len(flags)>1:raise ValueError('Select one collection')
folder,prefix=sections[flags[0]] if flags else ('','')
if flags:sys.argv.remove(flags[0])
root=Path(sys.argv[1])
if not root.is_dir(): raise ValueError('Missing source directory')

out=Path(__file__).resolve().parent/'library/data'
stage=out.with_name('stage')
stage.mkdir(exist_ok=True,parents=True)
def write(name,obj):
 b=json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
 (stage/(name+'.bin')).write_bytes(gzip.compress(b,compresslevel=5,mtime=0))
rules=[
 re.compile(r'(?<![a-zA-Z0-9])1[3-9]\d{9}(?![a-zA-Z0-9])'),
 re.compile(r'(?<!\d)\d{6}(?:19|20)\d{2}[01]\d[0-3]\d\d{3}[0-9Xx](?!\d)'),
 re.compile(r'(?:病历号(?:：住院)?|门诊号|住院号码?|病案号|身份证号?码?|联系电话|患者电话|手机号码?|电话|档案号|诊疗卡号|就诊卡号)[：:为是\t ]*[A-Za-z\d（(][A-Za-z\d\-—./()（） ]*'),
 re.compile(r'(?:患者姓名|姓名|家庭住址|现住址|家庭地址|通讯地址|住址)[：:][^\n，,。；;|]{1,60}'),
 re.compile(r'(?m)^(?:private|draft):\s*true|^publish:\s*false|#私密|#不公开|gh[pousr]_[\w]{30}|(?<![A-Za-z])sk-[\w-]{32}')
]
rows=[]; batch={};size=0; n=0; changes={}; counts=collections.Counter()
def chapter_order(p):
 if not prefix:return p
 title=re.sub(r'\s+','',p.stem)
 rank={'封面':-6,'前言':-5,'序':-4,'目录':-3,'上篇':-2,'中篇':-1,'下篇':0}.get(title,999999)
 m=re.match(r'^第([一二三四五六七八九十百零〇两\d]+)[章篇节讲卷]',title)
 if m:
  number=0;digit=0
  for c in m[1].replace('两','二').replace('〇','零'):
   if c in '十百':
    number+=(digit or 1)*(10 if c=='十' else 100);digit=0
   else:digit=10*digit+(int(c) if c.isdecimal() else '零一二三四五六七八九'.index(c))
  rank=number+digit
 return (p.parent.parts,rank,p.name)
for p in sorted(root.rglob('*'),key=chapter_order):
 if p.suffix.lower() not in ('.md','.html') or any(x.startswith('.') or x in ['private','templates'] for x in p.relative_to(root).parts):continue
 path=folder+p.relative_to(root).as_posix()
 text=p.read_text(encoding='utf-8-sig')
 if prefix in ('zhongyi-','xiyi-') and not text.strip():continue
 original=path
 if prefix in ('yihua-','zhongyi-','xiyi-'):
  path=re.sub(r'(?:病历号|住院号|门诊号|病案号|病史号|门诊病历|住院病历)[：: ]*[A-Za-z]*\d[\d-]*','〔信息已隐藏〕',path)
  if path!=original:changes[path]=[]
 if rules[-1].search(text) or any(r.search(path) for r in rules):
  raise ValueError('Review privacy flags for '+hashlib.sha256(original.encode()).hexdigest()[:16])
 old=text
 refs=[]
 if prefix=='xiyi-':
  def protect_ref(m):
   refs.append(m[0])
   return f'\x01REF{len(refs)-1}\x02'
  text=re.sub(r'https?://(?:dx\.doi\.org/10\.\d+/|mms\.mckesson\.com/product/)[a-zA-Z0-9./_-]+',protect_ref,text)
 for i,rule in enumerate(rules[:-1]):
  if i==0: text=re.sub(r'https?://[^\s)]+|(?<!\d)1[3-9]\d{9}(?!\d)',lambda m:m[0] if m[0].startswith("http") else "〔信息已隐藏〕",text)
  text,num=rule.subn('〔信息已隐藏〕',text)
  counts[i]+=num
  if num:changes.setdefault(path,[]).append([i,num])
 if prefix:
  text=re.sub(r'(?:病历号|住院号|门诊号|病案号|就诊号|病历编号|住院编号)[^，。；\n、\d]{0,5}[A-Za-z0-9][\dA-Za-z./-]*','〔信息已隐藏〕',text)
 if prefix in ('yihua-','zhongyi-','xiyi-'):
  text=re.sub(r'(?:病史号|病案编号|门诊病历|住院病历|门诊病案|住院病案|病历卡号|住址)[：: ]*[A-Za-z]*\d[\d-]*','〔信息已隐藏〕',text)
 if refs:
  text=re.sub(r'\x01REF(\d+)\x02',lambda m:refs[int(m[1])],text)
 if old!=text:changes.setdefault(path,[])
 key=hashlib.sha256(original.encode()).hexdigest()[:16]
 rows.append([path,key,prefix+str(n) if prefix else n]);batch[key]=text;size+=len(text)
 if size>320000:
  write(prefix+str(n),batch);n+=1;batch={};size=0
  if n%100==0:print(len(rows),flush=True)
if batch:write(prefix+str(n),batch)
assert len(set(r[1] for r in rows))==len(rows)>0
catalog=out/'catalog.bin'
previous=json.loads(gzip.decompress(catalog.read_bytes())) if catalog.exists() else []
def target(path):
 return path.startswith(folder) if folder else not path.startswith(tuple(f for f,_ in sections.values()))
other=[r for r in previous if not target(r[0])]
merged=other+rows if folder else rows+other
assert len(set(r[1] for r in merged))==len(merged)
assert all((out/(str(n)+'.bin')).exists() for n in set(r[2] for r in other))
write('catalog',merged)
if out.exists():
 for f in out.glob('*.bin'):
  if not (f.stem.startswith(prefix) if prefix else f.stem.isdigit()):continue
  if not (stage/f.name).exists():f.unlink()
out.mkdir(exist_ok=True)
for f in stage.glob('*.bin'):f.replace(out/f.name)
stage.rmdir()
print(len(rows),n+1,len(changes),counts,flush=True)
if len(sys.argv)>2: Path(sys.argv[2]).write_text(json.dumps(changes,ensure_ascii=False),encoding='utf8')


