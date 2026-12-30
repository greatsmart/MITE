import bpy, bmesh, numpy as np, sys, math, time
from scipy.spatial import Delaunay
STEP=float(sys.argv[1]) if len(sys.argv)>1 else 1.4   # cm
FR=int(sys.argv[2]) if len(sys.argv)>2 else 70
S=0.02 # cm -> blender units (x2 life size)
# ---------- pattern (cm), right half, x>=0
NW,FD,BD=10.0,9.0,2.6
HPS=(NW,72.0); SP=(29.0,65.8); CT=(50.2,54.4); CB=(40.6,35.6); UA=(31.0,41.0); HEM=(31.0,0.0)
def seg(a,b,n=None):
    a,b=np.array(a),np.array(b); n=n or max(1,round(np.linalg.norm(b-a)/STEP)); return a+(b-a)*np.linspace(0,1,n+1)[:,None]
def bez(a,c,b):
    a,b,c=map(np.array,(a,b,c)); L=np.linalg.norm(b-a); n=max(2,round(L*1.05/STEP)); t=np.linspace(0,1,n+1)[:,None]; return (1-t)**2*a+2*t*(1-t)*c+t*t*b
top=np.vstack([seg(HPS,(27.0,66.6)),bez((27.0,66.6),(30.6,65.4),(33.6,63.35))[1:],seg((33.6,63.35),CT)[1:]])
cuff=seg(CT,CB)
under=np.vstack([seg(CB,(34.6,38.95)),bez((34.6,38.95),(31.2,40.8),(31.0,36.6))[1:],seg((31.0,36.6),HEM)[1:]])
hem=seg(HEM,(0,0))
def neck(d,n=26):
    t=np.linspace(0,math.pi/2,n+1); return np.c_[NW*np.sin(t),72-d*np.cos(t)]  # centre -> HPS
def half(d):
    nk=neck(d); return [('neck',nk),('top',top),('cuff',cuff),('under',under),('hem',hem)]
def build(d):
    pts=[];tag=[]
    def add(p,t):
        for i,(q,s) in enumerate(zip(pts,tag)):
            if abs(q[0]-p[0])<1e-6 and abs(q[1]-p[1])<1e-6: s.add(t); return
        pts.append(tuple(p));tag.append({t})
    loopR=[]
    for t,c in half(d):
        for p in c: add(p,t)
        loopR+=list(map(tuple,c[:-1]))
    right=list(zip(pts,tag))
    for p,s in right:
        if p[0]>1e-6: pts.append((-p[0],p[1])); tag.append(set(x+'L' for x in s))
    poly=np.array(loopR+[(0,0)]+[(-x,y) for x,y in loopR[::-1] if x>1e-6])
    from matplotlib.path import Path
    P=Path(poly); h=STEP*math.sqrt(3)/2; xs=np.arange(-52,52,STEP); I=[]
    b=np.array(pts)
    for k,y in enumerate(np.arange(0,73,h)):
        for x in xs+(k%2)*STEP/2: I.append((x,y))
    I=np.array(I); I=I[P.contains_points(I)]
    from scipy.spatial import cKDTree
    I=I[cKDTree(b).query(I)[0]>STEP*.6]
    A=np.vstack([b,I]); tag=tag+[set() for _ in I]
    T=Delaunay(A).simplices; c=A[T].mean(1); T=T[P.contains_points(c)]
    a=A[T]; d1=a[:,1]-a[:,0]; d2=a[:,2]-a[:,0]; ar=d1[:,0]*d2[:,1]-d1[:,1]*d2[:,0]; T=T[np.abs(ar)>1e-3]; ar=ar[np.abs(ar)>1e-3]; T[ar<0]=T[ar<0][:,::-1]
    return A,T,tag
