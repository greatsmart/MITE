import numpy as np, math, json, sys
from scipy.spatial import Delaunay, cKDTree
from matplotlib.path import Path
D=np.load('sim.npz'); V=D['V'].copy(); F,B,TF,TB,E=(D[k] for k in('F','B','TF','TB','E')); nF=len(F)
m=(V[E[:,0]]+V[E[:,1]])/2; V[E[:,0]]=m; V[E[:,1]]=m
PW,YK=17.0,59.5
T=np.vstack([TF,TB[:,::-1]+nF])
# ---- weld for normals + light smoothing of triangle noise
weld=np.arange(len(V)); weld[E[:,1]]=E[:,0]
def normals(P,T,w):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); o=np.zeros_like(P)
    for i in range(3): np.add.at(o,w[T[:,i]],n)
    o=o[w]; return o/np.maximum(np.linalg.norm(o,axis=1),1e-9)[:,None]
from scipy.sparse import coo_matrix
wT=weld[T]; I=np.r_[wT[:,0],wT[:,1],wT[:,2]]; J=np.r_[wT[:,1],wT[:,2],wT[:,0]]
A=coo_matrix((np.ones(len(I)*2),(np.r_[I,J],np.r_[J,I])),shape=(len(V),)*2).tocsr(); A.data[:]=1; deg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
hemset=(np.r_[F,B][:,1]<.01)|False; cuffd=np.r_[F,B]
free=np.ones(len(V),bool)
bnd=np.zeros(len(V),bool)
def cuffdist(p): # signed distance to cuff line
    a=np.array([50.2,54.4]);b=np.array([40.6,35.6]);d=(b-a)/np.linalg.norm(b-a);n=np.array([d[1],-d[0]]); q=np.c_[np.abs(p[:,0]),p[:,1]]-a; t=q@d; return np.hypot(q@n,np.maximum(0,np.maximum(-t,t-np.linalg.norm(b-a))))
bnd|=(np.r_[F,B][:,1]<.01)|(cuffdist(np.r_[F,B])<.01)
nk=np.r_[D['neckF'],D['neckB']+nF]; bnd[nk]=True
for it in range(3):
    for lam in(.5,-.52):
        L=(A@V)/deg[:,None]-V; L=L[weld]; L[bnd]=0; V=V+lam*L
# ---- press the shoulder and sleeve seams flat, and calm the folds that cut through the words
flat=np.r_[F,B]; isF=np.arange(len(V))<nF
def smooth(V,w,n):
    V=V.copy()
    for _ in range(n):
        L=((A@V)/deg[:,None]-V)[weld]; V+=.6*w[:,None]*L
    return V
tl=np.array([(10,72),(27,66.6),(30.6,65.2),(33.6,63.35),(50.2,54.4)]); tl=np.array([(np.interp(t,[0,1,2,3,4],tl[:,0]),np.interp(t,[0,1,2,3,4],tl[:,1])) for t in np.linspace(0,4,400)])
q=np.c_[np.abs(flat[:,0]),flat[:,1]]; dt,_=cKDTree(tl).query(q); ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
cd=cuffdist(flat)
sm=[i for i in np.unique(E) if dt[i]<.05 and weld[i]==i]
for sg in(1,-1):
    k=np.array(sorted([i for i in sm if flat[i,0]*sg>0],key=lambda i:abs(flat[i,0]))); P0=V[k].copy(); P1=P0.copy()
    for _ in range(60): P1[1:-1]+=.5*((P1[:-2]+P1[2:])/2-P1[1:-1])
    P1[-3:]=P1[-4]+(P1[-4]-P1[-9])/5*np.array([1,2,3])[:,None]
    d,i=cKDTree(P0).query(V,k=3); g=1/np.maximum(d,1e-3); g/=g.sum(1,keepdims=True); same=np.sign(flat[:,0])==sg
    V+=(((P1-P0)[i]*g[...,None]).sum(1))*(ss(1-dt/4)*same)[:,None]; V[weld!=np.arange(len(V))]=V[weld[weld!=np.arange(len(V))]]
