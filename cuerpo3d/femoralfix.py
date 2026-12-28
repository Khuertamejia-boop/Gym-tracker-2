# Working hamstrings on a baked leg-curl pose (Hi): with the knee flexion the hamstring bellies shorten and fill out
# (radially, back of the thigh, a long low mound), the calf a little.  Run AFTER the machine is built (the seat stays put).
#   python femoralfix.py in.blend out.blend    env: HAMP (0.009), HS0 / HSA / HSB (centre and widths along the thigh, hip side /
#   knee side), CAMP (0.004), CS0 / CSW (calf), KF0 / KF1 (flexion range, deg)
import bpy, sys, os, math, numpy as np
import scipy.sparse as sp
src, out = sys.argv[-2], sys.argv[-1]
E = lambda k, d: float(os.environ.get(k, d))
ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
here = os.environ.get('GT3D', os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.open_mainfile(filepath=src)
hi = bpy.data.objects['Hi']; me = hi.data; nv = len(me.vertices); pb = bpy.data.objects['Rig'].pose.bones
main = np.array([str(x) for x in np.load(os.path.join(here, 'ill', 'rest.npz'), allow_pickle=True)['main']])
co = np.zeros(nv * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
ed = np.zeros(len(me.edges) * 2, int); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2)
Ad = sp.coo_matrix((np.ones(len(ed) * 2), (np.r_[ed[:, 0], ed[:, 1]], np.r_[ed[:, 1], ed[:, 0]])), shape=(nv, nv)).tocsr()
dg = np.asarray(Ad.sum(1)).ravel(); dg[dg == 0] = 1
V = np.zeros_like(co)
for L in 'LR':
    h = np.array(pb['thigh.' + L].head); k = np.array(pb['shin.' + L].head); t = np.array(pb['shin.' + L].tail)
    a = (k - h) / np.linalg.norm(k - h); f = (t - k) / np.linalg.norm(t - k); fl = math.degrees(math.acos(np.clip(a @ f, -1, 1)))
    flex = float(ss((fl - E('KF0', 12)) / (E('KF1', 100) - E('KF0', 12))))
    hinge = np.array(pb['shin.' + L].matrix.to_3x3().col[0]); hinge -= a * (hinge @ a); hinge /= np.linalg.norm(hinge)
    bk = np.cross(hinge, a); bk /= np.linalg.norm(bk)
    if bk[2] > 0: bk = -bk                                            # seated: the back of the thigh faces down
    def mound(o, ax, Ln, back, bone, c, wa, wb, amp, rmax):
        q = co - o; s = (q @ ax) / Ln; rad = q - np.outer(q @ ax, ax); r = np.linalg.norm(rad, axis=1); u = rad / np.maximum(r, 1e-6)[:, None]
        ds = s - c; g = np.exp(-0.5 * (ds / np.where(ds < 0, wa, wb)) ** 2); cc = np.clip((u @ back + 0.15) / 1.15, 0, 1)
        return u * (amp * flex * g * cc * (main == bone + '.' + L) * (r < rmax) * (s > -0.05) * (s < 1.02))[:, None]
    fb = -a * 1.0; bkc = fb - f * (fb @ f)                              # back of the calf: towards the thigh, across the shin
    bkc = np.cross(np.cross(f, bk), f) if np.linalg.norm(bkc) < 0.3 else bkc; bkc /= np.linalg.norm(bkc)
    Vp = mound(h, a, np.linalg.norm(k - h), bk, 'thigh', E('HS0', 0.62), E('HSA', 0.20), E('HSB', 0.15), E('HAMP', 0.009), 0.13)
    Vp += mound(k, f, np.linalg.norm(t - k), bkc, 'shin', E('CS0', 0.30), E('CSW', 0.14), E('CSW', 0.14), E('CAMP', 0.004), 0.10)
    V += Vp
    print('%s knee flexion %.0f deg, flex %.2f, max %.1f mm' % (L, fl, flex, np.linalg.norm(Vp, axis=1).max() * 1000))
for _ in range(int(E('HSM', 10))): V = 0.5 * V + 0.5 * (Ad @ V) / dg[:, None]
co += V; me.vertices.foreach_set('co', co.ravel()); me.update()
bpy.ops.wm.save_as_mainfile(filepath=out)
