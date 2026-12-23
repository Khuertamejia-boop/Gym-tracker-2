# Seated leg curl machine (curl femoral sentado) built around the posed body: everything mechanical (column, pivot cam, lever,
# thigh pad arm) sits on the FAR side (x<0, the man's right), so the camera on his left sees the whole hamstring and the knee.
# Seat with a short front edge (the back of the knee stays free), reclined backrest, cantilevered double roller behind the
# ankles, side handles, steel base on the floor.
import bpy, math, os, numpy as np
from mathutils import Vector, Matrix
HANDS=[f'{b}.{s}' for s in 'LR' for b in ('hand','forearm','fa_tw1','fa_tw2','fa_tw3','upper_arm')+tuple(f'{f}{i}' for f in ('thumb','index','middle','ring','pinky') for i in (1,2,3))]
from legext_geo import _mat,_box,_cyl
def _pad(name,a,b,r,mat):
    o=_cyl(name,a,b,r,mat,verts=64); bv=o.modifiers.new('bv','BEVEL'); bv.width=0.014; bv.segments=5; bv.limit_method='ANGLE'; return o
def _bar(name,a,b,w,t,mat):
    """flat rounded bar from a to b (both in a plane x = const): w across the bar, t along x"""
    a=Vector(a); b=Vector(b); d=b-a; y=d.normalized(); x=Vector((1,0,0)); R=Matrix((x,y,x.cross(y))).transposed()
    return _box(name,(a+b)/2,(t,d.length,w),mat,R=R,bevel=min(w,t)*0.35,seg=4)
def press(hi,zs,sy0,kz,E):
    import scipy.sparse as sp
    me=hi.data; nv=len(me.vertices); co=np.zeros(nv*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    d=zs(co[:,1])-E('SINKP',0.005)-co[:,2]; k=E('SOFT',0.006); ok=(np.abs(co[:,0])<0.24)&(co[:,1]>sy0-0.03)&(co[:,2]>kz-0.16)&(co[:,2]<kz+0.05)
    ok&=~np.isin([g for g in np.array([str(x) for x in np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'ill','rest.npz'),allow_pickle=True)['main']])],HANDS)
    up=k*np.log1p(np.exp(np.clip(d/k,-30,30)))*ok*(1-E('GIVE',0.08))*np.clip((co[:,1]-(sy0-0.03))/0.03,0,1)
    ed=np.zeros(len(me.edges)*2,int); me.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2)
    A=sp.coo_matrix((np.ones(len(ed)*2),(np.r_[ed[:,0],ed[:,1]],np.r_[ed[:,1],ed[:,0]])),shape=(nv,nv)).tocsr(); dg=np.asarray(A.sum(1)).ravel(); dg[dg==0]=1
    for _ in range(6): up=0.5*up+0.5*(A@up)/dg
    co[:,2]+=up; me.vertices.foreach_set('co',co.ravel()); me.update(); print('seat press: max %.1f mm, %d verts'%(up.max()*1000,(up>1e-3).sum()))
