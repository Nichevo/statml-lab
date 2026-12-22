"""Trains the two LightGBM models behind the "Why is the forecast what it is?" page and splits their forecasts into parts.

One model across 5 products x 4 stores of simulated sales. Needs numpy, pandas, lightgbm and numba.
  python3 models/explain-forecast.py          trains both models and writes js/explain-forecast-data.js (about a minute)
"""
import os, subprocess, sys, tempfile
import json, numpy as np, pandas as pd, lightgbm as lgb
from math import factorial as f
from numba import njit, prange
if len(sys.argv) < 3:
    # The lag model needs one result of the simple model, so run them in order and join the two files.
    with tempfile.TemporaryDirectory() as tmp:
        for mode in ('simple', 'lags'):
            subprocess.run([sys.executable, os.path.abspath(__file__), mode, tmp], check=True)
        both = {mode: open(os.path.join(tmp, mode + '.json')).read() for mode in ('simple', 'lags')}
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'explain-forecast-data.js')
    with open(out, 'w') as fh:
        fh.write('// Made by models/explain-forecast.py: simulated sales, forecasts split into parts, and the LightGBM trees.\n')
        fh.write('Lab.explainForecastData = {"simple":%s,"lags":%s};\n' % (both['simple'], both['lags']))
    sys.exit()
MODE,OUT=sys.argv[1:3]; LAG=MODE=='lags'
r=np.random.default_rng(21); N,H=261,13; L=N+H
PR=['Vanilla tub','Chocolate tub','Fruit ices','Cones','Premium pints']; ST=['City','Beach','Suburb','Station']
np_,ns=len(PR),len(ST); S=np_*ns; pi=np.repeat(np.arange(np_),ns); si=np.tile(np.arange(ns),np_)
wk=pd.date_range('2021-06-07',periods=L,freq='7D'); t=np.arange(L); woy=np.minimum(np.array([d.isocalendar()[1] for d in wk]),52)
hol=np.isin(woy,[1,15,22,25,36,52]).astype(int)
ta=np.zeros(L)
for i in range(1,L): ta[i]=.35*ta[i-1]+r.normal(0,2.4)
ta=ta.round(1); ta[N]=1.5; ta[N+1]=3.2            # known 2 weeks ahead; later weeks are unknown when forecasting
pd_=np.where(r.random((np_,L))<.2,r.choice([10,15,20,25,30],(np_,L)),0)
pd_[:,N:]=0
for p,w,d in [(0,1,20),(3,1,10),(1,3,25),(2,5,15),(4,5,30),(0,6,25),(1,8,20),(3,8,20),(2,10,30),(4,11,15)]: pd_[p,N+w]=d
disc=np.repeat(pd_,ns,0)*(r.random((S,L))<.9); disp=((disc>0)&(r.random((S,L))<.5)).astype(int)
disc[:,N:]=np.repeat(pd_[:,N:],ns,0); disc[pi*ns+si==2,N+1]=0   # Vanilla is not on offer in Suburb in week 2
disp[:,N:]=(disc[:,N:]>0)&(si[:,None]<2)
def others(d):
    c=d.reshape(np_,ns,-1); return ((c.sum(0,keepdims=True)-c)/(np_-1)).reshape(d.shape)
# each store has its own habit: City and Suburb follow the chain's irregular offers, Beach runs a fixed 4-week cycle, Station never promotes
for q in np.where(si==1)[0]:
    on=(t-(N+1))%4==0; c_=(t-(N+1))//4; on&=((pi[q]-c_)%5)<3; disc[q]=np.where(on,25,0); disp[q]=on
disc[si==3]=0; disp[si==3]=0
oth=others(disc)
base=np.array([420,360,300,260,170])[pi]*np.array([1.15,1.3,.95,.6])[si]
gr=np.array([.0008,.0002,.0014,-.0005,.0022])[pi]+np.array([.0002,.0004,0,-.0003])[si]
amp=np.array([.16,.13,.42,.3,.08])[pi]*np.array([.8,1.5,.9,1])[si]
a=2*np.pi*(woy-29)/52; sea=amp[:,None]*np.cos(a)+.18*amp[:,None]*np.cos(2*a)
lift=np.array([1.,1.1,.8,.9,1.3])[pi]; heat=np.array([.7,.6,1.9,1.5,.4])[pi]*np.array([.9,1.5,.8,1])[si]
def ar(k,rho,sd):
    e=np.zeros((k,L))
    for i in range(1,L): e[:,i]=rho*e[:,i-1]+r.normal(0,sd,k)
    return e
