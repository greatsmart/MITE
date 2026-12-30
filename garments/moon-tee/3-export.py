import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np, math, json, struct
D=np.load('final.npz'); P,N,U,th,tn=(D[k].astype(float) for k in('P','N','U','th','tn')); G={k[2:]:D[k] for k in D.files if k.startswith('g_')}
# inside face of the cloth: same mesh, pushed in and turned over
body=np.vstack([G['black'],G['panel'],G['patch']]); cu=U[G['panel']].mean(1)
nb=len(P); Pi=P-N*.16; 
def inner(T): return T[:,::-1]+nb
shell=lambda T:T[(T<nshell).all(1)]
nshell=int(np.load('nbody.npy'))
G['black']=np.vstack([G['black'],inner(shell(G['black'])),inner(shell(G['patch']))]); G['lining']=inner(shell(G['panel']))
P=np.vstack([P,Pi[:nshell]]);N=np.vstack([N,-N[:nshell]]);U=np.vstack([U,U[:nshell]*[-1,1]])
allT=np.vstack([v for k,v in G.items() if k!='neckprint'])
bvh=BVHTree.FromPolygons([Vector(p) for p in P],[tuple(map(int,t)) for t in allT],epsilon=0)
S=72; i=np.arange(S)+.5; z=np.sqrt(1-i/S); r=np.sqrt(i/S); a=i*2.399963; L=np.c_[r*np.cos(a),r*np.sin(a),z]
ao=np.ones(len(P))
for v in range(len(P)):
    n=N[v]; t=np.cross(n,[0,0,1] if abs(n[2])<.9 else [1,0,0]); t/=np.linalg.norm(t); b=np.cross(n,t); d=L@np.stack([t,b,n]); o=Vector(P[v]+n*.12); h=0
    for q in d:
        k=bvh.ray_cast(o,Vector(q),32)
        if k[3] is not None: h+=1-.7*min(1,k[3]/32)
    ao[v]=1-h/S
print('ao',ao.min(),np.percentile(ao,[5,50,95]))
# metres-ish: 10 cm = 1 unit, y up, front to +z, centred
def cv(X,pt=True):
    Y=np.c_[X[:,0],X[:,2],-X[:,1]]; return (Y-[0,38,0])/10 if pt else Y
buf=b'';bv=[];ac=[];meshes=[]
def put(A,ct,ty,tg=None,mm=False):
    global buf
    while len(buf)%4: buf+=b'\0'
    bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':A.nbytes,**({'target':tg} if tg else{})}); buf+=A.tobytes()
    e={'bufferView':len(bv)-1,'componentType':ct,'count':len(A),'type':ty}
    if mm: e['min']=A.min(0).tolist();e['max']=A.max(0).tolist()
    ac.append(e); return len(ac)-1
mats=[];nodes=[]
def prim(name,T):
    u,inv=np.unique(T,return_inverse=True); inv=inv.reshape(T.shape); uv=U[u].copy()
    if name=='panel': uv=np.c_[(uv[:,0]*100+17)/34,1-(uv[:,1]*100+1)/60.5]
    elif name=='patch': uv=np.c_[(uv[:,0]*100-14)/14,1-(uv[:,1]*100-2)/14]
    elif name=='neckprint': uv=np.c_[uv[:,0],1-uv[:,1]]
    elif name=='rib': uv=np.c_[uv[:,0]/.6,uv[:,1]*4]
    else: uv=np.c_[(uv[:,0]+.55)/1.2,(.8-uv[:,1])/1.2]
    c=np.round(np.clip(ao[u],0,1)*255).astype('u1'); c=np.c_[c,c,c,np.full(len(c),255,'u1')]
    at={'POSITION':put(cv(P[u]).astype('f4'),5126,'VEC3',34962,True),'NORMAL':put(cv(N[u],False).astype('f4'),5126,'VEC3',34962),'TEXCOORD_0':put(uv.astype('f4'),5126,'VEC2',34962),'COLOR_0':put(c,5121,'VEC4',34962)}
    ac[at['COLOR_0']]['normalized']=True
    mats.append({'name':name}); meshes.append({'name':name,'primitives':[{'attributes':at,'indices':put(inv.astype('u4').ravel(),5125,'SCALAR',34963),'material':len(mats)-1}]}); nodes.append({'name':name,'mesh':len(meshes)-1})
for k,v in G.items(): prim(k,v)
q=cv(th.reshape(-1,3)).astype('f4'); mats.append({'name':'thread'}); meshes.append({'name':'thread','primitives':[{'mode':1,'attributes':{'POSITION':put(q,5126,'VEC3',34962,True),'NORMAL':put(cv(tn.reshape(-1,3),False).astype('f4'),5126,'VEC3',34962)},'material':len(mats)-1}]}); nodes.append({'name':'thread','mesh':len(meshes)-1})
while len(buf)%4: buf+=b'\0'
j=json.dumps({'asset':{'version':'2.0','generator':'MITE ORIGINALS moon tee'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':mats,'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}]}).encode(); j+=b' '*(-len(j)%4)
open('tee.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(buf))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf); print(len(buf))
