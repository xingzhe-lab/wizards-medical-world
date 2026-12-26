from pathlib import Path
import re,json,hashlib,gzip,collections,sys,shutil
root=Path(sys.argv[1])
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
 re.compile(r'(?m)^(?:private|draft):\s*true|^publish:\s*false|#私密|#不公开|gh[pousr]_[\w]{30}|sk-[\w-]{32}')
]
rows=[]; batch={};size=0; n=0; changes={}; counts=collections.Counter()
for p in sorted(root.rglob('*')):
 if p.suffix.lower() not in ('.md','.html') or any(x.startswith('.') or x in ['private','templates'] for x in p.relative_to(root).parts):continue
 path=p.relative_to(root).as_posix()
 text=p.read_text(encoding='utf-8-sig')
 if rules[-1].search(text) or any(r.search(path) for r in rules):raise ValueError('Check privacy flags before publishing')
 old=text
 for i,rule in enumerate(rules[:-1]):
  if i==0: text=re.sub(r'https?://[^\s)]+|(?<!\d)1[3-9]\d{9}(?!\d)',lambda m:m[0] if m[0].startswith("http") else "〔信息已隐藏〕",text)
  text,num=rule.subn('〔信息已隐藏〕',text)
  counts[i]+=num
  if num:changes.setdefault(path,[]).append([i,num])
 if old!=text:changes.setdefault(path,[])
 key=hashlib.sha256(path.encode()).hexdigest()[:16]
 rows.append([path,key,n]);batch[key]=text;size+=len(text)
 if size>320000:
  write(str(n),batch);n+=1;batch={};size=0
if batch:write(str(n),batch)
assert len(set(r[1] for r in rows))==len(rows)>0
write('catalog',rows)
if out.exists():
 for f in out.glob('*.bin'):
  if not (stage/f.name).exists():f.unlink()
out.mkdir(exist_ok=True)
for f in stage.glob('*.bin'):f.replace(out/f.name)
stage.rmdir()
print(len(rows),n+1,len(changes),counts,flush=True)
if len(sys.argv)>2: Path(sys.argv[2]).write_text(json.dumps(changes,ensure_ascii=False),encoding='utf8')

