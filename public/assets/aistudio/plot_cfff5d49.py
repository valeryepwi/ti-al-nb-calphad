import pickle, numpy as np, matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Patch
R=pickle.load(open('R.pkl','rb'))
LAB={'O':'O','BCC_B2':'B2','BCC_A2':'β(A2)','HCP_A3':'α','ALTI3_D019':'α2','ALTI':'γ','SIGMA':'σ','AL3NBTI4':'τ','DELTA_A15':'Nb3Al','AL3M':'Al3M','AL3M_L':'Al3M(L)','AL2TI':'Al2Ti','AL5TI2':'Al5Ti2','AL5TI3':'Al5Ti3','FCC_A1':'Al'}
ORD=['α','α2','γ','O','B2','β(A2)','σ','τ','Nb3Al']
def key(s):
    labs=sorted({LAB.get(p,p) for p in s},key=lambda x:ORD.index(x) if x in ORD else 99)
    return ' + '.join(labs)
COLS=list(plt.get_cmap('tab20').colors)+list(plt.get_cmap('tab20b').colors)+list(plt.get_cmap('tab20c').colors)
def catmap(grids,xs,ys,xf,yf,ax,fields,title,xl,yl):
    pass
def fieldcolors(keys):
    ks=sorted(keys,key=lambda k:(k.count('+'),k)); return {k:COLS[i%len(COLS)] for i,k in enumerate(ks)}
# --- Fig 1 sections
allk=set()
for T in (600,700,800,900):
    for s in R[('sec',T)].values(): allk.add(key(s))
col=fieldcolors(allk)
fig,axs=plt.subplots(2,2,figsize=(10.5,10.6))
for ax,T in zip(axs.ravel(),(600,700,800,900)):
    g=R[('sec',T)]
    for (a,n),s in g.items():
        ax.add_patch(plt.Rectangle((a*100-1.25,n*100-1.25),2.5,2.5,color=col[key(s)],lw=0))
    ax.set_xlim(0,40);ax.set_ylim(0,45);ax.set_xlabel('Al, at.%');ax.set_ylabel('Nb, at.%');ax.set_title(f'{T} °C',fontsize=11)
    ax.plot([12.5],[21.7],'k*',ms=11);ax.plot([22],[25],'wo',mec='k',ms=6);ax.plot([25],[25],'ws',mec='k',ms=6)
fl=sorted({key(s) for T in (600,700,800,900) for (a,n),s in R[('sec',T)].items() if a<=0.4 and n<=0.45},key=lambda k:(k.count('+'),k))
fig.legend(handles=[Patch(color=col[k],label=k) for k in fl],loc='lower center',ncol=5,fontsize=7.5,frameon=False)
fig.suptitle('Calculated phase-field maps of Ti–Al–Nb (balance Ti); ★ experimental alloy, ○ Ti–22Al–25Nb, □ Ti–25Al–25Nb',fontsize=9.5)
fig.tight_layout(rect=(0,0.21,1,0.97)); fig.savefig('fig1.png',dpi=170); plt.close()
# --- Fig 2 isopleths
fig,axs=plt.subplots(1,3,figsize=(13,4.6))
spec=[('isoA','Ti–xAl–25Nb','Al, at.%'),('isoB','Ti–25Al–xNb','Nb, at.%'),('isoC','Ti–xAl–21.7Nb–1.05Mo–1.04Zr','Al, at.%')]
ks=set()
for n,_,_ in spec:
    for s in R[n].values(): ks.add(key(s))
col2=fieldcolors(ks)
for ax,(n,t,xl) in zip(axs,spec):
    xs=sorted({k[0] for k in R[n]}); dx=(xs[1]-xs[0])*100
    for (x,T),s in R[n].items(): ax.add_patch(plt.Rectangle((x*100-dx/2,T-12.5),dx,25,color=col2[key(s)],lw=0))
    ax.set_xlim(xs[0]*100-dx/2,xs[-1]*100+dx/2);ax.set_ylim(487.5,1312.5);ax.set_xlabel(xl);ax.set_ylabel('T, °C');ax.set_title(t,fontsize=10)
    if n=='isoC': ax.axvline(12.5,color='k',ls='--',lw=1)