mu=1+gr[:,None]*(t-150)+sea+(1+sea)*lift[:,None]*(.0095*disc+.10*disp)-.0065*oth+hol*np.array([.05,.12,.04,.08])[si][:,None]+heat[:,None]*.01*np.where(ta>0,1.3,.7)*ta+ar(S,.9,.018)+ar(np_,.92,.012)[pi]+ar(1,.9,.008)
y=np.round(base[:,None]*np.maximum(mu+r.normal(0,.055,(S,L)),.1)); truth=y.copy()
W=np.arange(1,53)
cal=lambda w:[w,np.sin(2*np.pi*w/52),np.cos(2*np.pi*w/52),np.sin(4*np.pi*w/52),np.cos(4*np.pi*w/52)]
summ=lambda w:(1+np.cos(2*np.pi*(w-29)/52))/2
if LAG: G=dict(season=['week','sin1','cos1','sin2','cos2'],lasty=['ly','ly4','lydisc'],promo=['disc','disp','combo','disc_prev'],cann=['oth'],hol=['hol','hol_next'],temp=['temp','temp_summer'],recent=['last','lastdisc','avg4','avg13','mom','vol','yoy','ahead'])
else: G=dict(season=['week'],disc=['disc'],disp=['disp'],cann=['oth'],hol=['hol'],temp=['temp'],recent=['gap','ahead'])
FL=[q for g in G.values() for q in g]+['product','store']; IX={q:i for i,q in enumerate(FL)}; NC=5 if LAG else 1
mono={**dict.fromkeys(['disc','disp','combo','hol','temp','temp_summer','ly','ly4','last','avg4','avg13','gap'],1),**dict.fromkeys(['oth','lydisc','lastdisc'],-1)}
def scale(n): return y[:,:n].mean(1)
def trend(n):
    b=2*np.pi*woy[:n]/52; out=[]
    for s in range(S):
        X=np.c_[np.ones(n),t[:n],np.cos(b),np.sin(b),np.cos(2*b),np.sin(2*b),disc[s,:n],disp[s,:n],hol[:n],oth[s,:n]]
        q=np.linalg.lstsq(X,y[s,:n]/scale(n)[s],rcond=None)[0][1]; out.append(((y[s,:n]/scale(n)[s]-q*t[:n]).mean(),q))
    return np.array(out)
def rows(s,x,k,n,tr,known=True):
    """feature rows for arrays of series s, week x, weeks-ahead k; sales features only use weeks up to o=x-k"""
    d=y/scale(n)[:,None]-(tr[:,:1]+tr[:,1:]*t); o=x-k; m=lambda e,w:np.mean([d[s,e-j] for j in range(w)],0)
    tt=np.where(known|(k<=2),ta[x],0.); a4=m(o,4); yo=np.where(o>=55,a4-m(np.maximum(o-52,3),4),np.nan)
    c=dict(disc=disc[s,x],disp=disp[s,x],oth=oth[s,x],hol=hol[x],temp=tt,ahead=k,product=pi[s],store=si[s],gap=yo,week=woy[x])
    if LAG:
        c.update(zip(['week','sin1','cos1','sin2','cos2'],cal(woy[x])))
        c.update(ly=d[s,x-52],ly4=m(x-51,3),lydisc=disc[s,x-52],combo=disc[s,x]*disp[s,x],disc_prev=disc[s,x-1],hol_next=np.r_[hol,0][x+1],temp_summer=tt*summ(woy[x]),last=d[s,o],lastdisc=disc[s,o],avg4=a4,avg13=m(o,13),mom=a4-m(o-4,4),vol=np.std([d[s,o-j] for j in range(13)],0),yoy=yo)
    return np.round(np.stack([np.asarray(c[q],float) for q in FL],1),6)
P=dict(objective='regression',learning_rate=.05,num_leaves=20,min_data_in_leaf=80,feature_fraction=.75,bagging_fraction=.8,bagging_freq=1,lambda_l2=2,monotone_constraints=[mono.get(q,0) for q in FL],verbose=-1,seed=4,deterministic=True,num_threads=2)
def fit(n):
    tr=trend(n); s,x,k=map(np.ravel,np.meshgrid(np.arange(S),np.arange(56,n),[1,2,4,7,10,13],indexing='ij')); ok=x-k>=55; s,x,k=s[ok],x[ok],k[ok]
    return tr,lgb.train(P,lgb.Dataset(rows(s,x,k,n,tr),y[s,x]/scale(n)[s]-(tr[s,0]+tr[s,1]*x),feature_name=FL),300)
