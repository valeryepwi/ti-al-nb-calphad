import warnings, numpy as np, pickle, time
warnings.filterwarnings('ignore')
from pycalphad import Database, equilibrium, variables as v
from pycalphad.core.utils import filter_phases
dbf=Database('/home/claude/z/files4/Witusiewicz_MoZr_extended.tdb')
C3=['AL','NB','TI','VA']; C5=['AL','NB','TI','MO','ZR','VA']
def phl(c): return [p for p in sorted(filter_phases(dbf,[v.Species(x) for x in c])) if p not in('GAS','LIQUID')]
PH={tuple(C3):phl(C3),tuple(C5):phl(C5)}
M={'O1_ALNBTI2':'O','O2_ALNBTI2':'O'}
def run(c,cond):
    r=equilibrium(dbf,c,PH[tuple(c)],cond,calc_opts={'pdens':600})
    ph=np.array(r.Phase.values); npv=np.array(r.NP.values)
    return ph,npv
def sets(ph,npv,thr=0.02):
    # ph,npv shape (...,nvert): return list of dicts for flattened points
    sh=ph.shape[:-1]; ph=ph.reshape(-1,ph.shape[-1]); npv=npv.reshape(-1,npv.shape[-1]); out=[]
    for a,b in zip(ph,npv):
        d={}
        for p,k in zip(a,b):
            if p and k==k and k>1e-4: d[M.get(p,p)]=d.get(M.get(p,p),0)+float(k)
        out.append({k:x for k,x in d.items() if x>=thr})
    return out
R={}
t0=time.time()
def log(m): print(round(time.time()-t0),m,flush=True)
# sections (ternary)
al=np.arange(0.005,0.5,0.025); nb=np.arange(0.005,0.5,0.025)
for T in (600,700,800,900):
    grid={}
    for n in nb:
        a=al[al<=0.97-n]
        ph,npv=run(C3,{v.N:1,v.P:101325,v.T:T+273.15,v.X('NB'):float(n),v.X('AL'):a})
        for x,s in zip(a,sets(ph,npv)): grid[(round(float(x),4),round(float(n),4))]=s
    R[('sec',T)]=grid; log(f'sec {T}')
# isopleths
Ts=np.arange(500,1301,25)
def iso(name,c,fixed,var,vals):
    g={}
    for T in Ts:
        cond={v.N:1,v.P:101325,v.T:float(T)+273.15}; cond.update(fixed); cond[var]=vals
        ph,npv=run(c,cond)
        for x,s in zip(vals,sets(ph,npv)): g[(round(float(x),4),int(T))]=s
    R[name]=g; log(name)
iso('isoA',C3,{v.X('NB'):0.25},v.X('AL'),np.arange(0.05,0.3501,0.0125))
iso('isoB',C3,{v.X('AL'):0.25},v.X('NB'),np.arange(0.005,0.4001,0.0125))
iso('isoC',C5,{v.X('NB'):0.217,v.X('MO'):0.0105,v.X('ZR'):0.0104},v.X('AL'),np.arange(0.05,0.3501,0.0125))
# map 650 C (Mo,Zr fixed)
al2=np.arange(0.04,0.361,0.02); g={}
for n in np.arange(0.04,0.401,0.02):
    a=al2
    ph,npv=run(C5,{v.N:1,v.P:101325,v.T:650+273.15,v.X('NB'):float(n),v.X('MO'):0.0105,v.X('ZR'):0.0104,v.X('AL'):a})
    for x,s in zip(a,sets(ph,npv,0.0)): g[(round(float(x),4),round(float(n),4))]=s
R['map650']=g; log('map650')
# f(T)
def ft(x,Ts=np.arange(400,1301,10)):
    out={}
    for T in Ts:
        cond={v.N:1,v.P:101325,v.T:float(T)+273.15,v.X('AL'):x[0],v.X('NB'):x[1],v.X('MO'):x[2],v.X('ZR'):x[3]}
        ph,npv=run(C5,cond); out[int(T)]=sets(ph,npv,0.0)[0]
    return out
R['ft_exp']=ft((0.125,0.217,0.0105,0.0104)); log('ft_exp')
R['ft_ref']=ft((0.22,0.25,0.011,0.011)); log('ft_ref')
# routes at 650 C
def route(x):
    cond={v.N:1,v.P:101325,v.T:923.15,v.X('AL'):x[0],v.X('NB'):x[1],v.X('MO'):x[2],v.X('ZR'):x[3]}
    ph,npv=run(C5,cond); return sets(ph,npv,0.0)[0]
def norm(al,nb,mo,zr,ti): 
    s=al+nb+mo+zr+ti; return (al/s,nb/s,mo/s,zr/s)
base=dict(al=12.5,nb=21.7,mo=1.05,zr=1.04,ti=63.71)
routes={}
routes['base']=norm(**base)
for d in (9.5,10,12.5):
    b=dict(base); b['al']+=d; routes[f'+Al {d}']=norm(**b)
b=dict(base); b['al']+=9.5; b['ti']-=9.5; routes['Ti->Al 9.5']=norm(**b)
b=dict(base); b['al']+=15.04; b['nb']+=9.60; b['mo']+=0.28; b['zr']+=0.28; routes['+15.04Al +9.6Nb']=norm(**b)
for k,x in routes.items(): R[('route',k)]=(x,route(x))
log('routes')
# validation at 900 C (ternary)
for i,(a,n) in enumerate([(.22,.25),(.25,.25),(.27,.21),(.23,.23),(.25,.12),(.25,.10),(.15,.40)]):
    ph,npv=run(C3,{v.N:1,v.P:101325,v.T:1173.15,v.X('AL'):a,v.X('NB'):n}); R[('val',a,n)]=sets(ph,npv,0.0)[0]
log('val')
pickle.dump(R,open('/home/claude/R.pkl','wb')); log('done')
