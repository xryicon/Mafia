"""Property rack and accessories. Run from the repository root in Blender."""
exec(open("scripts/garden.py").read().split("done=set()")[0])
done=set()
oak=material("RackOak",(.53,.32,.17),0,.64)
steel=material("Sheffield",(.53,.56,.58),.82,.29)
black=material("Blackened",(.038,.041,.046),.62,.35)
paper=material("Ivory",(.89,.87,.8),0,.68)
cord=material("Twine",(.58,.42,.26))
def box(pos,size,m,r=.004):
 b.ops.mesh.primitive_cube_add(size=1,location=pos)
 o=b.context.object;o.dimensions=size
 b.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(m)
 mod=o.modifiers.new("Round",'BEVEL');mod.width=r;mod.segments=3
 b.ops.object.modifier_apply(modifier=mod.name)
 o.modifiers.new("Normals",'WEIGHTED_NORMAL')
 b.ops.object.modifier_apply(modifier="Normals")
for sign in [-1,1]:
 x=sign*.71
 box((x,0,.91),(.075,.085,1.82),oak,.008)
 box((x,0,.044),(.109,.63,.088),oak,.009)
 for y in [-.25,.25]:
  line([(x,y,.078),(x,0,.354)],.016,black)
  box((x,y,.047),(.115,.049,.093),black)
 for z in [.38,.564,1.11,1.7]:
  box((x,0,z),(.081,.091,.065),black)
  for off in [-.018,.018]:
   ball((x,-.047,z+off),(.008,.005,.008),gold)
 for z in [1.73,1.77]:
  line([(x-.043,-.043,z),(x+.043,-.043,z)],.004,gold)
for z in [.37,1.785]:
 box((0,0,z),(1.54,.088,.085),oak,.008)
for z in [1.1,1.69]:
 line([(-.72,0,z),(.72,0,z)],.012,steel)
 for x in [-.51,-.17,.17,.51]:
  for side in (-1,1):
   box((x,side*.012,z-.032),(.019,.012,.084),oak,.002)
  for n in range(3):
   line([(x-.016,(.016+n*.001)*cos(i*pi/8),z-.036+.015*sin(i*pi/8)) for i in range(17)],.0014,black)
for y in [-.197,-.072,.053,.178]:
 box((0,y,.576),(1.51,.121,.046),oak)
for x in [-.68,.68]:
 for y in [-.197,-.072,.053,.178]:
  lathe([(.006,.598),(.006,.601),(0,.602)],steel,x,y,n=16)
for sign in [-1,1]:
 x=sign*.71
 for z in [.595,1.774]:
  line([(x,0,z),(x-sign*.13,0,z+(.122 if z<1 else -.122))],.011,black)
 for y in [-.247,.247]:
  lathe([(.014,.092),(.014,.104),(0,.104)],gold,x,y,n=6)
finish("Rack")
for sign in [-1,1]:
 # pivot at local origin
 angle=sign*.217
 def P(x,y,z):
  return (x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z+sign*.002)
 v=[P(x,y,z) for z in [-.0016,.0016] for x,y in [(-.011,-.022),(.01,-.022),(.009,.051),(.003,.149),(-.003,.128),(-.011,.036)]]
 o=mesh(v,[(5,4,3,2,1,0),(6,7,8,9,10,11)]+[(i,(i+1)%6,(i+1)%6+6,i+6) for i in range(6)],steel)
 mod=o.modifiers.new("Edge",'BEVEL');mod.width=.001;mod.segments=3
 b.context.view_layer.objects.active=o;b.ops.object.modifier_apply(modifier=mod.name)
 line([P(0,-.013,0),P(.002*sign,-.05,0),P(.014*sign,-.066,0)],.006,black)
 line([P(sign*.014+.029*cos(i*pi/32),-.103+.037*sin(i*pi/32),0) for i in range(65)],.0063,black)
 line([P(sign*.014+.029*cos(i*pi/32),-.103+.037*sin(i*pi/32),.004) for i in range(65)],.001,gold)
 if sign==1:
  lathe([(.009,-.007),(.01,.006),(.008,.009),(0,.009)],gold,n=36)
  box((0,0,.009),(.012,.002,.001),black,.0004)
 for k in range(6):
  line([P(-.006,-.046-k*.002,.002),P(.005,-.046-k*.002,.002)],.00058,gold)
 for k in range(48):
  a=(k+.5)*pi/24
  line([P(sign*.014+(.029+d)*cos(a),-.103+(.037+d)*sin(a),.0056) for d in (-.003,.003)],.00038,gold)
 line([P(-.008,-.009,.002),P(-.008,.032,.002),P(.002,.143,.002)],.00065,steel)
 for a in range(16):
  ball(P(.019*cos(a*pi/8)*.32,.006*sin(a*pi/8),.007),(.0006,)*3,gold)
 finish("ShearA" if sign==1 else "ShearB")