def fc(n,tr,m):
    s,x=map(np.ravel,np.meshgrid(np.arange(S),np.arange(n,n+H),indexing='ij')); return ((tr[s,0]+tr[s,1]*x+m.predict(rows(s,x,x-n+1,n,tr,False)))*scale(n)[s]).reshape(S,H)
y[:,N:]=np.nan
err=[];act=[];nv=[]
for n in range(N-H-48,N-H+1,4): p=fc(n,*fit(n)); err.append(y[:,n:n+H]-p); act.append(y[:,n:n+H]); nv.append(y[:,n:n+H]-y[:,n-52:n+H-52])
err,act,nv=[np.concatenate(q,1) for q in (err,act,nv)]
wp=lambda e,a:abs(e).sum()/a.sum(); print(MODE,'item wape',wp(err,act),'naive',wp(nv,act),'total',wp(err.sum(0),act.sum(0)),'naive',wp(nv.sum(0),act.sum(0)))
tr,m=fit(N); sc=scale(N); T=np.arange(56,L); h=np.where(T<N,1,T-N+1)
# ---- exact Shapley, one leaf at a time, against each item's own neutral week (52 calendar weeks)
def leaves():
    for ti in m.dump_model()['tree_info']:
        st=[(ti['tree_structure'],{})]
        while st:
            nd,b=st.pop()
            if 'leaf_value' in nd: yield nd['leaf_value'],b; continue
            j,c=nd['split_feature'],nd['threshold']; lo,hi=b.get(j,(-1e300,1e300)); st+= [(nd['left_child'],{**b,j:(lo,min(hi,c))}),(nd['right_child'],{**b,j:(max(lo,c),hi)})]
LV=list(leaves()); lv=np.array([q[0] for q in LV]); ptr=np.r_[0,np.cumsum([len(q[1]) for q in LV])]
lj=np.array([j for q in LV for j in q[1]]); ll=np.array([v[0] for q in LV for v in q[1].values()]); lh=np.array([v[1] for q in LV for v in q[1].values()])
A=np.array([[f(i-1)*f(j)/f(i+j) if i else 0 for j in range(22)] for i in range(22)]); B=A.T.copy()
@njit(parallel=True,fastmath=False)
def shapley(X,Z0,C,lv,ptr,lj,ll,lh,A,nc):
    out=np.zeros(X.shape); nw=C.shape[0]
    for i in prange(X.shape[0]):
        kind=np.zeros(24,np.int64)
        for q in range(len(lv)):
            a=ptr[q]; e=ptr[q+1]; dead=False; hasc=False
            for u in range(a,e):
                j=lj[u]
                if j<nc: hasc=True; continue
                x=X[i,j]; z=Z0[i,j]; xo=(x>ll[u])&(x<=lh[u]); zo=(z>ll[u])&(z<=lh[u])
                if not xo and not zo: dead=True; break
                kind[u-a]=0 if xo and zo else (1 if xo else 2)
            if dead: continue
            R=nw if hasc else 1
            for w in range(R):
                na=0; nb=0; bad=False
                for u in range(a,e):
                    j=lj[u]
                    if j<nc:
                        x=X[i,j]; z=C[w,j]; xo=(x>ll[u])&(x<=lh[u]); zo=(z>ll[u])&(z<=lh[u])
                        if not xo and not zo: bad=True; break
                        kind[u-a]=0 if xo and zo else (1 if xo else 2)
                    if kind[u-a]==1: na+=1
                    elif kind[u-a]==2: nb+=1
                if bad: continue
                for u in range(a,e):
                    if kind[u-a]==1: out[i,lj[u]]+=lv[q]*A[na,nb]/R
                    elif kind[u-a]==2: out[i,lj[u]]-=lv[q]*A[nb,na]/R
    return out
