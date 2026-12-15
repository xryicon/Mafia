"""Tileable albedo and surface detail maps. Run with Blender's Python."""
import numpy as np
import struct,zlib,os
rng=np.random.default_rng(42)
N=1024
y,x=np.indices((N,N))/N
def noise(n):
 p=rng.standard_normal((n,n))
 u,v=x*n,y*n
 i,j=u.astype(int),v.astype(int)
 a,b=u-i,v-j
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 return ((1-a)*p[j,i]+a*p[j,(i+1)%n])*(1-b)+((1-a)*p[(j+1)%n,i]+a*p[(j+1)%n,(i+1)%n])*b
def chunk(tag,data):
 return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
def save(name,r,g,b):
 rgb=np.clip(np.stack(np.broadcast_arrays(r,g,b),-1)*255,0,255).astype('uint8')
 data=b''.join(b'\0'+row.tobytes() for row in rgb)
 with open('public/art/garden/'+name+'.png','wb') as f:
  f.write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',N,N,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(data))+chunk(b'IEND',b''))
os.makedirs('public/art/garden',exist_ok=True)
broad=noise(5)*.4+noise(17)*.23+noise(47)*.19+noise(86)*.1
fine=noise(171)*.28+noise(320)*.22+rng.standard_normal(x.shape)*.19
salt=np.clip((broad+.37*fine-.5)*2,0,1)
pits=np.clip((fine-.55)*4,0,1)
rings=np.sin(6.283*(y*84+broad*.2))
terra=.77+.15*broad+.092*fine+.022*rings-.29*pits
save('terra',terra+salt*.1,terra*.51+salt*.33,terra*.33+salt*.42)
height=.52+.16*fine-.19*pits+.046*rings
save('relief',height,height,height)
u=x*2*np.pi*100;v=y*2*np.pi*100
weave=.6+.19*np.cos(u)*np.cos(v*.5)+.19*np.sin(u*.5)*np.sin(v)+fine*.13+broad*.09
save('linen',weave,weave*.82,weave*.61)
chips=np.clip((broad+.55*fine-.79)*6,0,1)
shine=.13+.022*broad+.042*fine
save('patina',shine+chips*.51,shine+.135+chips*.16,shine+.107+chips*.05)
# Folded leaflets with a centre rib, curved lateral veins and a pale edge.
d=np.abs(x-.5)*2
rib=np.exp(-d*d*880)
veins=np.exp(-((np.mod(y*14+d*.64+d*d*.58+.5,1)-.5)**2)*510)*(1-d*.75)
leaf=.5+.09*broad+.042*fine-.16*d+.16*d**8+.085*veins+.29*rib
save('blade',leaf*.63+.11*rib,leaf,leaf*.42)
