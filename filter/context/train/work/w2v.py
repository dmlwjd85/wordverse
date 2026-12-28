import time,logging,numpy as np
from gensim.models import Word2Vec
from gensim.models.word2vec import LineSentence
logging.basicConfig(level=logging.INFO,format='%(asctime)s %(message)s')
t=time.time()
m=Word2Vec(vector_size=100,window=8,min_count=25,sg=1,negative=6,sample=2e-4,workers=2,epochs=3,seed=7,batch_words=20000)
m.build_vocab(LineSentence('w2v.txt',max_sentence_length=10000),progress_per=200000)
print('vocab',len(m.wv),time.time()-t,flush=True)
m.train(LineSentence('w2v.txt',max_sentence_length=10000),total_examples=m.corpus_count,epochs=3,report_delay=20)
ids=np.array([int(k) for k in m.wv.index_to_key]);cnt=np.array([m.wv.get_vecattr(k,'count') for k in m.wv.index_to_key])
np.savez('w2v.npz',ids=ids,cnt=cnt,vec=m.wv.vectors.astype('float32'))
print('done',time.time()-t)
