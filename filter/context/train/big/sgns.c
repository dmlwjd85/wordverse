// 낱말 벡터 학습 (skip-gram, negative sampling). 가운데 낱말마다 부정 표본을 함께 써서 빠르다.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <pthread.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <fcntl.h>
#include <time.h>
#define D 104
#define WIN 8
#define NEG 7
#define TAB (1<<25)
static int nf;static int32_t*F[8];static size_t L[8];static int V;static int32_t*ix,*ids;static int64_t*cnt;static float*A,*B;static int32_t*neg;static float*keep;
static volatile int64_t done;static int64_t total;static float LR0=.03f;static int EP=1,NT=2;static float SG[4096];
static double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}static double T0;
static inline float sig(float x){if(x>7.99f)return 1;if(x<-7.99f)return 0;return SG[(int)((x+8)*256)];}
static void*work(void*p){
  int id=(int)(intptr_t)p;uint64_t r=id*7919+17;int32_t s[4100];float lr=LR0;int64_t loc=0;
  float G[2*WIN*(NEG+1)] __attribute__((aligned(64)));
  for(int e=0;e<EP;e++)for(int f=0;f<nf;f++){
    size_t a=L[f]/NT*id,z=id==NT-1?L[f]:L[f]/NT*(id+1);while(a>0&&a<z&&F[f][a-1]!=-1)a++;
    while(a<z){
      int n=0;while(a<L[f]&&F[f][a]!=-1&&n<4096){int32_t w=ix[F[f][a++]];loc++;if(w<0)continue;r=r*25214903917ULL+11;if(keep[w]<(r&0xFFFF)/65536.f)continue;s[n++]=w;}
      if(a<L[f]&&F[f][a]==-1)a++;
      if(loc>200000){int64_t t=__sync_add_and_fetch(&done,loc);loc=0;float q=(double)t/total;lr=LR0*(1-q);if(lr<LR0*1e-3f)lr=LR0*1e-3f;if(id==0&&(t/100000000)!=((t-400000)/100000000)){fprintf(stderr,"%.1f%% %.0f초\n",100*q,now()-T0);}}
      for(int i=0;i<n;i++){
        r=r*25214903917ULL+11;int w=1+(r>>16)%WIN;int l=i-w<0?0:i-w,h=i+w>=n?n-1:i+w,c=0;float*in[2*WIN];
        for(int j=l;j<=h;j++)if(j!=i)in[c++]=A+(size_t)s[j]*D;
        if(!c)continue;
        float*out[NEG+1];out[0]=B+(size_t)s[i]*D;int k=1;
        for(int j=0;j<NEG;j++){r=r*25214903917ULL+11;int t=neg[(r>>16)&(TAB-1)];if(t!=s[i])out[k++]=B+(size_t)t*D;}
        for(int x=0;x<c;x++){float*u=in[x];__builtin_prefetch(u+64);for(int y=0;y<k;y++){float*v=out[y],d=0;for(int q=0;q<D;q++)d+=u[q]*v[q];G[x*(NEG+1)+y]=((y==0)-sig(d))*lr;}}
        float dv[(NEG+1)*D] __attribute__((aligned(64)));memset(dv,0,sizeof(float)*k*D);
        for(int x=0;x<c;x++){float*u=in[x],du[D] __attribute__((aligned(64)));memset(du,0,sizeof du);
          for(int y=0;y<k;y++){float g=G[x*(NEG+1)+y];float*v=out[y],*w2=dv+y*D;for(int q=0;q<D;q++){du[q]+=g*v[q];w2[q]+=g*u[q];}}
          for(int q=0;q<D;q++)u[q]+=du[q];}
        for(int y=0;y<k;y++){float*v=out[y],*w2=dv+y*D;for(int q=0;q<D;q++)v[q]+=w2[q];}
      }
    }
  }
  __sync_add_and_fetch(&done,loc);return 0;
}
int main(int c,char**v){
  int M=atoi(v[1]);EP=atoi(v[2]);const char*o=v[3];float samp=atof(v[4]);
  for(int i=5;i<c;i++){int fd=open(v[i],O_RDONLY);struct stat st;fstat(fd,&st);L[nf]=st.st_size/4;F[nf]=mmap(0,st.st_size,PROT_READ,MAP_SHARED,fd,0);madvise(F[nf],st.st_size,MADV_SEQUENTIAL);nf++;}
  int64_t*raw=calloc(M,8),tot=0;for(int f=0;f<nf;f++)for(size_t i=0;i<L[f];i++)if(F[f][i]>=0){raw[F[f][i]]++;tot++;}
  ix=malloc(M*4);ids=malloc(M*4);for(int i=0;i<M;i++){ix[i]=-1;if(raw[i]>=25){ix[i]=V;ids[V++]=i;}}
  cnt=malloc(V*8);int64_t kept=0;for(int i=0;i<V;i++){cnt[i]=raw[ids[i]];kept+=cnt[i];}
  keep=malloc(V*4);for(int i=0;i<V;i++){double q=(double)cnt[i]/kept;keep[i]=(sqrt(q/samp)+1)*samp/q;}
  neg=malloc(TAB*4L);double z=0,s=0;for(int i=0;i<V;i++)z+=pow(cnt[i],.75);int k=0;s=pow(cnt[0],.75)/z;for(long i=0;i<TAB;i++){neg[i]=k;if((i+1)/(double)TAB>s&&k<V-1)s+=pow(cnt[++k],.75)/z;}
  for(int i=0;i<4096;i++)SG[i]=1/(1+exp(-((i+.5)/256-8)));
  posix_memalign((void**)&A,64,(size_t)V*D*4);posix_memalign((void**)&B,64,(size_t)V*D*4);memset(B,0,(size_t)V*D*4);uint64_t r=1;for(size_t i=0;i<(size_t)V*D;i++){r=r*25214903917ULL+11;A[i]=((r&0xFFFF)/65536.f-.5f)/D;}
  total=tot*EP;fprintf(stderr,"낱말 종류 %d, 모두 %.0fM\n",V,tot/1e6);T0=now();
  pthread_t t[8];for(int i=0;i<NT;i++)pthread_create(t+i,0,work,(void*)(intptr_t)i);for(int i=0;i<NT;i++)pthread_join(t[i],0);
  FILE*f=fopen(o,"wb");int32_t h[2]={V,D};fwrite(h,4,2,f);fwrite(ids,4,V,f);fwrite(cnt,8,V,f);fwrite(A,4,(size_t)V*D,f);fclose(f);fprintf(stderr,"끝 %.0f초\n",now()-T0);return 0;
}
