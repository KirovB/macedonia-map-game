import json,math,numpy as np
from PIL import Image
from scipy import ndimage as nd
from shapely.geometry import shape,Polygon,MultiPolygon
from shapely.ops import unary_union
G='/tmp/geo/'
X0,X1,Y0,Y1=567,580,376,388
big=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),np.float32)
for x in range(X0,X1+1):
  for y in range(Y0,Y1+1):
    a=np.asarray(Image.open(f'{G}z10/{x}-{y}.png').convert('RGB')).astype(np.float32)
    big[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
# common lon/lat grid: 1/400 deg lon-ish. world scale 6.2/deg lat
W,S,E,N=19.60,40.28,23.88,42.94
PPD=1000
cw=math.cos(math.radians(41.61))
w=int((E-W)*cw*PPD);h=int((N-S)*PPD)
lon=W+(np.arange(w)+.5)/w*(E-W);lat=N-(np.arange(h)+.5)/h*(N-S)
n=1024*256
px=(lon+180)/360*n-X0*256-.5
py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-Y0*256-.5
PY,PX=np.meshgrid(py,px,indexing='ij')
dem=nd.map_coordinates(nd.gaussian_filter(big,1.2),[PY,PX],order=1)
np.save(G+'dem.npy',dem);json.dump(dict(W=W,S=S,E=E,N=N,w=w,h=h),open(G+'grid.json','w'))
print(w,h,dem.min(),dem.max())
def idx(lo,la):return int((N-la)/(N-S)*h),int((lo-W)/(E-W)*w)
for nm,lo,la in(('ohrid',20.73,41.04),('prespa',21.02,40.90),('dojran',22.73,41.21)):
  i,j=idx(lo,la);z=dem[i,j];m=nd.label(np.abs(dem-z)<1.5)[0];k=m==m[i,j];ys,xs=np.where(k);print(nm,z,k.sum(),lon[xs.min()],lon[xs.max()],lat[ys.max()],lat[ys.min()])
d=json.load(open(G+'adm1.json'));f=[x for x in d['features'] if x['properties'].get('adm0_a3')=='MKD']
nuts={x['properties']['id']:shape(x['geometry']) for x in json.load(open(G+'nuts.json'))['features'] if str(x['properties']['id']).startswith('MK')}
ids={'MK005':'pelagoniski','MK003':'jugozapaden','MK004':'jugoistocen','MK001':'vardarski','MK002':'istocen','MK006':'poloski','MK008':'skopski','MK007':'severoistocen'}
print({k:[round(v,2) for v in g.bounds] for k,g in nuts.items()})
reg={v:[] for v in ids.values()}
for x in f:
  g=shape(x['geometry']).buffer(0)
  best=max(nuts,key=lambda k:nuts[k].intersection(g).area);reg[ids[best]].append(g)
polys={}
for k,v in reg.items():
  u=unary_union([g.buffer(.002) for g in v]).buffer(-.002)
  if isinstance(u,MultiPolygon):print(k,'multi',[round(p.area,4) for p in u.geoms]);u=max(u.geoms,key=lambda p:p.area)
  polys[k]=Polygon(u.exterior);print(k,len(v),len(u.exterior.coords),round(u.area,3))
import pickle;pickle.dump(polys,open(G+'polys.pkl','wb'))
c=unary_union([p.buffer(.003) for p in polys.values()]).buffer(-.003);print(c.geom_type,c.bounds,len(c.exterior.coords) if c.geom_type=='Polygon' else 0)