F,TF,tf=build(FD); B,TB,tb=build(BD); nF=len(F); print('verts',nF,len(B))
# ---------- body
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
bm=bmesh.new(); rings=[(-12,16.5,11.5,0),(8,17.8,12,0),(25,15.8,10.6,0),(38,17,11.4,0),(47,18.2,12,-.3),(55,18.8,11.4,.2),(60,18,9.8,.6),(64,14.8,8.2,.9),(67,10.8,7.2,.9),(70,7.6,6.6,.6),(75,6.1,6.2,0),(84,5.9,6.2,-.6)]
pr=None; M=48
for z,a,bb,y0 in rings:
    r=[]
    for i in range(M):
        t=2*math.pi*i/M; e=.86; c,s=math.cos(t),math.sin(t); r.append(bm.verts.new((a*abs(c)**e*np.sign(c)*S,(bb*abs(s)**e*np.sign(s)+y0)*S,z*S)))
    if pr:
        for i in range(M): bm.faces.new((pr[i],pr[(i+1)%M],r[(i+1)%M],r[i]))
    else: bm.faces.new(r[::-1])
    pr=r
bm.faces.new(pr); me=bpy.data.meshes.new('body'); bm.to_mesh(me); body=bpy.data.objects.new('body',me); sc.collection.objects.link(body)
parts=[body]
ang=math.radians(56)
for s in (1,-1):
    for k,(d,r) in enumerate([(0,6.3),(4,6.2),(8,5.9),(12,5.6),(16,5.3),(20,5.0),(24,4.8),(28,4.5),(33,4.3),(38,4.1),(43,3.8),(48,3.5)]):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=r*S,location=((17.6+d*math.cos(ang))*s*S,.6*S,(60.2-d*math.sin(ang))*S)); parts.append(bpy.context.object)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=body; bpy.ops.object.join()
m=body.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=1.0*S; m2=body.modifiers.new('s','SMOOTH'); m2.iterations=14; m2.factor=.5
bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
body.modifiers.new('c','COLLISION'); body.collision.thickness_outer=.35*S; body.collision.cloth_friction=9
# ---------- cloth: front at -y, back at +y
GAP=15.5
co=[(x*S,-GAP*S,y*S) for x,y in F]+[(x*S,GAP*S,y*S) for x,y in B]
faces=[tuple(t) for t in TF]+[tuple(int(i)+nF for i in t[::-1]) for t in TB]
bi={(round(x,5),round(y,5)):i for i,(x,y) in enumerate(B)}
edges=[]
for i,t in enumerate(tf):
    if any(k.rstrip('L') in('top','under') for k in t): edges.append((i,bi[(round(F[i][0],5),round(F[i][1],5))]+nF))
me=bpy.data.meshes.new('tee'); me.from_pydata(co,edges,[tuple(map(int,f)) for f in faces]); tee=bpy.data.objects.new('tee',me); sc.collection.objects.link(tee)
g=tee.vertex_groups.new(name='pin'); tee.shape_key_add(name='Basis'); k=tee.shape_key_add(name='ring')
def ring(phi): # phi 0 = centre front, pi = centre back
    a,b=9.0,7.9; x=a*math.sin(phi); y=-b*math.cos(phi)+.2; z=67.6-3.6*math.cos(phi)+.5*math.cos(2*phi)*-1
    return x*S,y*S,z*S
for base,A,t,d in((0,F,tf,FD),(nF,B,tb,BD)):
    N=[(i,A[i]) for i in range(len(A)) if any(q.rstrip('L')=='neck' for q in t[i])]
    N.sort(key=lambda q:q[1][0]); P=np.array([p for _,p in N]); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=L/L[-1]*2-1
    for (i,_),v in zip(N,u):
        f=v*math.pi/2 if base==0 else math.pi-v*math.pi/2
        k.data[base+i].co=ring(f); g.add([base+i],1,'REPLACE')
