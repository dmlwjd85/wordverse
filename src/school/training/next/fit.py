from corpus21 import *
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
data=np.loadtxt('train21.csv',delimiter=',')
X=data[:,4:];y=data[:,2]
weights=(data[:,3]**-.55)*np.where(data[:,0]>=5,.42,1.)
weights/=np.mean(weights)
def fit(sel):
 clf=HistGradientBoostingClassifier(learning_rate=.08,max_iter=110,max_leaf_nodes=10,l2_regularization=3,min_samples_leaf=48,early_stopping=False,random_state=512)
 return clf.fit(X[sel],y[sel],sample_weight=weights[sel])
mask=data[:,0]==4
scores=fit(data[:,0]<4).decision_function(X[mask])
out=np.c_[data[mask,1:3],scores]
groups=np.split(out,np.where(np.diff(out[:,0]))[0]+1)
print('cross-fit development (not a blind score)',len(groups),np.mean([row[row[:,2].argmax(),1] for row in groups]),flush=True)
clf=fit(np.ones(len(y),dtype=bool))
m=read('rank.json')
m['bias']=clf._baseline_prediction.item()
for pred, in clf._predictors:
 tree=[]
 for n in pred.nodes:
  if n['is_leaf']:tree.append([-1,round(float(n['value']),7)])
  else:tree.append([int(n['feature_idx']),float(n['num_threshold']),int(n['left']),int(n['right'])])
 m['trees'].append(tree)
m['stats']['labels']=len(read('training21.json'))
m['stats']['trainingQueries']=int(sum(y[data[:,0]<5]))
dump('recommend21.json',m)
print(m['stats'],flush=True)