wt=ss(1-dt/4.5)*np.where(bnd,0,1); V=smooth(V,wt,14)
wn=ss(1-np.min(np.linalg.norm(flat[:,None]-np.array([(10,72),(-10,72)])[None],axis=2),axis=1)/7)*np.where(bnd,0,1); V=smooth(V,wn,14)
wp=.62*isF*ss((21-np.abs(flat[:,0]))/6)*ss((57-flat[:,1])/8); Vs=smooth(V,(isF&(flat[:,1]>.01)).astype(float),160)
V=V+(Vs-V)*wp[:,None]
# ---- round, even cuffs
for sg in(1,-1):
    k=np.array([i for i in range(len(V)) if cd[i]<.01 and flat[i,0]*sg>0]); Q=V[k]; c0=Q.mean(0); _,_,R3=np.linalg.svd(Q-c0); e=(Q-c0)@R3.T; an=np.arctan2(e[:,1],e[:,0])
    bs=np.column_stack([np.ones_like(an)]+[f(j*an) for j in range(1,4) for f in(np.cos,np.sin)]); dq=bs@np.linalg.lstsq(bs,Q,rcond=None)[0]-Q; print('cuff moved',np.abs(dq).max().round(2))
    d,i=cKDTree(Q).query(V,k=4); g=1/np.maximum(d,1e-3); g/=g.sum(1,keepdims=True); V+=((dq[i]*g[...,None]).sum(1))*((1-ss(cd/7))*(np.sign(flat[:,0])==sg))[:,None]
# ---- clean neckline: Fourier fit, eased into the body
NF=D['neckF'][np.argsort(F[D['neckF']][:,0])]; NB=D['neckB'][np.argsort(-B[D['neckB']][:,0])]
loop=np.r_[NF,NB[1:-1]+nF]; P=V[loop]; ctr=P.mean(0); phi=np.unwrap(np.arctan2(P[:,0]-ctr[0],-(P[:,1]-ctr[1])))
def basis(p,K=4): return np.column_stack([np.ones_like(p)]+[f(k*p) for k in range(1,K+1) for f in(np.cos,np.sin)])
C=np.linalg.lstsq(basis(phi),P,rcond=None)[0]; fit=lambda p:basis(np.atleast_1d(p))@C
dl=fit(phi)-P; kt=cKDTree(P)
d,i=kt.query(V,k=4); w=1/np.maximum(d,1e-3); w/=w.sum(1,keepdims=True); V+=((dl[i]*w[...,None]).sum(1))*np.clip(1-d[:,:1]/6,0,1)**2
N=normals(V,T,weld)
# ---- flat -> 3D
class Side:
    def __init__(s,A,T,off): s.A=A;s.T=T;s.off=off;s.k=cKDTree(A[T].mean(1))
    def __call__(s,q):
        q=np.atleast_2d(q); _,c=s.k.query(q,k=16); best=np.full(len(q),-9.); tri=np.zeros(len(q),int); W=np.zeros((len(q),3))
        for j in range(16):
            t=s.T[c[:,j]]; a,b,cc=s.A[t[:,0]],s.A[t[:,1]],s.A[t[:,2]]; v0,v1,v2=b-a,cc-a,q-a; de=v0[:,0]*v1[:,1]-v0[:,1]*v1[:,0]; u=(v2[:,0]*v1[:,1]-v2[:,1]*v1[:,0])/de; v=(v0[:,0]*v2[:,1]-v0[:,1]*v2[:,0])/de
            w=np.c_[1-u-v,u,v]; g=w.min(1); k=g>best; best[k]=g[k]; tri[k]=c[k,j]; W[k]=w[k]
        W=np.clip(W,0,1); W/=W.sum(1,keepdims=True); t=s.T[tri]+s.off; p=(V[t]*W[...,None]).sum(1); n=(N[t]*W[...,None]).sum(1); n/=np.linalg.norm(n,axis=1)[:,None]
        pr=p[:,None]-((p[:,None]-V[t])*N[t]).sum(2,keepdims=True)*N[t]; p=p*.35+.65*(pr*W[...,None]).sum(1)   # Phong tessellation keeps curves round
        return p,n
