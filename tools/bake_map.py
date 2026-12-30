import json,math,pickle,heapq,base64,numpy as np,shapely
from PIL import Image,ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
from skimage import measure
from skimage.graph import MCP_Geometric
R='/home/user/macedonia-map-game/';G='/tmp/geo/'
g=json.load(open(G+'grid.json'));W,S,E,N,w,h=[g[k] for k in('W','S','E','N','w','h')]
dem=np.load(G+'dem.npy');polys=pickle.load(open(G+'polys.pkl','rb'))
rng=np.random.default_rng(7)
def P(lo,la):return((lo-W)/(E-W)*w,(N-la)/(N-S)*h)
def LL(x,y):return(W+x/w*(E-W),N-y/h*(N-S))
def raster(geom,ss=1):
  im=Image.new('L',(w,h),0);d=ImageDraw.Draw(im)
  for p in(geom.geoms if hasattr(geom,'geoms') else[geom]):d.polygon([P(*c) for c in p.exterior.coords],fill=255)
  return np.asarray(im)>0
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---- regions, simplified as a coverage
names=['skopski','jugozapaden','pelagoniski','poloski','vardarski','istocen','jugoistocen','severoistocen']
lab=np.zeros((h,w),np.uint8)
for i,k in enumerate(names):lab[raster(polys[k].buffer(.0008))]=i+1
country=nd.gaussian_filter(nd.binary_fill_holes(lab>0).astype(np.float32),4)>.5
ii=nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True);lab=lab[ii[0],ii[1]]
# smooth inner borders by vote
votes=np.stack([nd.gaussian_filter((lab==i+1).astype(np.float32),5) for i in range(8)]);lab=votes.argmax(0)+1;del votes
sd=nd.distance_transform_edt(country)-nd.distance_transform_edt(~country)
edge=np.zeros((h,w),bool)
edge[:,1:]|=lab[:,1:]!=lab[:,:-1];edge[1:]|=lab[1:]!=lab[:-1]
bd=nd.distance_transform_edt(~edge)
# ---- lakes (flat areas in the elevation data)
lakes={};lakemask=np.zeros((h,w),np.uint8)
for n,(nm,lo,la) in enumerate((('ohrid',20.73,41.04),('prespa',21.02,40.90),('dojran',22.73,41.21))):
  x,y=map(int,P(lo,la));z=dem[y,x];m=nd.label(np.abs(dem-z)<1.5)[0];m=nd.binary_fill_holes(m==m[y,x]);m=nd.gaussian_filter(m.astype(np.float32),3)>.5;lakemask[m]=n+1;lakes[nm]=(m,float(z))
anylake=lakemask>0
# ---- rivers from flow accumulation
q=3;dl=dem[::q,::q].copy();H,Wd=dl.shape
dl+=rng.random(dl.shape)*.01
import os
if os.path.exists(G+'km2.npz'):
  _c=np.load(G+'km2.npz');recv=_c['recv'];km2=_c['km2']
else:
  order=[];recv=np.full(H*Wd,-1,np.int64);seen=np.zeros((H,Wd),bool);fz=dl.copy();hp=[]
  for y in range(H):
    for x in(0,Wd-1):heapq.heappush(hp,(fz[y,x],y,x));seen[y,x]=1
  for x in range(Wd):
    for y in(0,H-1):
      if not seen[y,x]:heapq.heappush(hp,(fz[y,x],y,x));seen[y,x]=1
  nb=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
  while hp:
    z,y,x=heapq.heappop(hp);order.append(y*Wd+x)
    for a,b in nb:
      yy,xx=y+a,x+b
      if 0<=yy<H and 0<=xx<Wd and not seen[yy,xx]:
        seen[yy,xx]=1;zz=max(dl[yy,xx],z+1e-4);recv[yy*Wd+xx]=y*Wd+x;heapq.heappush(hp,(zz,yy,xx))
  acc=np.ones(H*Wd)
  for i in reversed(order):
    if recv[i]>=0:acc[recv[i]]+=acc[i]
  cell=(111.2/1000*q)**2;km2=(acc*cell).reshape(H,Wd)
  np.savez(G+'km2.npz',recv=recv,km2=km2)
rivim=np.zeros((h,w),np.float32);TH=420
ch=km2>TH;ups=np.zeros(H*Wd,int)
for i in np.flatnonzero(ch):
  if recv[i]>=0:ups[recv[i]]+=1