# Gusseted white paper pouch with heat crimp and folded corners.
for sign in (-1,1):
 v=[]
 for j in range(81):
  t=j/80
  for i in range(81):
   u=i/40-1
   bulge=(1-u**6)**.65*sin(pi*min(1,t*1.12))**.25
   wrinkle=.0007*sin(u*15+t*7)+.00032*sin(t*41+u*6)+.0003*sin(u*42+t*14)
   for a,h,w in [(1,.135,.28),(-1,.11,.29),(1,.81,-.24),(-1,.71,-.18),(-1,.46,.32)]:
    distance=t-h-w*(1-a*u)
    wrinkle-=.0048*math.exp(-((distance/.024)**2+((a*u-.85)/.32)**2))
   wrinkle+=.004*math.exp(-((t-.05)/.024)**2)
   wrinkle-=.003*math.exp(-((t-.084)/.023)**2)
   v.append((u*(.057-.005*bulge),sign*bulge*(.024+wrinkle)+.002*sin(6*u+t),.164*t+.002*sin(4*u)*t))
 f=[(i,i+1,i+82,i+81) for i in range(6480) if i%81!=80]
 o=mesh(v,[tuple(reversed(a)) if sign>0 else a for a in f],paper)
 for poly in o.data.polygons:poly.use_smooth=True
 texture(o,[(i%81/80,i//81/80) for i in range(6561)])
for z in [.148,.152,.156,.16]:
 line([(i*.0035,.002*sin(6*i/16+1),z+.002*sin(i/4)) for i in range(-16,17)],.00075,paper)
for i in range(-27,28):
 x=i*.002
 line([(x,.002*sin(6*x/.057+1)-.0006,z+.002*sin(4*x/.057)) for z in [.147,.162]],.0003,paper)
for sign in [-1,1]:
 for i in range(28):
  line([(sign*.057,.002*sin(6*sign+t),.164*t+.002*sin(4*sign)*t) for t in (i/28,(i+.55)/28)],.00065,paper)
# Folded lower seam, embossed label and stitched paper edging.
for z in [.008,.012,.137]:
 line([(u*.057,-(1-u**6)**.65*sin(pi*z/.146)**.25*.024+.002*sin(6*u+z/.164)-.001,z) for u in (i/40 for i in range(-40,41))],.00065,paper)
for j in [-1,1]:
 line([(j*.054,-.006,.011),(j*.048,-.015,.026),(j*.04,-.022,.032)],.00055,paper)
finish("Pouch")
canvas=material("Waxed canvas",(.34,.26,.155),0,.87)
trim=material("Harness leather",(.072,.029,.015),0,.42)
thread=material("Linen stitch",(.65,.46,.25))
# Soft rectangular carryall with pinched corners, rolled seams and twin handles.
def skin(a,t):
 c,s=cos(a),sin(a)
 x=.213*math.copysign(abs(c)**.44,c)
 y=.105*math.copysign(abs(s)**.51,s)
 f=.84+.165*sin(pi*t)**.48+.014*sin(13*a+t*8)*sin(3*t)
 folds=.006*sin(6*a+12*t)+.002*sin(17*a-23*t)
 return (x*f,y*f+folds*sin(pi*t),.018+.222*t+.004*sin(5*a)*t)
v=[skin(i*pi/64,j/36) for j in range(37) for i in range(128)]
o=mesh(v,[(i,i-i%128+(i+1)%128,i-i%128+(i+1)%128+128,i+128) for i in range(4608)],canvas)
for face in o.data.polygons:face.use_smooth=True
texture(o,[(i%128/32,i//128/36) for i in range(len(v))])
box((0,0,.022),(.374,.184,.034),trim,.015)
box((0,0,.232),(.372,.185,.022),canvas,.01)
for t in [.055,.935,.997]:
 line([skin(i*pi/64,t) for i in range(129)],.004,trim)
for side in [-1,1]:
 for x in [-.111,.111]:
  pts=[(x,side*(.092+.021*sin(t*pi)**.5),.03+.204*t) for t in (j/24 for j in range(25))]
  for d in range(-3,4):line([(x+d*.004,y,z) for x,y,z in pts],.004,trim)
  for d in [-.012,.012]:
   for i in range(0,24,2):line([(x+d,y+side*.004,z) for x,y,z in pts[i:i+2]],.0008,thread)
  for z in [.045,.214]:ball((x,side*.106,z),(.005,.004,.005),gold)
  line([(x+.014*cos(i*pi/16),side*.092,.241+.018*sin(i*pi/16)) for i in range(33)],.003,gold)
 line([(.111*cos(a),side*(.092-.023*sin(a)),.255+.104*sin(a)) for a in (i*pi/48 for i in range(49))],.009,trim)
 box((0,side*.115,.137),(.138,.012,.082),trim,.006)
 for z in [.104,.169]:
  for i in range(14):
   x=-.061+i*.009
   line([(x,side*.122,z),(x+.005,side*.122,z)],.0006,thread)
 for x in [-.056,.056]:
  ball((x,side*.122,.137),(.005,.002,.005),gold)
for i in range(78):
 box((-.168+i*.00435,.001*(-1)**i,.246),(.003,.008,.004),gold,.001)
box((.158,0,.251),(.028,.014,.006),gold,.002)
line([(.161,0,.255),(.134,0,.266),(.122,0,.261)],.003,trim)
finish("Carryall")
for filename,names in [('rack',['Rack']),('scissors',['ShearA','ShearB']),('white-bag',['Pouch']),('large-bag',['Carryall'])]:
 b.ops.object.select_all(action='DESELECT')
 for name in names:b.data.objects[name].select_set(True)
 b.ops.export_scene.gltf(filepath=os.path.abspath('public/art/garden/'+filename+'.glb'),export_format='GLB',export_yup=True,use_selection=True)