sideF,sideB=Side(F,TF,0),Side(B,TB[:,::-1],nF)
# ---- seams in the flat
def rs(P,s):
    P=np.asarray(P,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=max(2,round(L[-1]/s)); t=np.linspace(0,L[-1],n+1); return np.c_[np.interp(t,L,P[:,0]),np.interp(t,L,P[:,1])]
def bz(a,c,b,n=60):
    t=np.linspace(0,1,n)[:,None];a,b,c=map(np.array,(a,b,c));return (1-t)**2*a+2*t*(1-t)*c+t*t*b
top=np.vstack([[(10,72),(27,66.6)],bz((27,66.6),(30.6,65.4),(33.6,63.35)),[(50.2,54.4)]]); und=np.vstack([[(40.6,35.6),(34.6,38.95)],bz((34.6,38.95),(31.2,40.8),(31,36.6)),[(31,0)]])
arm=bz((29.7,65.55),(27.4,52),(31.7,40.35)); mir=lambda P:P*np.array([-1,1])
nck=lambda d:np.array([(10*math.sin(t),72-d*math.cos(t)) for t in np.linspace(-math.pi/2,math.pi/2,90)])
def offset(P,o):
    P=np.asarray(P,float); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; return P+o*np.c_[-t[:,1],t[:,0]]
yx=np.interp(YK,arm[::-1,1],arm[::-1,0]); PT=[(16+1,0),(17,YK)]
seams={'F':[('panel',[(17,0),(17,YK)]),('panel',[(-17,0),(-17,YK)]),('yoke',[(-yx,YK),(-17,YK)]),('yoke',[(-17,YK),(17,YK)]),('yoke',[(17,YK),(yx,YK)]),('arm',arm),('arm',mir(arm)),('top',top),('top',mir(top))],'B':[('arm',arm),('arm',mir(arm)),('top',top),('top',mir(top))]}
def outline(d): 
    r=np.vstack([nck(d)[44:],top[1:],[(40.6,35.6)],und[1:],[(0,0)]]); return np.vstack([r,mir(r)[::-1]])
PATCH=(-28,-14,2,16)
def mesh(side,d,key,h=.95):
    O=outline(d); pa=Path(O); pts=[]
    for c,s in((nck(d),.45),(top,.5),([(50.2,54.4),(40.6,35.6)],.6),(und,.5),([(0,0),(31,0)],.6)):
        c=rs(c,s); pts.append(c); 
        if c[0,0]>-1 or c is None: pts.append(mir(c))
    rows=[(0,.5),(.13,.6),(.32,.7),(.62,.9)]
    for n,c in seams[key]:
        for o,s in rows:
            for g in((o,-o) if o else(0,)): pts.append(offset(rs(c,.5),g) if o else rs(c,.5))
    for hh in(1.9,2.1,2.6,.25):    # hem and cuff turn-ups
        pts.append(rs([(-31,hh),(31,hh)],.7))
        for sg in(1,-1):
            a,b=np.array([50.2,54.4]),np.array([40.6,35.6]); u=(b-a)/np.linalg.norm(b-a); nn=np.array([u[1],-u[0]]); nn=nn if nn[0]<0 else -nn; q=rs([a+nn*hh,b+nn*hh],.7); pts.append(q*np.array([sg,1]))
    if key=='B':
        x0,x1,y0,y1=PATCH
        for c in([(x0,y0),(x1,y0)],[(x0,y1),(x1,y1)],[(x0,y0),(x0,y1)],[(x1,y0),(x1,y1)]): pts.append(rs(c,.5))
    P=np.vstack(pts); bd=rs(O,.1); kb=cKDTree(bd)
    inside=pa.contains_points(P); db=kb.query(P)[0]; P=P[(inside&(db>.12))|(db<.06)]
    keep=[];g={}
    for p in P:
        k=(round(p[0]/.1),round(p[1]/.1))
        if any((k[0]+a,k[1]+b) in g and np.hypot(*(g[(k[0]+a,k[1]+b)]-p))<.09 for a in(-1,0,1) for b in(-1,0,1)): continue
        g[k]=p; keep.append(p)
    P=np.array(keep)
    ys=np.arange(0,73,h*.866); I=np.array([(x+(k%2)*h/2,y) for k,y in enumerate(ys) for x in np.arange(-51,52,h)]); I=I[pa.contains_points(I)]; I=I[cKDTree(P).query(I)[0]>h*.62]
    P=np.vstack([P,I]); t=Delaunay(P).simplices; c=P[t].mean(1); ok=pa.contains_points(c); t=t[ok]
    a=P[t]; d1=a[:,1]-a[:,0];d2=a[:,2]-a[:,0]; ar=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; t=t[np.abs(ar)>2e-3]; ar=ar[np.abs(ar)>2e-3]; t[ar<0]=t[ar<0][:,::-1]
    if key=='B': t=t[:,::-1]
    X,n=side(P)
    disp=np.zeros(len(P))
    for nm,c in seams[key]:
        q=cKDTree(rs(c,.05)).query(P)[0]; disp+=-.11*np.exp(-(q/.1)**2)+.05*np.exp(-((q-.33)/.17)**2)
    ch=cuffdist(P); hy=P[:,1]
    for q in(hy,ch): disp+=-.05*np.exp(-((q-2.1)/.13)**2)+.05*np.clip((2.1-q)/.3,0,1)*(q<2.1)
    X=X+n*disp[:,None]
    return P,t,X,n
out={}
for key,side,d in(('F',sideF,9.0),('B',sideB,2.6)): out[key]=mesh(side,d,key); print(key,len(out[key][0]),len(out[key][1]))
# ---- assemble
pos=[];nor=[];uv=[];groups={'black':[],'panel':[],'patch':[]};base=0
def seamweld(X,T):
    k=np.round(X/.02).astype(int); _,inv=np.unique(k,axis=0,return_inverse=True); return inv.ravel()
Xs=np.vstack([out['F'][2],out['B'][2]]); Ts=np.vstack([out['F'][1],out['B'][1]+len(out['F'][0])])
# close the side and shoulder seams exactly
nf=len(out['F'][0]); PF,PB=out['F'][0],out['B'][0]
dd,ii=cKDTree(PB).query(PF); ed=cKDTree(np.vstack([rs(top,.05),mir(rs(top,.05)),rs(und,.05),mir(rs(und,.05))])).query(PF)[0]
pr=[(i,ii[i]+nf) for i in range(nf) if ed[i]<.05 and dd[i]<.05]; pr=np.array(pr); mid=(Xs[pr[:,0]]+Xs[pr[:,1]])/2; Xs[pr[:,0]]=mid; Xs[pr[:,1]]=mid; print('closed',len(pr))
w=np.arange(len(Xs)); w[pr[:,1]]=pr[:,0]; Ns=normals(Xs,Ts,w)
UV=np.vstack([PF,PB*np.array([-1,1])])
cF=PF[out['F'][1]].mean(1); cB=PB[out['B'][1]].mean(1)
tP=(np.abs(cF[:,0])<PW)&(cF[:,1]<YK); tb=(cB[:,0]>PATCH[0])&(cB[:,0]<PATCH[1])&(cB[:,1]>PATCH[2])&(cB[:,1]<PATCH[3])
groups['panel'].append(out['F'][1][tP]); groups['black']+=[out['F'][1][~tP],out['B'][1][~tb]+nf]; groups['patch'].append(out['B'][1][tb]+nf)
pos.append(Xs);nor.append(Ns);uv.append(UV);base=len(Xs)
def add(X,T,U,g,w=None,flip=False):
    global base
    T=T[:,::-1] if flip else T; pos.append(X); nor.append(normals(X,T,np.arange(len(X)) if w is None else w)); uv.append(U); groups.setdefault(g,[]).append(T+base); base+=len(X)
def grid(R,closed=False):
    r,c=R; f=[]
    for i in range(r-1):
        for j in range(c-1): a=i*c+j; f+=[(a,a+1,a+c+1),(a,a+c+1,a+c)]
    return np.array(f)
# turned hems: a second layer inside the edge
def turn(side,line,inn,back,splits=()):
    for a,b,g in splits or [(None,None,'black')]:
        L=line if a is None else line[(line[:,0]>=a-1e-6)&(line[:,0]<=b+1e-6)]
        rows=[];U=[]
        for h,o in((0,0.03),(-.06,-.1),(.02,-.24),(.7,-.27),(1.5,-.27),(2.15,-.22),(2.2,-.08)):
            q=L+inn*max(h,0); p,n=side(q); ti=side(L+inn*.5)[0]-side(L)[0]; ti/=np.linalg.norm(ti,axis=1)[:,None]; rows.append(p+n*o+(ti*h if h<0 else 0)); U.append(q*np.array([-1,1]) if back else q)
        X=np.vstack(rows); add(X,grid((len(rows),len(L))),np.vstack(U),g,flip=back)
hx=np.unique(np.r_[np.arange(-31,31.01,.75),-17,17]); hl=np.c_[hx,np.zeros_like(hx)]; up=np.array([0,1.])
turn(sideF,hl,up,False,[(-31,-17,'black'),(-17,17,'panel'),(17,31,'black')]); turn(sideB,hl,up,True)
a,b=np.array([50.2,54.4]),np.array([40.6,35.6]); u=(b-a)/np.linalg.norm(b-a); nn=np.array([-abs(u[1]),abs(u[0])*(1 if -abs(u[1])*u[0]+abs(u[0])*u[1]==0 else 1)]); nn=np.array([u[1],-u[0]]); nn=nn if nn[0]<0 else -nn
cl=rs([a,b],.7)
for sg in(1,-1):
    M=np.array([sg,1.]); turn(sideF,cl*M,nn*M,sg<0); turn(sideB,cl*M,nn*M,sg>0)
# ---- knitted collar: folded rib band standing off the neckline
K=220; ph=np.linspace(0,2*math.pi,K+1); R=fit(ph); tg=np.gradient(fit(np.linspace(-.02,2*math.pi+.02,K+3)),axis=0)[1:-1]; tg/=np.linalg.norm(tg,axis=1)[:,None]
inn=ctr-R; inn[:,2]=0; inn/=np.linalg.norm(inn,axis=1)[:,None]; H=3.3
front=(1+np.cos(ph))/2; lean=np.radians(34+20*front); upv=np.array([0,0,1.])
dr=inn*np.sin(lean)[:,None]+upv*np.cos(lean)[:,None]; outw=np.cross(dr,tg); outw*=np.sign((outw*-inn).sum(1))[:,None]
sec=[(-.35,-.05),(-.05,.1),(.12,.2),(.5,.26),(1.1,.28),(1.8,.27),(2.5,.24),(3.0,.18),(3.22,.08),(3.3,-.04),(3.22,-.16),(3.0,-.24),(2.4,-.28),(1.6,-.29),(.8,-.27),(.1,-.24),(-.35,-.2)]
circ=np.r_[0,np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=1))]
curl=lambda h:inn*(.10*h*h/H)[:,None] if False else inn*(.05*h*h/H)
X=np.vstack([R+dr*h+outw*o+curl(max(h,0)) for h,o in sec]); L=np.r_[0,np.cumsum([math.dist(sec[i],sec[i+1]) for i in range(len(sec)-1)])]
U=np.vstack([np.c_[circ*50/circ[-1],np.full(K+1,l)] for l in L]); wr=np.arange(len(X)); 
for i in range(len(sec)): wr[i*(K+1)+K]=i*(K+1)
g0=grid((len(sec),K+1)); t0=np.cross(X[g0[:,1]]-X[g0[:,0]],X[g0[:,2]]-X[g0[:,0]]); fl=(t0[2000]*outw[(g0[2000,0])%(K+1)]).sum()<0
add(X,g0,U,'rib',wr,flip=fl)
# print inside the back of the neck
s=np.linspace(-5.2,5.2,40); pb=math.pi+s/(circ[-1]/(2*math.pi)); Rb=fit(pb); ib=ctr-Rb; ib[:,2]=0; ib/=np.linalg.norm(ib,axis=1)[:,None]; tb_=np.gradient(Rb,axis=0); tb_/=np.linalg.norm(tb_,axis=1)[:,None]
le=np.radians(34+20*(1+np.cos(pb))/2); drb=ib*np.sin(le)[:,None]+upv*np.cos(le)[:,None]; ob=np.cross(drb,tb_); ob*=np.sign((ob*-ib).sum(1))[:,None]
hs=np.linspace(.75,2.45,6); X=np.vstack([Rb+drb*h+ob*(-.325)+ib*(.05*h*h/H) for h in hs]); U=np.vstack([np.c_[np.linspace(1,0,40),np.full(40,(h-.75)/1.7)] for h in hs])*100
gg=grid((6,40)); t0=np.cross(X[gg[:,1]]-X[gg[:,0]],X[gg[:,2]]-X[gg[:,0]]); add(X,gg,U,'neckprint',flip=(t0[90]*ob[10]).sum()>0)
print('neckprint left-right: x at u=0',X[39,0],'u=1',X[0,0])
# ---- thread
th=[];tn=[]
def run(side,P,off=0,pitch=.34,l=.25,lift=.045):
    Q=offset(rs(P,.1),off) if off else rs(P,.1); Lq=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; t=np.arange(.1,Lq[-1]-l,pitch)
    f=lambda t:np.c_[np.interp(t,Lq,Q[:,0]),np.interp(t,Lq,Q[:,1])]
    for tt in(t,t+l): pass
    p0,n0=side(f(t));p1,n1=side(f(t+l)); key='F' if side is sideF else 'B'
    def lf(q):
        e=np.zeros(len(q))
        for _,c in seams[key]: r=cKDTree(rs(c,.05)).query(q)[0]; e+=-.11*np.exp(-(r/.1)**2)+.05*np.exp(-((r-.33)/.17)**2)
        for r in(q[:,1],cuffdist(q)): e+=-.05*np.exp(-((r-2.1)/.13)**2)+.05*np.clip((2.1-r)/.3,0,1)*(r<2.1)
        return e
    th.append(np.stack([p0+n0*(lf(f(t))+lift)[:,None],p1+n1*(lf(f(t+l))+lift)[:,None]],1)); tn.append(np.stack([n0,n1],1))