CAL=np.round(np.array([cal(w)[:NC] for w in W],float),6)
neu=np.zeros((S,len(FL))); neu[:,IX['product']]=pi; neu[:,IX['store']]=si
s,x=map(np.ravel,np.meshgrid(np.arange(S),T,indexing='ij')); k=np.tile(h,S); hist=x<N
X=rows(s,x,k,N,tr,False); X[hist]=rows(s[hist],x[hist],k[hist],N,tr)
U=np.zeros(S)
if LAG:
    U=np.array(json.load(open(OUT+'/simple.json'))['U'])
    for q in ('ly','ly4','last','avg4','avg13'): neu[:,IX[q]]=U
    for a_ in range(S): neu[a_,IX['vol']]=np.median(X[hist&(s==a_),IX['vol']])
Z0=neu[s].copy(); Z0[:,IX['ahead']]=k
phi=shapley(X,Z0,CAL,lv,ptr,lj,ll,lh,A,NC)
def nbase(z0): # average prediction of a neutral week
    q=np.repeat(z0,52,0); q[:,:NC]=np.tile(CAL,(len(z0),1)); return m.predict(q).reshape(-1,52).mean(1)
uq=np.array([[a_,b_] for a_ in range(S) for b_ in range(1,H+1)]); zz=neu[uq[:,0]].copy(); zz[:,IX['ahead']]=uq[:,1]; nb=nbase(zz).reshape(S,H)
b0=nb[s,k-1]; v1=nb[:,0]; phi[:,IX['ahead']]+=b0-v1[s]
tm=(56+N-1)/2; mid=tr[:,0]+tr[:,1]*tm; pred=tr[s,0]+tr[s,1]*x+m.predict(X); tc=tr[s,1]*(x-tm)
gap=abs(mid[s]+v1[s]+tc+phi.sum(1)-pred).max(); print('max additivity gap (relative units)',gap); assert gap<1e-9
sh=lambda v:v.reshape(S,len(T))
parts={'trend':tc*sc[s],**{g:phi[:,[IX[q] for q in c]].sum(1)*sc[s] for g,c in G.items()}}
fi=np.round(pred*sc[s]); bi=np.round((mid+v1)*sc); pin={g:np.round(v) for g,v in parts.items()}; pin['season']+=fi-bi[s]-sum(pin.values())
I=lambda v:np.asarray(v).astype(int).tolist(); R4=lambda v:np.round(v,4).tolist(); tail=lambda v:v.reshape(S,len(T),-1)[:,-H:]
tot=sh(fi)[:,-H:].sum(0); print('13 week blind: total',wp(truth[:,N:].sum(0)-tot,truth[:,N:]),'item',wp(truth[:,N:]-sh(fi)[:,-H:],truth[:,N:]))
print(pd.DataFrame({g:sh(v)[:,-H:].sum(0) for g,v in pin.items()}).assign(base=bi.sum(),f=tot,act=truth[:,N:].sum(0)).astype(int).to_string())
trees=[]
def flat(nd):
    if 'leaf_value' in nd: return float('%.6g'%nd['leaf_value'])
    return [nd['split_feature'],nd['threshold'],nd['default_left']*1,flat(nd['left_child']),flat(nd['right_child'])]
o=dict(groups=G,feats=FL,base=I(bi),U=R4(v1),Un=R4(U),slope=R4(tr[:,1]*sc),scale=R4(sc),tl=np.round((tr[:,:1]+tr[:,1:]*np.arange(N,L)),6).tolist(),parts={g:I(sh(v)) for g,v in pin.items()},gap=I(np.nan_to_num(X[:,IX['avg4' if LAG else 'gap']]-(U[s] if LAG else 0)).reshape(S,-1)*sc[:,None]),
 X=np.round(tail(X),6).tolist(),phi=np.round(tail(phi*sc[s][:,None]),1).tolist(),pred=np.round(sh(pred*sc[s])[:,-H:],3).tolist(),err=I(np.round(err)),trees=[flat(ti['tree_structure']) for ti in m.dump_model()['tree_info']])
if LAG: o['ly']=I(sh((X[:,IX['ly']]-U[s])*sc[s]))
else: o.update(common=dict(products=PR,stores=ST,dates=[d.strftime('%Y-%m-%d') for d in wk[56:]],woy=I(woy[56:]),hol=I(hol[56:]),ta=R4(np.where((T<N+2),ta[56:],0)),real=R4(ta[56:]),t0=56,n=N,h=H,tm=tm,act=I(truth[:,56:]),disc=I(disc[:,56:]),disp=I(disp[:,56:]),btact=I(act),btnv=I(nv)))
json.dump(o,open(f'{OUT}/{MODE}.json','w'),separators=(',',':'))