def build(hi,rig,KNEE,HANDLE,RECL,FLEX,E):
    for o in [o for o in bpy.data.objects if o.name.startswith('Banco')]: bpy.data.objects.remove(o,do_unlink=True)
    pad=_mat('banco_pad',(0.035,0.035,0.04),0.55); frame=_mat('banco_frame',(0.97,0.97,0.98),0.6,0.0); dark=_mat('banco_dark',(0.035,0.035,0.04),0.5,0.2)
    steel=_mat('banco_grey',(0.55,0.55,0.57),0.35,0.6); cable=_mat('banco_cable',(0.12,0.12,0.13),0.4,0.7); grip=_mat('banco_grip',(0.02,0.02,0.02),0.8)
    dg=bpy.context.evaluated_depsgraph_get(); m=hi.evaluated_get(dg).to_mesh()
    P=np.zeros(len(m.vertices)*3); m.vertices.foreach_get('co',P); P=P.reshape(-1,3); hi.evaluated_get(dg).to_mesh_clear()
    ky=KNEE[1].y; kz=KNEE[1].z; PX=E('PIVX',0.30)
    # seat
    sel=(np.abs(P[:,0])<0.20)&(P[:,1]>ky+0.20)&(P[:,1]<ky+0.55)&(P[:,2]<kz+0.10)&(P[:,2]>kz-0.15)
    seat_top=np.percentile(P[sel,2],1.5)+E('SINK',0.006); yb=P[sel,1].max()
    SW,ST=E('SEATW',0.38),0.07; sy0=ky+E('SEATF',0.17); sy1=yb+0.02
    # the pad follows the underside of the thighs (front edge a little higher, TILT deg); the buttocks, which hang lower, are pressed
    # flat against it, as when really sitting (soft clamp, SOFT m, then a light smoothing)
    tilt=E('TILT',6.0); tk=math.tan(math.radians(tilt)); yf=sy0+0.03
    zf=np.percentile(P[(np.abs(P[:,0])<0.20)&(np.abs(P[:,1]-yf)<0.008)&(P[:,2]>kz-0.15),2],1.5)+E('SINK',0.004); zs=lambda y: zf-tk*(y-yf)
    press(hi,zs,sy0,kz,E)
    Rs=Matrix.Rotation(math.radians(-tilt),3,'X'); ns=Rs@Vector((0,0,1)); ym=(sy0+sy1)/2; cs=Vector((0,ym,zs(ym))); Ls_=(sy1-sy0)/math.cos(math.radians(tilt))
    seat_top=zs(sy1)
    _box('Banco_seat',cs-ns*(ST/2),(SW,Ls_,ST),pad,R=Rs,bevel=0.026,seg=6)
    # backrest tangent to the back
    Rr=Matrix.Rotation(math.radians(-RECL),3,'X'); nb=Rr@Vector((0,1,0)); up=Rr@Vector((0,0,1))
    zb=(P[:,2]>seat_top+0.12)&(P[:,2]<seat_top+0.62)&(np.abs(P[:,0])<0.16)
    off=(P[zb]@np.array(nb)).max()-E('SINK',0.006)
    BH,BT=E('BACKH',0.60),0.07; base=Vector((0,sy1,seat_top+0.03)); c=base+up*(BH/2+0.02); c=c+nb*((off-(c@nb))+BT/2)
    _box('Banco_back',c,(SW*0.95,BT,BH),pad,R=Rr,bevel=0.026,seg=6)
    _box('Banco_seatbase',cs-ns*(ST+0.012),(SW*0.62,Ls_*0.86,0.024),frame,R=Rs,bevel=0.005)
    zu=min(zs(sy1)-ST,zs(ym)-ST-0.015)                              # frame under the seat
    # backrest post: from the frame behind the seat up the middle of the backrest
    bk=c+nb*(BT/2+0.022); lo=bk-up*(BH*0.5+0.16); hi_=bk+up*BH*0.22
    _bar('Banco_backpost',lo,hi_,0.045,0.07,frame)
    _bar('Banco_backlink',(0,ym,zu-0.045),(0,lo.y+0.02,zu-0.045),0.05,0.07,frame)
    # base
    LY=ky+E('LAPY',0.135); yp=ym+0.05
    _box('Banco_post',(0,yp,(zu-0.03)/2+0.01),(0.056,0.075,zu-0.05),frame,bevel=0.010)
    yt=lo.y+E('TOWDY',0.42); y1=yt
    _box('Banco_rail',(0,(LY+y1)/2,0.028),(0.066,y1-LY,0.056),frame,bevel=0.010)
    # weight stack behind the backrest: plates facing the side camera; the selected ones rise with the knee flexion
    H=E('TOWH',1.34); W2=0.21; lift=E('LIFT',0.24)*max(0.0,(FLEX-E('FLEX0',12))/(E('FLEX1',100)-E('FLEX0',12))); n=12; nsel=int(E('NSEL',5))
    for sy in (-1,1):
        _box('Banco_up',(0,yt+sy*W2,H/2+0.02),(0.07,0.07,H-0.04),frame,bevel=0.008); _box('Banco_tfoot',(0,yt+sy*W2,0.03),(0.62,0.085,0.06),dark,bevel=0.010)
        _cyl('Banco_rod',(0,yt+sy*0.08,0.08),(0,yt+sy*0.08,H+0.03),0.011,frame,16)
    _box('Banco_ttop',(0,yt,H+0.03),(0.13,2*W2+0.09,0.06),frame,bevel=0.010); _box('Banco_tlow',(0,yt,0.085),(0.10,2*W2-0.05,0.05),frame,bevel=0.006)
    for k in range(n): _box('Banco_plate%02d'%k,(0,yt,0.135+k*0.034+(lift if k>=n-nsel else 0.0)),(0.15,0.27,0.030),dark,bevel=0.004)
    stz=0.135+n*0.034+0.002+lift; _box('Banco_stacktop',(0,yt,stz),(0.10,0.23,0.032),frame,bevel=0.006); _cyl('Banco_cable',(0,yt,stz),(0,yt,H),0.0045,cable,16)
    xc=-PX-0.045
    _box('Banco_railx2',((xc+0.30)/2,LY,0.03),(0.30-xc+0.075,0.075,0.06),dark,bevel=0.010)
    # thigh pad across the lower thighs, on the column of the far side
    RL=E('LAPR',0.048); tsel=(np.abs(P[:,1]-LY)<0.012)&(np.abs(P[:,0])<0.20)&(P[:,2]>kz-0.05)&(P[:,2]<kz+0.20)
    zc=P[tsel,2].max()+RL-E('LAPSINK',0.008)
    _pad('Banco_lap',(-0.215,LY,zc),(0.215,LY,zc),RL,pad); _cyl('Banco_lapaxle',(xc,LY,zc),(-0.20,LY,zc),0.014,steel)
    _box('Banco_col',(xc,LY,(zc+0.03)/2+0.01),(0.05,0.064,zc+0.01),frame,bevel=0.012)
    # pivot (knee axis) and lever
    shin=Matrix.Rotation(math.radians(FLEX),3,'X')@Vector((0,-1,0)); front=Matrix.Rotation(math.radians(-90),3,'X')@shin
    Ls=rig.data.bones['shin.L'].length; pk=Vector((0,ky,kz)); RR=E('ROLLR',0.046)
    rc=pk+shin*(E('ROLLKB',0.86)*Ls)-front*(E('SHINB',0.045)+RR)
    _bar('Banco_pivarm',(xc,LY,kz),(xc,ky,kz),0.06,0.045,frame)
    _cyl('Banco_pivot',(-PX-0.075,ky,kz),(-PX+0.012,ky,kz),0.036,steel,verts=48)
    _cyl('Banco_cam',(-PX-0.012,ky,kz),(-PX+0.004,ky,kz),E('CAMR',0.085),dark,verts=64)
    _bar('Banco_lever',(-PX+0.004,ky,kz),(-PX+0.004,rc.y,rc.z),0.042,0.022,frame)
    _cyl('Banco_leverend',(-PX-0.007,rc.y,rc.z),(-PX+0.015,rc.y,rc.z),0.030,steel,verts=48)
    _cyl('Banco_axle',(-PX,rc.y,rc.z),(0.232,rc.y,rc.z),0.013,steel)
    for s in (1,-1):
        _pad('Banco_roller',(s*0.022,rc.y,rc.z),(s*0.222,rc.y,rc.z),RR,pad)
        h=HANDLE[s]
        _cyl('Banco_handle',(h.x,h.y-0.075,h.z),(h.x,h.y+0.075,h.z),0.017,grip)
        zz=zu-0.022
        _cyl('Banco_hsup',(h.x,h.y+0.066,h.z),(h.x,h.y+0.066,zz),0.011,steel); _cyl('Banco_hsup2',(h.x,h.y+0.066,zz),(0,h.y+0.066,zz),0.011,steel)
    print('machine: tilt %.1f seat top %.4f y0 %.3f y1 %.3f lap z %.4f back %.4f roller'%(tilt,seat_top,sy0,sy1,zc,off),tuple(round(x,3) for x in rc))
