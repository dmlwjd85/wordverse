// 두 글자 사이에 빈칸이 있는지 앞뒤 글자로 맞히는 작은 모델. 줄 끝에서 갈라진 낱말을 이어 붙이는 데 쓴다.
//   python3 dump.py                                      말뭉치 → text.u16, held.u16
//   gcc -O3 -march=native -ffast-math wrap.c -o wrapc -lm && ./wrapc 20 1 0.1 1e-7 w20.f32
//   python3 pack.py 20                                   → wrap20.bin (app/models/wrap.bin)
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <math.h>
#include <string.h>
#define N 24
static int BITS=20;static uint32_t MASK;
static inline int han(uint16_t c){return c>=0xAC00&&c<=0xD7A3;}
static inline uint16_t norm(uint16_t c){if(c>='0'&&c<='9')return '0';if((c>='a'&&c<='z')||(c>='A'&&c<='Z'))return 'a';return c;}
static inline uint32_t end(uint32_t h){h^=h>>15;h*=0x85ebca6bu;h^=h>>13;return h&MASK;}
#define SEED(k) ((uint32_t)(k)*0x9E3779B1u)
#define MIX(h,c) (((h)^(uint32_t)(c))*0x01000193u)
// L: 앞 글자(가까운 것부터 6개), R: 뒤 글자(가까운 것부터 6개). 없으면 '\n'
static int feats(const uint16_t*L,const uint16_t*R,uint32_t*f){
  int n=0;uint32_t h;
  f[n++]=0;
  for(int k=1;k<=5;k++){h=SEED(k);for(int i=0;i<k;i++)h=MIX(h,L[i]);f[n++]=end(h);}
  for(int k=1;k<=5;k++){h=SEED(8+k);for(int i=0;i<k;i++)h=MIX(h,R[i]);f[n++]=end(h);}
  static const int P[7][2]={{1,1},{2,1},{1,2},{2,2},{3,1},{1,3},{3,3}};
  for(int j=0;j<7;j++){h=SEED(16+j);for(int i=0;i<P[j][0];i++)h=MIX(h,L[i]);h=MIX(h,1);for(int i=0;i<P[j][1];i++)h=MIX(h,R[i]);f[n++]=end(h);}
  // 앞 조각, 뒤 조각(말마디의 앞부분과 뒷부분), 둘을 붙인 말마디
  int a=0,b=0;while(a<6&&han(L[a]))a++;while(b<6&&han(R[b]))b++;
  h=SEED(32);for(int i=a-1;i>=0;i--)h=MIX(h,L[i]);if(a==6)h=MIX(h,2);f[n++]=end(h);
  h=SEED(33);for(int i=0;i<b;i++)h=MIX(h,R[i]);if(b==6)h=MIX(h,2);f[n++]=end(h);
  h=SEED(34);for(int i=a-1;i>=0;i--)h=MIX(h,L[i]);for(int i=0;i<b;i++)h=MIX(h,R[i]);if(a==6||b==6)h=MIX(h,2);f[n++]=end(h);
  h=SEED(35);h=MIX(h,a);h=MIX(h,b);f[n++]=end(h);
  return n;
}
static uint16_t*load(const char*p,size_t*n){FILE*f=fopen(p,"rb");fseek(f,0,SEEK_END);*n=ftell(f)/2;rewind(f);uint16_t*d=malloc(*n*2);if(fread(d,2,*n,f)!=*n)exit(1);fclose(f);for(size_t i=0;i<*n;i++)d[i]=norm(d[i]);return d;}
// 자리 i: d[i-1]과 다음 글자 사이. 빈칸이면 건너뛴 다음 글자가 뒤.
static int spot(const uint16_t*d,size_t n,size_t i,uint16_t*L,uint16_t*R,int*y){
  if(!han(d[i-1]))return 0;size_t r=i;*y=0;if(d[r]==' '){r++;*y=1;}
  if(r>=n||!han(d[r]))return 0;
  int k=0;for(size_t j=i;k<6;k++){if(j==0||d[j-1]=='\n'){L[k]='\n';}else L[k]=d[--j];}
  k=0;for(size_t j=r;k<6;k++){if(j>=n||d[j]=='\n')R[k]='\n';else R[k]=d[j++];}
  return 1;
}
int main(int c,char**v){
  BITS=atoi(v[1]);MASK=(1u<<BITS)-1;int passes=atoi(v[2]);float lr=atof(v[3]),l2=atof(v[4]);
  size_t n,m;uint16_t*d=load("text.u16",&n),*t=load("held.u16",&m);
  float*w=calloc(MASK+1,4),*g=calloc(MASK+1,4);uint32_t f[N];uint16_t L[6],R[6];int y;
  for(int p=0;p<passes;p++){double loss=0;size_t cnt=0;
    for(size_t i=1;i+1<n;i++){if(!spot(d,n,i,L,R,&y))continue;
      int k=feats(L,R,f);float s=0;for(int j=0;j<k;j++)s+=w[f[j]];
      float q=1/(1+expf(-s)),e=q-y;loss-=y?logf(q+1e-9f):logf(1-q+1e-9f);cnt++;
      for(int j=0;j<k;j++){uint32_t x=f[j];float G=e+l2*w[x];g[x]+=G*G;w[x]-=lr*G/sqrtf(g[x]+1e-3f);}
    }
    size_t ok=0,all=0,sp=0,fs=0,fn=0;double hl=0;
    for(size_t i=1;i+1<m;i++){if(!spot(t,m,i,L,R,&y))continue;int k=feats(L,R,f);float s=0;for(int j=0;j<k;j++)s+=w[f[j]];
      float q=1/(1+expf(-s));hl-=y?logf(q+1e-9f):logf(1-q+1e-9f);all++;sp+=y;if((s>0)==y)ok++;else if(y)fn++;else fs++;}
    fprintf(stderr,"%d번째 학습 손실 %.4f (%zuM 자리) 시험 %.4f 맞음 %.3f%% 빈칸 비율 %.3f 없는데 띄움 %.3f%% 놓침 %.3f%%\n",p+1,loss/cnt,cnt/1000000,hl/all,100.0*ok/all,(double)sp/all,100.0*fs/(all-sp),100.0*fn/sp);
  }
  FILE*o=fopen(v[5],"wb");fwrite(w,4,MASK+1,o);fclose(o);return 0;
}