img=Image.new('L',(w,h),0);d=ImageDraw.Draw(img);rivers=[]
for i in np.flatnonzero(ch.ravel()&(ups!=1)):
  # walk each reach
  j=i;pts=[]
  while j>=0:
    pts.append((j%Wd*q,j//Wd*q,km2.ravel()[j]));j=recv[j]
    if j>=0 and ups[j]>1:
      pts.append((j%Wd*q,j//Wd*q,km2.ravel()[j]));break
  if len(pts)<8:continue
  a=np.array(pts,float);xy=nd.gaussian_filter1d(a[:,:2],4,axis=0,mode='nearest');xy[0]=a[0,:2];xy[-1]=a[-1,:2]
  wd=np.clip(1.6+1.35*np.log2(a[:,2].mean()/TH),2,8.5)
  rivers.append((float(a[-1,2]),xy))
  d.line([tuple(p) for p in xy],fill=255,width=int(round(wd)),joint='curve')
riv=nd.gaussian_filter(np.asarray(img).astype(np.float32)/255,.9);riv[anylake]=0
rivnear=np.exp(-(nd.distance_transform_edt(riv<.4)/14)**2)
# ---- roads
towns=dict(skopje=(21.43,41.985,3),tetovo=(20.975,42.0,2),gostivar=(20.91,41.80,1.3),kicevo=(20.96,41.51,1),debar=(20.53,41.52,.8),struga=(20.68,41.185,1.2),ohrid=(20.815,41.13,1.6),resen=(21.01,41.09,.8),bitola=(21.335,41.03,2.2),prilep=(21.555,41.345,1.8),krusevo=(21.25,41.37,.7),veles=(21.78,41.715,1.6),kavadarci=(22.01,41.433,1.3),negotino=(22.09,41.485,.9),stip=(22.19,41.74,1.6),kocani=(22.41,41.915,1.3),berovo=(22.85,41.705,.8),delcevo=(22.775,41.965,.8),strumica=(22.64,41.44,1.5),radovis=(22.465,41.637,.9),gevgelija=(22.50,41.14,.9),dojran=(22.70,41.185,.6),kumanovo=(21.715,42.13,1.9),kratovo=(22.18,42.08,.7),kpalanka=(22.33,42.205,.8),makbrod=(21.215,41.515,.7),demirh=(21.2,41.4,0))
towns.pop('demirh')
links='skopje-tetovo tetovo-gostivar gostivar-kicevo kicevo-ohrid ohrid-struga struga-debar gostivar-debar ohrid-resen resen-bitola bitola-prilep prilep-krusevo prilep-veles veles-skopje skopje-kumanovo kumanovo-kpalanka kumanovo-kratovo veles-stip stip-kocani kocani-delcevo delcevo-berovo berovo-strumica stip-radovis radovis-strumica strumica-dojran dojran-gevgelija gevgelija-negotino negotino-kavadarci negotino-veles kicevo-makbrod makbrod-prilep'.split()
rq=4;ds=nd.gaussian_filter(dem,3)[::rq,::rq];gy,gx=np.gradient(ds);sl=np.hypot(gx,gy)/(111.2*rq)
cost=1+sl*26+anylake[::rq,::rq]*400+(~nd.binary_erosion(country,iterations=8))[::rq,::rq]*300
rim=Image.new('L',(w*2,h*2),0);dr=ImageDraw.Draw(rim)
for l in links:
  a,b=l.split('-');A=[int(v/rq) for v in P(*towns[a][:2])][::-1];B=[int(v/rq) for v in P(*towns[b][:2])][::-1]
  m=MCP_Geometric(cost);m.find_costs([A],[B]);p=np.array(m.traceback(B),float)
  p=nd.gaussian_filter1d(p,2.2,axis=0,mode='nearest')*rq*2
  dr.line([(x,y) for y,x in p],fill=255,width=6,joint='curve')
road=np.asarray(rim.resize((w,h),Image.BOX)).astype(np.float32)/255;road*=~anylake
# ---- heights (world units)
z=nd.gaussian_filter(dem,2.2);hh=np.clip(z,0,None)/2750;hh=1.22*hh**1.12+.05
hh-=nd.gaussian_filter(np.minimum(riv*1.4,1),2)*.02
for m,zz in lakes.values():
  lv=1.22*(zz/2750)**1.12+.05;di=nd.distance_transform_edt(m);do=nd.distance_transform_edt(~m)
  hh=np.where(m,lv-.015-.10*smooth(0,45,di),hh);k=(~m)&(do<9);hh=np.where(k,np.maximum(hh,lv+.012*np.minimum(1,do/3)),hh)
marks=dict(skopski=(21.44,42.005),jugozapaden=(20.84,41.13),pelagoniski=(21.36,41.06),poloski=(20.985,42.065),vardarski=(21.98,41.50),istocen=(22.43,41.86),jugoistocen=(22.62,41.33),severoistocen=(21.93,42.20))
yy,xx=np.mgrid[0:h,0:w]
for k,(lo,la) in marks.items():
  x,y=P(lo,la);r=np.hypot(xx-x,yy-y)/ (1000/6.2)   # world units
  core=hh[(r<.36)&~anylake].mean();t=(1-smooth(.34,.85,r))*(~anylake);hh=hh*(1-t)+core*t
# ---- albedo
def noise(s,seed):
  r=np.random.default_rng(seed).random((int(h/s)+4,int(w/s)+4));a=nd.zoom(r,s,order=3)[:h,:w];return a
n1=noise(90,1)*.6+noise(38,2)*.3+noise(14,3)*.1;n2=noise(26,4)*.6+noise(9,5)*.4;n3=noise(5,6)
gy,gx=np.gradient(nd.gaussian_filter(dem,2));slope=np.hypot(gx,gy)/111.2
C=lambda s:np.array([int(s[i:i+2],16) for i in(0,2,4)],np.float32)
def mix(a,b,t):return a*(1-t[...,None])+b*t[...,None]
alb=mix(C('a9c65c'),C('8fb651'),smooth(.35,.65,n1))
alb=mix(alb,C('d2c56f'),.6*smooth(.52,.7,noise(60,8)))
# field patches
flat=smooth(.075,.03,nd.gaussian_filter(slope,9))*smooth(1050,800,dem)
M=12500;ps=np.stack([rng.random(M)*w,rng.random(M)*h],1)
ang=noise(170,9)*math.pi*2.2
def rot(x,y,a):return np.stack([x*np.cos(a)+y*np.sin(a),(-x*np.sin(a)+y*np.cos(a))],-1)
# anisotropic cells inside blocks, each block has one angle
blk=cKDTree(np.stack([rng.random(900)*w,rng.random(900)*h],1));pt=np.stack([xx.ravel(),yy.ravel()],1)
bi=blk.query(pt,workers=-1)[1].reshape(h,w);ba=rng.random(900)*math.pi;a=ba[bi]
u=xx*np.cos(a)+yy*np.sin(a);v=-xx*np.sin(a)+yy*np.cos(a)
fu=np.floor(u/27+(np.floor(v/13)*.37)%1);fv=np.floor(v/13)
hsh=lambda a,b,c:np.modf(np.abs(np.sin(a*127.1+b*311.7+c*74.7)*43758.5453))[0]
f=hsh(fu,fv,bi);pal=np.stack([C(s) for s in('efcf72','e6bd58','c8d568','9fc455','7db04a','b98d58','d9dc86','8cbb58','f1dc92','a4783f')])
fc=pal[(f*len(pal)).astype(int)]
rows=.94+.06*np.sign(np.sin(v*1.6));fc=fc*rows[...,None]
eu=np.modf(u/27+(np.floor(v/13)*.37)%1)[0]%1;ev=np.modf(v/13)[0]%1
hed=np.maximum((eu<.07),(ev<.13)).astype(np.float32);bb=np.zeros((h,w),bool);bb[:,1:]|=bi[:,1:]!=bi[:,:-1];bb[1:]|=bi[1:]!=bi[:-1]
hed=np.maximum(hed,nd.binary_dilation(bb,iterations=1));fc=mix(fc,C('719f47'),hed*.75)
alb=mix(alb,fc,flat*smooth(.40,.48,n2*.5+n1*.5+.12))
# forests on slopes
forest=smooth(.05,.13,nd.gaussian_filter(slope,4)+(n1-.5)*.12)*smooth(1950,1600,dem+(n2-.5)*350)*smooth(.33,.5,n2*.45+n1*.55)
fcol=mix(C('6fa04a'),C('3f7a45'),smooth(700,1500,dem));fcol=fcol*(.88+.24*n3)[...,None]
alb=mix(alb,fcol,forest*.92)
alp=smooth(1550,1950,dem+(n2-.5)*300);alb=mix(alb,C('b9b975'),alp*.85)
rock=np.maximum(smooth(1950,2350,dem+(n2-.5)*320),smooth(.42,.62,slope)*.7);alb=mix(alb,C('b5a48f')*(.9+.2*n3)[...,None],rock)
snow=smooth(2080,2280,dem+(n2-.5)*330);alb=mix(alb,C('fbfbf8'),snow)
alb=mix(alb,C('7fb552'),rivnear*.5*(~anylake))
alb=mix(alb,C('fff3d2'),road*.95)
for k,(lo,la,s) in towns.items():
  x,y=P(lo,la);r=np.hypot(xx-x,yy-y);t=smooth(26*s**.5,14*s**.5,r+(n2-.5)*16)*(~anylake);alb=mix(alb,C('e9d3a4'),t*.8)
shore=nd.distance_transform_edt(~anylake);alb=mix(alb,C('f6e3b0'),smooth(7,2,shore)*(~anylake))
lkd=nd.distance_transform_edt(anylake);lc=mix(C('6fd3cf'),C('1f7fae'),smooth(0,55,lkd));alb=np.where(anylake[...,None],lc,alb)
alb=mix(alb,C('2f9fd0'),np.clip(riv*1.25,0,1))
# baked soft occlusion + warm/cool modelling
occ=0
for s,k in((5,.9),(16,.7),(45,.5)):occ=occ+np.clip((nd.gaussian_filter(hh,s)-hh)*k*9,-.35,.6)
occ=np.where(anylake,0,occ);sh=np.clip(occ,0,.55)[...,None];li=np.clip(-occ,0,.4)[...,None]
clean=alb.copy()
alb=alb*(1-sh*np.array([.62,.55,.38]));alb=alb+(255-alb)*li*np.array([.30,.27,.16])
alb*=(.975+.05*n3)[...,None]
# surroundings: pale clay
lum=(clean*[.3,.59,.11]).sum(-1)
clay=mix(C('e9dcc0'),C('f7efdc'),smooth(200,2000,dem));clay=clay*(1-sh*.26)+(255-clay*(1-sh*.26))*li*.25
clay=mix(clay,C('b9d3d2'),np.clip(riv,0,1)*.9);clay=np.where(anylake[...,None],mix(C('bfe0dc'),C('9dcbd3'),smooth(0,40,lkd)),clay)
# ---- crop country
pad=.05;b=(20.4442-pad,40.8494-pad,23.0096+pad,42.3703+pad)
x0,y1=map(int,P(b[0],b[1]));x1,y0=map(int,P(b[2],b[3]))
cb=[*LL(x0,y1),*LL(x1,y0)];sl_=np.s_[y0:y1,x0:x1]
al=np.clip(.5+sd/6,0,1)*255
rgba=np.dstack([np.clip(alb,0,255),al])[sl_].astype(np.uint8);im=Image.fromarray(rgba,'RGBA').resize((2048,int(2048*(y1-y0)/(x1-x0))),Image.LANCZOS)
im.save(R+'src/assets/map/land.webp',quality=86,exact=True,method=6);print('land',im.size)
Image.fromarray(np.clip(clay,0,255).astype(np.uint8)).resize((1280,int(1280*h/w)),Image.LANCZOS).save(R+'src/assets/map/around.webp',quality=80,method=6)
msk=np.dstack([lab*28,np.clip(bd*8,0,255),lab*0])[sl_].astype(np.uint8)
Image.fromarray(msk).resize((1024,int(1024*(y1-y0)/(x1-x0))),Image.NEAREST).save(R+'src/assets/map/regions.png',optimize=True)
def pack(a,nx):
  ny=int(round(nx*a.shape[0]/a.shape[1]));yy=np.linspace(0,a.shape[0]-1,ny);xx=np.linspace(0,a.shape[1]-1,nx);s=nd.map_coordinates(nd.gaussian_filter(a,1.2),np.meshgrid(yy,xx,indexing='ij'),order=1)
  u=np.clip(s/1.6*65535,0,65535).astype('<u2');d=np.diff(np.concatenate([np.zeros((ny,1),'<u2'),u],1).astype(np.int32),axis=1).astype('<i2')
  return dict(nx=nx,ny=ny,max=1.6,data=base64.b64encode(d.tobytes()).decode())
hc=pack(hh[sl_],340);ha=pack(hh,190)
fm=forest*(1-np.clip(road*2,0,1))*(~anylake)*(riv<.2)*(sd>8)*(snow<.2)
for k,(lo,la) in marks.items():
  x,y=P(lo,la);fm*=np.hypot(xx-x,yy-y)>.55*1000/6.2
for k,(lo,la,s) in towns.items():
  x,y=P(lo,la);fm*=np.hypot(xx-x,yy-y)>24*s**.5
trees=[]
pr=(fm**1.3)[sl_];tot=pr.sum();ys,xs=np.where(rng.random(pr.shape)<pr*9000/tot)
# keep a minimum spacing
t=cKDTree(np.stack([xs,ys],1));kill=set()
for a_,b_ in t.query_pairs(5.5):
  if a_ not in kill:kill.add(b_)
for i,(x,y) in enumerate(zip(xs,ys)):
  if i in kill:continue
  lo,la=LL(x+x0,y+y0);trees.append((round(lo,4),round(la,4),int(np.clip(dem[y+y0,x+x0]/10,0,255))))
print('trees',len(trees))
houses=[]
for k,(lo,la,s) in towns.items():
  X,Y=P(lo,la);n=int(9+13*s);got=[];tries=0
  while len(got)<n and tries<3000:
    tries+=1;r=abs(rng.normal())*17*s**.5;t_=rng.random()*6.283;x,y=X+r*math.cos(t_),Y+r*math.sin(t_);i,j=int(y),int(x)
    if anylake[i,j] or riv[i,j]>.1 or sd[i,j]<9 or road[i,j]>.5:continue
    if any((x-a)**2+(y-b_)**2<8.5**2 for a,b_ in got):continue
    if any(math.hypot(*(np.array(P(*m))-(x,y)))<.40*1000/6.2 for m in marks.values()):continue
    got.append((x,y));lo_,la_=LL(x,y);houses.append((round(lo_,4),round(la_,4),round(float(rng.random()),2)))
print('houses',len(houses))
def contour(m,tol,mn=30):
  out=[]
  for c in measure.find_contours(nd.gaussian_filter(np.pad(m,1).astype(np.float32),1.5),.5):
    if len(c)<mn:continue
    p=Polygon([(x-1,y-1) for y,x in c]).simplify(tol);out.append(p)
  return max(out,key=lambda p:p.area)
rd=lambda ring,k=4:[[round(a,k),round(b,k)] for a,b in ring]
out=contour(sd>0,1.0);outline=rd([LL(*c) for c in out.exterior.coords[:-1]])
regs=[contour((lab==i+1)&country,0) for i in range(8)]
regs=shapely.coverage_simplify(regs,60) if False else [r.simplify(2.2) for r in regs]
regd={k:rd([LL(*c) for c in r.exterior.coords[:-1]]) for k,r in zip(names,regs)}
lk={k:rd([LL(*c) for c in contour(m&country,1.2).exterior.coords[:-1]]) for k,(m,_) in lakes.items()}
lv={k:round(1.22*(zz/2750)**1.12+.05,4) for k,(_,zz) in lakes.items()}
rivers.sort(key=lambda r:-r[0]);rs=[]
for a_,xy in rivers:
  l=LineString(xy).simplify(2.5);c=[LL(*p) for p in l.coords];ins=[country[min(h-1,int(y)),min(w-1,int(x))] for x,y in l.coords]
  c=[p for p,i in zip(c,ins) if i]
  if len(c)>3:rs.append(dict(km2=round(a_),points=rd(c)))
js='// Generated by tools/bake_map.py from open elevation and boundary data. Do not edit by hand.\n'
for k,v in dict(LAND_BOUNDS=[round(v,5) for v in cb],AROUND_BOUNDS=[W,S,E,N],REGION_ORDER=names,LANDMARK_POS=marks,OUTLINE=outline,REGION_POLYGONS=regd,LAKE_POLYGONS=lk,LAKE_LEVEL=lv,RIVER_LINES=rs,TREES=[v for t in trees for v in t],HOUSES=[v for t in houses for v in t],LAND_HEIGHTS=hc,AROUND_HEIGHTS=ha).items():js+=f'export const {k} = {json.dumps(v,separators=(",",":"))};\n'
open(R+'src/data/geo.js','w').write(js);print('geo.js',len(js),'outline',len(outline),{k:len(v) for k,v in regd.items()},'rivers',[(r['km2'],len(r['points'])) for r in rs],lv)