fl=sorted(ks,key=lambda k:(k.count('+'),k))
fig.legend(handles=[Patch(color=col2[k],label=k) for k in fl],loc='lower center',ncol=8,fontsize=7.5,frameon=False)
fig.tight_layout(rect=(0,0.12,1,1)); fig.savefig('fig2.png',dpi=170); plt.close()
# --- Fig 3 f(T)
fig,axs=plt.subplots(1,2,figsize=(11,4.3))
for ax,n,t in zip(axs,('ft_exp','ft_ref'),('Ti–12.5Al–21.7Nb–1.05Mo–1.04Zr','Ti–22Al–25Nb–1.1Mo–1.1Zr')):
    d=R[n]; Ts=sorted(d); ph=sorted({LAB.get(p,p) for T in Ts for p in {k for k in d[T]}})
    # merge O handled already ('O')
    cols={}
    for i,p in enumerate(ph):
        y=[sum(x for k,x in d[T].items() if LAB.get(k,k)==p) for T in Ts]
        if max(y)>0.01: ax.plot(Ts,y,label=p,lw=2)
    ax.set_xlabel('T, °C');ax.set_ylabel('Mole fraction');ax.set_title(t,fontsize=10);ax.set_ylim(-0.02,1.02);ax.legend(fontsize=8);ax.grid(alpha=.3)
fig.tight_layout(); fig.savefig('fig3.png',dpi=170); plt.close()
# --- Fig 4 map 650
g=R['map650']; als=sorted({k[0] for k in g}); nbs=sorted({k[1] for k in g})
Z=np.array([[g[(a,n)].get('O',0) for a in als] for n in nbs])
fig,axs=plt.subplots(1,2,figsize=(11.5,4.7))
ax=axs[0]; cs=ax.contourf(np.array(als)*100,np.array(nbs)*100,Z,levels=np.linspace(0,1,11),cmap='viridis')
c2=ax.contour(np.array(als)*100,np.array(nbs)*100,Z,levels=[0.1,0.5,0.8],colors='w',linewidths=1)
ax.clabel(c2,fmt='%.1f',fontsize=7); fig.colorbar(cs,ax=ax,label='O-phase mole fraction')
pts={'base':(12.5,21.7),'+Al 10':(None,None)}
ax.plot(12.5,21.7,'r*',ms=12); ax.plot([22],[25],'wo',mec='k'); ax.plot([25],[25],'ws',mec='k')
for k,(x,s) in [(k[1],R[k]) for k in R if isinstance(k,tuple) and k[0]=='route']:
    ax.plot(x[0]*100,x[1]*100,'x',color='r',ms=7)
ax.set_xlabel('Al, at.%');ax.set_ylabel('Nb, at.%');ax.set_title('650 °C, Mo = 1.05, Zr = 1.04 at.%',fontsize=10)
ax=axs[1]
for n in (0.22,0.26):
    ax.plot([a*100 for a in als],[g[(a,n)].get('O',0) for a in als],'o-',label=f'Nb = {int(n*100)} at.%')
ax.axvline(12.5,color='gray',ls=':');ax.set_xlabel('Al, at.%');ax.set_ylabel('O-phase mole fraction');ax.legend();ax.grid(alpha=.3)
ax.set_title('f(O) vs Al at 650 °C',fontsize=10)
fig.tight_layout(); fig.savefig('fig4.png',dpi=170); plt.close()
# summaries for text
print('FIELDS sec 900:',sorted({key(s) for s in R[('sec',900)].values()}))
print('ft_exp O:',{T:round(R['ft_exp'][T].get('O',0),2) for T in range(400,1000,50)})
print('ft_exp 1-phase T:',[T for T in sorted(R['ft_exp']) if len(R['ft_exp'][T])==1][:3])
for k in R:
    if isinstance(k,tuple) and k[0]=='route': print(k[1],[round(100*x,1) for x in k[2-1][0]] if False else [round(100*x,1) for x in R[k][0]],{a:round(b,2) for a,b in R[k][1].items()})
    if isinstance(k,tuple) and k[0]=='val': print('val',k[1:],{a:round(b,2) for a,b in R[k].items()})
# O solvus from isopleths
for n in ('isoA','isoC'):
    for x in sorted({k[0] for k in R[n]}):
        Tmax=max([T for (xx,T),s in R[n].items() if xx==x and s.get('O',0)>0],default=None)
        print(n,round(x*100,2),'highest T with O:',Tmax)
