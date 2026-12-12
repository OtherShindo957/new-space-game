from PIL import Image
import re,sys,io,base64,struct,pathlib
def read(name):
 return bytes(int(i,16) for i in re.findall(r'([A-F0-9]+)H',(pathlib.Path(sys.argv[1])/(name+'.inc')).read_text()))
def tile(b,n,s):
 return Image.frombytes('RGB',(s,s),b[n*s*s*4:][:s*s*4],'raw','BGRX')
out=open('src/art.ts','w')
def save(im,name):
 buf=io.BytesIO()
 im.save(buf,'PNG',transparency=(0,0,0),optimize=True)
 print("export const "+name+"='data:image/png;base64,"+base64.b64encode(buf.getvalue()).decode()+"'",file=out)
b=read('spriteTiles')
im=Image.new('RGB',(256,256))
for i in range(64):im.paste(tile(b,i,32),(i%8*32,i//8*32))
save(im,'sprites')
b=read('bgTiles')
m=[v for v, in struct.iter_unpack('<H',read('tilemap'))]
N=(len(m)-300)//53
print(N,max(m))
im=Image.new('RGB',(120+16*N,160+8*N))
for k in range(N+1):
 cells=[(x,y) for y in range(20) for x in range(15) if not k or not y or x>=13]
 for i,(x,y) in enumerate(cells):
  t=m[(0 if not k else 300+(k-1)*53)+i]
  im.paste(tile(b,t,8),(k*16+x*8,(N-k+y)*8))
strip=Image.new('RGB',(im.width,232))
for x in range(im.width):
 y=N*8-x//2
 strip.paste(im.crop((x,y,x+1,y+232)),(x,0))
save(strip,'terrain')