for sx in(1,-1):
    for o in(.28,.62): run(sideF,[(sx*(PW-o),.1),(sx*(PW-o),YK-o)])
    for o in(.3,.62): run(sideF,arm*np.array([sx,1.]),o*sx*1); run(sideB,arm*np.array([sx,1.]),o*sx)
for o in(.28,.62): run(sideF,[(-PW+o,YK-o),(PW-o,YK-o)])
for o in(.28,): run(sideF,[(-yx+.4,YK+o),(yx-.4,YK+o)])
for hh in(1.7,2.05):
    for sd in(sideF,sideB):
        run(sd,[(-30.9,hh),(30.9,hh)])
        for sg in(1,-1): run(sd,np.array([a+nn*hh,b+nn*hh])*np.array([sg,1.]))
for sd,d in((sideF,9.0),(sideB,2.6)):
    for o in(-.35,-.7): run(sd,nck(d),o)
th=np.vstack(th);tn=np.vstack(tn); print('stitches',len(th))
P=np.vstack(pos);Nn=np.vstack(nor);U=np.vstack(uv)/100
G={k:np.vstack(v) for k,v in groups.items()}; print({k:len(v) for k,v in G.items()},'verts',len(P))
print('hem back/front sanity', P[:,2].min(),P[:,2].max())
np.savez('final.npz',P=P,N=Nn,U=U,th=th,tn=tn,**{'g_'+k:v for k,v in G.items()})
np.save('nbody.npy',len(Xs))
