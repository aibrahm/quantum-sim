"""Run after node scripts/noise.mjs > noise.csv. Requires matplotlib."""
import csv
import json
import math
from pathlib import Path
import matplotlib.pyplot as plt

rows = json.loads(Path('src/components/hydrogen.json').read_text())
with open('noise.csv') as stream:
    data = list(csv.DictReader(stream))
assert len(data) == len(rows) * 6
p = float(data[0]['pX'])
phase = float(data[0]['pZ'])
n = int(data[0]['shots']) // 2
# E[1/K | K>0], K ~ Binomial(n,1-p). Evaluate from K=n down.
mass = (1-p)**n
inverse = 0
for k in range(n, 0, -1):
    inverse += mass / k
    mass *= k * p / ((n-k+1)*(1-p))
inverse /= 1-p**n

def rmse(row, assumed):
    _, _, a, b, _, d, e = row
    A, B = a-b, d+e
    gap = math.hypot(A, B)
    u, v = A/gap, (1-2*phase)*B/gap
    scale = 1/(1-2*assumed)
    bias = B*(B/gap-scale*v)
    variance = inverse*(A*A*(1-u*u)+(B*scale)**2*(1-v*v))
    return 1000*math.sqrt(bias*bias+variance)

r = [row[0] for row in rows]
fig, axes = plt.subplots(1, 2, figsize=(11, 5))
fig.subplots_adjust(top=.72, bottom=.24, left=.075, right=.97, wspace=.25)
fig.patch.set_facecolor('#fcf8ef')
fig.text(.06,.89,'When does correcting phase flips help?', fontsize=21, weight='bold')
fig.text(.06,.81,'Simulated H₂    /    6% bit flips    /    8% phase flips    /    2,000 shots per estimate', fontsize=12)
for ax in axes:
    ax.set_facecolor('none')
    ax.spines[['top','right','left']].set_visible(False)
    ax.grid(axis='y',alpha=.28)
    ax.set_xlabel('Bond length (Å)')
    ax.set_ylabel('RMSE (mHa)')
for i, assumed, color, label in [(1,0,'#42375c','Parity alone'),(2,phase,'#bb490a','Calibrated at 8%'),(5,.20,'#187572','Calibrated at 20%')]:
    y = [rmse(row,assumed) for row in rows]
    dots = [float(t['rmse_mHa']) for t in data[i::6]]
    for ax in axes:
        ax.plot(r,y,color=color,label=label,lw=2)
        ax.scatter(r,dots,color=color,s=10)
axes[0].legend(frameon=False,loc='upper left')
axes[0].set_ylim(0,125)
axes[1].set_xlim(.18,.85)
axes[1].set_ylim(6,11)
axes[1].set_title('Short bonds, enlarged',fontsize=11,loc='left')
fig.text(.06,.05,'Lines give the predicted error conditional on retaining shots in both bases. Dots show 500 paired trials.',fontsize=10)
fig.savefig('noise-sweep.png',dpi=175)
for row in rows:
    if rmse(row,phase)<rmse(row,0):
        print('First sampled distance favouring correction:',row[0])
        break
print('At 0.20 Å:',rmse(rows[0],0),rmse(rows[0],phase))