rp=np.array([ring(q) for q in np.linspace(0,2*math.pi,200)])/S; print('ring perimeter',np.linalg.norm(np.diff(rp,axis=0),axis=1).sum().round(1),'neckline',sum(np.linalg.norm(np.diff(2 and np.vstack([neck(dd)]),axis=0),axis=1).sum()*2 for dd in(FD,BD)).round(1))
k.value=0; k.keyframe_insert('value',frame=1); k.value=1; k.keyframe_insert('value',frame=22)
c=tee.modifiers.new('cloth','CLOTH'); s=c.settings; s.quality=14; s.mass=.22; s.air_damping=1.5; s.bending_model='ANGULAR'
s.tension_stiffness=s.compression_stiffness=26; s.shear_stiffness=16; s.bending_stiffness=float(sys.argv[3]) if len(sys.argv)>3 else 2.2; s.tension_damping=s.compression_damping=12; s.shear_damping=10; s.bending_damping=1.2
s.use_sewing_springs=True; s.sewing_force_max=18; s.vertex_group_mass='pin'; s.pin_stiffness=1
q=c.collision_settings; q.collision_quality=5; q.distance_min=.3*S; q.use_self_collision=True; q.self_distance_min=.22*S; q.self_friction=6
c.point_cache.frame_end=FR; sc.frame_end=FR
t0=time.time()
for f in range(1,FR+1):
    sc.frame_set(f)
    if f%10==0:
        e=tee.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; V=np.empty(len(e.vertices)*3); e.vertices.foreach_get('co',V); V=V.reshape(-1,3)/S
        E=np.array(edges); print(f,round(time.time()-t0),'seam gap max/mean',np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1).max().round(2),np.linalg.norm(V[E[:,0]]-V[E[:,1]],axis=1).mean().round(2),'z',V[:,2].min().round(1),flush=True)
bv=np.empty(len(body.data.vertices)*3); body.data.vertices.foreach_get('co',bv)
np.savez('sim.npz',V=V,F=F,B=B,TF=TF,TB=TB,E=np.array(edges),neckF=[i for i in range(len(F)) if any(q.rstrip('L')=='neck' for q in tf[i])],neckB=[i for i in range(len(B)) if any(q.rstrip('L')=='neck' for q in tb[i])])
# ---------- quick look
E0=bpy.context.evaluated_depsgraph_get(); mm=bpy.data.meshes.new_from_object(tee.evaluated_get(E0)); 
for p in mm.polygons:p.use_smooth=True
o=bpy.data.objects.new('out',mm); sc.collection.objects.link(o); tee.hide_render=True; body.hide_render=True
b2=bmesh.new(); b2.from_mesh(mm); bmesh.ops.delete(b2,geom=[e for e in b2.edges if not e.link_faces],context='EDGES'); b2.to_mesh(mm)
sc.render.engine='BLENDER_WORKBENCH' if 0 else 'CYCLES'; sc.cycles.samples=12; sc.cycles.device='CPU'
mt=bpy.data.materials.new('m'); mm.materials.append(mt); mt.use_nodes=True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.45,.42,.36,1)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.35,.38,1)
l=bpy.data.lights.new('k','AREA'); l.energy=160; l.size=1.2; lo=bpy.data.objects.new('k',l); lo.location=(-2,-2.4,2.6); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(50),0,math.radians(-40))
cam=bpy.data.cameras.new('c'); cam.lens=62; co_=bpy.data.objects.new('c',cam); sc.collection.objects.link(co_); sc.camera=co_; sc.render.resolution_x=sc.render.resolution_y=600
for n,a in(('f',0),('q',38),('b',180)):
    a=math.radians(a); lo.location=(4*math.sin(a-.7),-4*math.cos(a-.7),2.8); lo.rotation_euler=(math.radians(60),0,a-.7); r=4.2; co_.location=(r*math.sin(a),-r*math.cos(a),.85); co_.rotation_euler=(math.radians(89),0,a); sc.render.filepath=f'p_{n}.png'; bpy.ops.render.render(write_still=True)
