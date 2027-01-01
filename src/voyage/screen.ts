// 도트 우주를 그리는 붓. 낮은 해상도 화면에 그림 조각을 세우고, 하늘은 색 계단과 점묘로 칠한다.
import { rasterSize } from './flightPace';
import type { Vec } from './steer';

/** 그림 한 장: 위치, 크기, 조각 번호, 물들임, 투명도(점으로 흩어짐), 기울기. */
export const FIELDS = 14;

const HEAD = `#version 300 es
precision highp float;
`;
// 4x4 점묘. 색 계단 사이와 옅어지는 그림을 반투명 대신 점으로 표현한다.
const BAYER = `
float bayer(vec2 p){
  int y=int(p.y),xy=int(p.x)^y;
  int rank=((xy&1)<<3)|((y&1)<<2)|(xy&2)|((y&2)>>1);
  return (float(rank)+.5)/16.;
}`;
const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s;}`;

const BAKE_VS = `${HEAD}
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
// 구름의 두께, 다른 빛깔 구름, 은하수, 밝은 가장자리를 여섯 면에 한 번만 굽는다.
const BAKE_FS = `${HEAD}${NOISE}
uniform vec3 uF,uR,uU;uniform float uSize;out vec4 o;
void main(){
  vec2 q=(gl_FragCoord.xy/uSize)*2.-1.;
  vec3 d=normalize(uF+uR*q.x+uU*q.y);
  vec3 w=vec3(fbm(d*1.7+4.),fbm(d*1.7+9.),fbm(d*1.7+15.))-.5;
  float a=fbm(d*2.1+w*2.2+vec3(2.,0.,7.));
  float b=fbm(d*1.6-w*2.4+vec3(11.,5.,1.));
  float belt=exp(-pow(dot(d,normalize(vec3(.35,.86,-.36)))*2.6+(w.x+w.y)*1.1,2.));
  float lump=fbm(d*6.5+w*3.);
  float cloud=smoothstep(.47,.8,a+belt*.13+(lump-.5)*.26);
  float mist=smoothstep(.5,.82,b+(lump-.5)*.22);
  float edge=fbm(d*2.1+w*2.2+vec3(2.,0.,7.)+vec3(.05,.09,-.03));
  o=vec4(cloud,mist,belt*(.35+.9*lump),clamp(.5+(a-edge)*7.,0.,1.));
}`;
const SKY_FS = `${HEAD}${BAYER}
uniform samplerCube uSky;uniform mat3 uCam;uniform vec2 uHalf,uRes;uniform float uGlow,uTime,uLush,uRays,uDance;
uniform vec3 uWarm[8],uCool[8];out vec4 o;
void main(){
  vec2 q=(gl_FragCoord.xy/uRes*2.-1.)*uHalf;
  vec3 d=normalize(uCam*vec3(q,-1.));
  vec4 s=texture(uSky,d);
  float th=bayer(gl_FragCoord.xy);
  float body=s.r,cool=s.g,lit=s.a;
  float el=0.,az=0.;
  if(uLush>0.||uRays>.01||uDance>.01)el=asin(clamp(d.y,-1.,1.));
  if(uRays>.01||uDance>.01)az=atan(d.x,-d.z);
  // 넓은 밤하늘은 어둡고 고요하게, 구름 마루만 환하게 남긴다.
  body*=body*(1.6-.6*body);cool*=cool;
  float v=.35+body*(1.7+3.3*lit)+cool*(1.05+1.7*lit)+s.b*.7;
  v*=mix(.34,1.,uGlow);
  // 글자별 동네에서는 지평선에서 빛이 번져 올라온다.
  if(uLush>0.){
    float dy=(el-.03)*2.2;
    v+=uLush*(exp(-dy*dy)*2.1+.35);
  }
  float shift=0.;
  if(uRays>.01){
    float w=az*7.+sin(az*3.+uTime*.13)*1.7;
    float ray=max(0.,sin(w)*.6+sin(w*2.3-uTime*.22)*.4);
    v+=uRays*ray*ray*2.3*smoothstep(-.1,.8,el);
  }
  if(uDance>.01){
    float w=.34+.1*sin(az*3.+uTime*.12)+.045*sin(az*7.-uTime*.21);
    float up=el-w,folds=.62+.38*sin(az*34.+sin(az*9.+uTime*.3)*3.);
    float band=smoothstep(0.,.03,up)*exp(-max(0.,up)*4.6)*folds;
    v+=uDance*band*3.6;shift=-uDance*band*1.4;
  }
  float k=step(th,clamp((cool*1.25-body*.9)*1.6+.12+shift,0.,1.));
  int i=int(clamp(floor(v+th*.92),0.,7.));
  o=vec4(mix(uWarm[i],uCool[i],k),1.);
}`;
// 멀리 둘러선 풍경. 구역마다 그린 긴 그림을 지평선에 두르고 아래는 땅빛으로 잇는다.
const LAND_FS = `${HEAD}precision highp sampler2DArray;${BAYER}
uniform sampler2DArray uArt;uniform mat3 uCam;uniform vec2 uHalf,uRes;uniform vec4 uWide[2];uniform vec3 uSpot[2];uniform float uSpan[2];uniform vec3 uFloor[2];uniform vec3 uMist;out vec4 o;
void main(){
  vec2 q=(gl_FragCoord.xy/uRes*2.-1.)*uHalf;
  vec3 d=normalize(uCam*vec3(q,-1.));
  float th=bayer(gl_FragCoord.xy),el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z)/6.2831853+.5;
  if(uSpot[0].y+uSpot[1].y<=th)discard;
  int i=th*(uSpot[0].y+uSpot[1].y)<uSpot[1].y?1:0;
  float u=abs(fract(az*3.+float(i)*.21)*2.-1.),v=(uSpot[i].z-el)/uSpan[i];
  if(v<0.)discard;
  vec3 c;
  if(v<1.){
    vec4 t=textureLod(uArt,vec3(mix(uWide[i].x,uWide[i].z,clamp(u,.002,.998)),mix(uWide[i].y,uWide[i].w,clamp(v,.004,.996)),uSpot[i].x),0.);
    if(t.a<.5)discard;
    c=mix(t.rgb,uMist,.2+.22*(1.-v));
  }else{
    float down=floor((v-1.)*1.7+th*.95)/6.;
    c=mix(uFloor[i],uMist*.42,clamp(down,0.,1.));
  }
  o=vec4(c,1.);
}`;
// 철길과 땅. 점묘로 가장자리를 우주에 흩어 놓는다.
const MESH_VS = `${HEAD}
layout(location=0) in vec3 aPos;layout(location=1) in vec4 aPaint;layout(location=2) in vec2 aMore;
uniform mat4 uVP;uniform vec3 uEye;out vec4 vPaint;out vec2 vMore;out float vFar;
out vec3 vTrack;
void main(){gl_Position=uVP*vec4(aPos,1.);vPaint=aPaint;vMore=aMore;vFar=length(aPos-uEye);vTrack=aPos;}`;
const MESH_FS = `${HEAD}precision highp sampler2DArray;${BAYER}
in vec3 vTrack;
in vec4 vPaint;in vec2 vMore;in float vFar;uniform sampler2DArray uArt;uniform vec4 uTile;uniform float uTileLayer,uShown;uniform vec3 uMist,uGround,uTint;uniform float uHaze;out vec4 o;
void main(){
  float th=bayer(gl_FragCoord.xy);
  if(vMore.x*uShown*clamp((210.-vFar)/60.,0.,1.)<=th)discard;
  vec3 c=vPaint.rgb;
  if(vMore.y>.5){
    vec2 m=abs(fract(vPaint.xy*.5)*2.-1.);
    // 멀고 비스듬한 땅은 흙빛 쪽으로 눌러 준다. 무늬는 원본 점 하나에서 고른다.
    vec2 a=dFdx(vPaint.xy)*vec2(256.,128.)*.5,b=dFdy(vPaint.xy)*vec2(256.,128.)*.5;
    float lod=clamp(floor(log2(max(1.,max(length(a),length(b))))+.65),0.,3.);
    vec3 t=textureLod(uArt,vec3(mix(uTile.xy,uTile.zw,clamp(m,.03,.97)),uTileLayer),0.).rgb;
    float light=floor(vPaint.z*6.+(th-.5)*.9)/6.;
    c=mix(t,uGround,.18+lod*.14)*uTint*(.62+.66*light);
  }
  if(vMore.y<.5){
    // World-locked texels: a small palette of cuts and glints on the timber and steel.
    vec3 tile=floor(vTrack*6.);
    float n=mod(dot(tile,vec3(3.,7.,5.)),13.);
    float shade=n<2.?0.79:(n>10.?1.14:1.);
    c=mix(c*shade,c,smoothstep(12.,34.,vFar));
    c=floor(c*20.+.5)/20.;
  }
  float mist=clamp((vFar-46.*uHaze)/(170.*uHaze),0.,.82);
  o=vec4(mix(c,uMist,vMore.y<.5 ? floor(mist*16.)/16. : mist),1.);
}`;

const SPRITE_VS = `${HEAD}
layout(location=0) in vec4 aPos;   // xyz, 기울기
layout(location=1) in vec4 aSize;  // 너비, 높이, 조각, 종류
layout(location=2) in vec4 aTint;
layout(location=3) in vec2 aMore;  // 섞을 정도, 늘임
uniform mat4 uVP;uniform vec3 uRight,uUp,uEye;uniform vec2 uRes;uniform sampler2D uFrames;
out vec2 vUv;flat out float vLayer;out vec2 vIn;out vec4 vTint;flat out float vKind;flat out vec3 vBall;out float vMix;out float vFar;flat out vec4 vBox;
void main(){
  vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);
  vec4 f=texelFetch(uFrames,ivec2(int(aSize.z),0),0);vLayer=texelFetch(uFrames,ivec2(int(aSize.z),1),0).x;
  float kind=mod(aSize.w,10.);
  bool ball=kind>2.5&&kind<3.5;
  // 4와 5는 그림의 왼쪽 반과 오른쪽 반이다.
  if(kind>3.5&&kind<5.5)c.x=kind<4.5?c.x*.5:.5+c.x*.5;
  vec2 p=(c-.5)*aSize.xy;
  float turn=ball?0.:aPos.w;
  float s=sin(turn),k=cos(turn);p=mat2(k,s,-s,k)*p;
  vec3 w=aPos.xyz+uRight*p.x+uUp*p.y;
  gl_Position=uVP*vec4(w,1.);
  float flip=aSize.w>=10.?1.:0.;
  vIn=c*2.-1.;
  vUv=vec2(mix(f.x,f.z,flip>.5?1.-c.x:c.x),mix(f.w,f.y,c.y));
  vBox=f;vTint=aTint;vKind=kind;vBall=vec3(aPos.w,aMore);vMix=ball?0.:aMore.x;vFar=length(aPos.xyz-uEye);
}`;
// 종류 0 그림, 1 빛무리, 3 자전하는 별, 4와 5 반쪽 그림, 6 색칠한 배
const SPRITE_FS = `${HEAD}precision highp sampler2DArray;${BAYER}
in vec2 vUv;flat in float vLayer;in vec2 vIn;in vec4 vTint;flat in float vKind;flat in vec3 vBall;in float vMix;in float vFar;flat in vec4 vBox;
uniform sampler2DArray uAtlas;uniform sampler2D uMeanings;uniform vec3 uMist;out vec4 o;
uniform float uHaze;
float fogged(){return clamp((vFar-70.*uHaze*uHaze)/(250.*uHaze),0.,.86);}
// 뜻마다 한 구역씩 제 빛깔을 가진 별. 땅 그림을 공에 감아 돌린다.
void ball(float th){
  vec2 q=vIn*1.02;float r2=dot(q,q);
  if(r2>1.||vTint.a<=th)discard;
  vec3 n=vec3(q,sqrt(1.-r2));
  float c=cos(.2),s=sin(.2);n=vec3(c*n.x-s*n.y,s*n.x+c*n.y,n.z);
  float lon=atan(n.x,n.z)+vBall.x,lat=asin(clamp(n.y,-1.,1.));
  float u=abs(fract(lon/6.2831853*1.5)*2.-1.),v=lat/3.1415927+.5;
  float L=dot(textureLod(uAtlas,vec3(mix(vBox.xy,vBox.zw,vec2(clamp(u,.01,.99),clamp(1.-v,.02,.98))),vLayer),0.).rgb,vec3(.3,.59,.11));
  float sector=lon/6.2831853*vBall.y+(L-.5)*.34;
  int i=int(mod(floor(sector+.5),max(1.,vBall.y)));
  vec3 base=texelFetch(uMeanings,ivec2(i,int(vBall.z)),0).rgb;
  float light=dot(n,normalize(vec3(-.45,.62,.64)));
  float tone=clamp(.36+light*.5+(L-.5)*.95,0.,1.)*4.6;
  int step=int(clamp(floor(tone+(th-.5)*.7),0.,4.));
  vec3 night=mix(vec3(.09,.08,.3),base*.4,.35);
  vec3 col=step==0?mix(night,base,.24):step==1?mix(night,base,.52):step==2?mix(night,base,.8):step==3?base:mix(base,vec3(1.,.98,.9),.45);
  if(r2>.9)col=mix(base,vec3(.62,.94,1.),.55)*(light>-.2?1.:.62);
  o=vec4(mix(col,uMist,fogged()),1.);
}
// 배 색칠하기. 콩별이의 노란 몸과 하얀 곳은 두고 나머지 빛깔만 돌린다. garage.ts의 repaint와 같은 셈이다.
vec3 repaint(vec3 c,float hue){
  float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),d=hi-lo;
  if(d<.09||hue==0.)return c;
  float h=(hi==c.r?mod((c.g-c.b)/d+6.,6.):hi==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.)/6.;
  if(h>.095&&h<.185&&d/hi>.35&&hi>.62)return c;
  h=fract(h+hue+1.);
  vec3 q=mod(vec3(5.,3.,1.)+h*6.,6.);
  return hi-d*clamp(min(q,4.-q),0.,1.);
}
void main(){
  float th=bayer(gl_FragCoord.xy);
  if(vKind>2.5&&vKind<3.5){ball(th);return;}
  if(vKind>.5&&vKind<1.5){
    float d=max(0.,1.-length(vIn));
    float v=floor(d*d*5.*vTint.a+th*.94)/5.;
    if(v<=0.)discard;
    o=vec4(vTint.rgb*v*.5,1.);return;
  }
  // Virtual Scale2x. Pick a single original texel for each quadrant.
  // This keeps the 11-page atlas small on phones and keeps outlines sharp.
  vec2 q=vUv*vec2(textureSize(uAtlas,0).xy);
  ivec3 p=ivec3(floor(q),vLayer);
  vec4 t=texelFetch(uAtlas,p,0);
  if(max(length(dFdx(q)),length(dFdy(q)))<1.){
    ivec3 dx=ivec3(fract(q.x)<.5?-1:1,0,0),dy=ivec3(0,fract(q.y)<.5?-1:1,0);
    vec4 a=texelFetch(uAtlas,p+dx,0), b=texelFetch(uAtlas,p+dy,0);
    if(a==b && a!=texelFetch(uAtlas,p-dx,0) && b!=texelFetch(uAtlas,p-dy,0))t=a;
  }
  if(t.a<.5||vTint.a<=th)discard;
  vec3 c=vKind>5.5?repaint(t.rgb,vMix)*vTint.rgb:mix(t.rgb*vTint.rgb,vTint.rgb,vMix);
  o=vec4(mix(c,uMist,fogged()),1.);
}`;
const STAR_VS = `${HEAD}
layout(location=0) in vec4 aDir;   // 방향, 씨앗
layout(location=1) in vec2 aLook;  // 크기, 색
uniform mat4 uVP;uniform vec3 uEye;uniform float uTime,uDim,uPixel;out float vC;flat out float vS;out float vB;
void main(){
  gl_Position=uVP*vec4(uEye+aDir.xyz*900.,1.);
  gl_Position.z=gl_Position.w*.99999;
  float tw=sin(uTime*(.6+fract(aDir.w*7.1)*1.6)+aDir.w*50.);
  vS=aLook.x;vC=aLook.y;vB=(.72+.28*tw)*uDim;
  if(vS>2.&&tw<-.2)vS=3.;
  vS=max(1.,floor(vS*uPixel+.5));
  gl_PointSize=vS;
}`;
const STAR_FS = `${HEAD}${BAYER}
in float vC;flat in float vS;in float vB;out vec4 o;
void main(){
  vec2 p=floor(gl_PointCoord*vS)-floor(vS*.5);
  if(vS>2.&&abs(p.x)*abs(p.y)>0.)discard;
  if(vB<bayer(gl_FragCoord.xy)*.9)discard;
  vec3 c=vC<.3?vec3(.78,.88,1.):vC<.55?vec3(1.,.95,.78):vC<.8?vec3(.72,.76,1.):vec3(1.,.78,.9);
  float edge=vS>2.&&(abs(p.x)+abs(p.y))>1.?.55:1.;
  o=vec4(c*edge,1.);
}`;
// 가까이 스쳐 지나는 먼지. 빠를수록 길게 늘어난다.
const DUST_VS = `${HEAD}
layout(location=0) in vec4 aSeed;
uniform mat4 uVP;uniform vec3 uEye,uFlow;uniform float uBox;out float vA;
void main(){
  vec3 p=mod(aSeed.xyz*uBox-uEye,uBox)-uBox*.5+uEye;
  p-=uFlow*aSeed.w*float(gl_VertexID&1);
  float d=length(p-uEye);
  vA=smoothstep(uBox*.5,uBox*.2,d)*smoothstep(1.5,6.,d)*(gl_VertexID%2==0?1.:.25);
  gl_Position=uVP*vec4(p,1.);
}`;
const DUST_FS = `${HEAD}${BAYER}
in float vA;out vec4 o;void main(){if(vA<=bayer(gl_FragCoord.xy))discard;o=vec4(.72,.82,1.,1.);}`;

function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
    throw Error(gl.getProgramInfoLog(p) ?? 'program');
  const names = new Map<string, WebGLUniformLocation | null>();
  return {
    p,
    u(name: string) {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(p, name));
      return names.get(name)!;
    },
  };
}
type Program = ReturnType<typeof program>;

export type Eye = { pos: Vec; right: Vec; up: Vec; forward: Vec; fov: number };
/** 그림판 한 장의 크기. 여러 장을 겹쳐 두고 필요한 장부터 채운다. */
export const page = { width: 1024, height: 640 };
/** 지금 서 있는 곳의 하늘과 풍경. */
export type Scene = {
  warm: Float32Array; cool: Float32Array; mist: number[]; lush: number; glow: number; rays: number; dance: number; haze: number;
  wide: { box: number[]; layer: number; show: number; top: number; span: number; floor: number[] }[];
  tile?: { box: number[]; layer: number; tone: number[]; tint: number[] };
  shown: number;
};

export class Batch {
  data: Float32Array;
  count = 0;
  private cap: number;
  constructor(cap: number) {
    this.cap = cap;
    this.data = new Float32Array(cap * FIELDS);
  }
  private eye?: Eye;
  private halfWidth = 0;
  private halfHeight = 0;
  reset(eye?: Eye, aspect = 1) {
    this.count = 0;
    this.eye = eye;
    if (eye) {
      this.halfHeight = Math.tan(eye.fov / 2);
      this.halfWidth = this.halfHeight * aspect;
    }
  }
  // Keep the selected globe clear in screen space. Only docked frames pay
  // for this pass. The original sprites, picking data and physics stay intact.
  clearAround(start: number, x: number, y: number, radius: number) {
    const e = this.eye;
    if (!e) return;
    const d = this.data, f = e.forward, r = e.right, u = e.up;
    let out = start;
    for (let i = start; i < this.count; i++) {
      const j = i * FIELDS;
      const a = d[j]-e.pos[0], b = d[j+1]-e.pos[1], c = d[j+2]-e.pos[2];
      const z = a*f[0]+b*f[1]+c*f[2];
      const dx = a*r[0]+b*r[1]+c*r[2]-z*x;
      const dy = a*u[0]+b*u[1]+c*u[2]-z*y;
      const bound = .5 * Math.hypot(d[j+4],d[j+5]);
      // Cull near-camera scenery that fills the screen even off centre.
      if (bound > z*this.halfHeight*.84 || dx*dx+dy*dy < (radius*z+bound)**2) continue;
      if (out !== i) d.copyWithin(out*FIELDS,j,j+FIELDS);
      out++;
    }
    this.count = out;
  }
  // 위치, 기울기 / 너비, 높이, 조각, 종류(+10 좌우 뒤집기) / 물들임 rgba / 흰빛 섞기
  // 자전하는 별은 기울기 자리에 돌린 각도, 마지막 둘에 뜻의 수와 빛깔 줄 번호를 쓴다.
  add(
    x: number, y: number, z: number, turn: number,
    w: number, h: number, frame: number, kind: number,
    r = 1, g = 1, b = 1, a = 1, mix = 0, more = 0,
  ) {
    if (this.count >= this.cap || a <= 0) return;
    // Billboards have constant camera depth. A conservative rotated bound
    // keeps partially visible objects and leaves picking and physics intact.
    const eye = this.eye;
    if (eye) {
      const dx = x - eye.pos[0], dy = y - eye.pos[1], dz = z - eye.pos[2];
      const f = eye.forward, r = eye.right, u = eye.up;
      const zEye = dx*f[0] + dy*f[1] + dz*f[2];
      if (zEye < 0.39) return;
      const pad = (Math.abs(w) + Math.abs(h)) * 0.5;
      if (Math.abs(dx*r[0] + dy*r[1] + dz*r[2]) > this.halfWidth*zEye + pad ||
          Math.abs(dx*u[0] + dy*u[1] + dz*u[2]) > this.halfHeight*zEye + pad) return;
    }
    const d = this.data, i = this.count++ * FIELDS;
    d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = turn;
    d[i + 4] = w; d[i + 5] = h; d[i + 6] = frame; d[i + 7] = kind;
    d[i + 8] = r; d[i + 9] = g; d[i + 10] = b; d[i + 11] = a;
    d[i + 12] = mix; d[i + 13] = more;
  }
}

type SpriteBuffer = { array: WebGLVertexArrayObject; buffer: WebGLBuffer };

export function packSprites(out: Float32Array, solid: Batch, glow: Batch) {
  let j = 0;
  for (const batch of [solid, glow]) {
    for (let i = 0; i < batch.count * FIELDS; i += FIELDS) {
      for (let k = 0; k < FIELDS; k++) {
        const dst = j + k;
        out[dst] = out[dst + FIELDS] = out[dst + 2 * FIELDS] = out[dst + 3 * FIELDS] = batch.data[i+k];
      }
      j += 4 * FIELDS;
    }
  }
  return j;
}

/** Camera and sprite preparation stay with the controls even if WebGL runs off-thread. */
export class View {
  dots = [1, 1];
  readonly solid: Batch;
  readonly glow: Batch;
  constructor(shared?: View) {
    this.solid = shared?.solid ?? new Batch(5200);
    this.glow = shared?.glow ?? new Batch(900);
  }
  /** 화면 좌표(점 단위)와 거리. 뒤에 있으면 거리가 음수다. */
  project(eye: Eye, p: Vec): Vec {
    const dx = p[0] - eye.pos[0], dy = p[1] - eye.pos[1], dz = p[2] - eye.pos[2];
    const x = dx * eye.right[0] + dy * eye.right[1] + dz * eye.right[2];
    const y = dx * eye.up[0] + dy * eye.up[1] + dz * eye.up[2];
    const z = dx * eye.forward[0] + dy * eye.forward[1] + dz * eye.forward[2];
    const f = this.dots[1] / 2 / Math.tan(eye.fov / 2);
    return [this.dots[0] / 2 + (x / z) * f, this.dots[1] / 2 - (y / z) * f, z];
  }
}

export class Screen extends View {
  gl: WebGL2RenderingContext;
  private sky: Program;
  private sprite: Program;
  private land: Program;
  private mesh: Program;
  private meshBuffer: WebGLBuffer;
  private meshArray: WebGLVertexArrayObject;
  private meshCount = 0;
  private star: Program;
  private dust: Program;
  private cube: WebGLTexture;
  private atlas = null as WebGLTexture | null;
  private frames = null as WebGLTexture | null;
  private meanings = null as WebGLTexture | null;
  private solids: SpriteBuffer;
  private lights: SpriteBuffer;
  private packed?: Float32Array;
  private quads?: SpriteBuffer;
  private starArray: WebGLVertexArrayObject;
  private dustArray: WebGLVertexArrayObject;
  private starCount = 1500;
  private dustCount = 240;

  private canvas: HTMLCanvasElement | OffscreenCanvas;
  constructor(canvas: HTMLCanvasElement | OffscreenCanvas, touch = false, shared?: View) {
    super(shared);
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: true,
      powerPreference: 'low-power',
    });
    if (!gl) throw Error('webgl2');
    this.gl = gl;
    gl.disable(gl.DITHER);
    this.sky = program(gl, BAKE_VS, SKY_FS);
    this.sprite = program(gl, SPRITE_VS, SPRITE_FS);
    this.land = program(gl, BAKE_VS, LAND_FS);
    this.mesh = program(gl, MESH_VS, MESH_FS);
    this.star = program(gl, STAR_VS, STAR_FS);
    this.dust = program(gl, DUST_VS, DUST_FS);
    this.cube = this.bake(touch ? 384 : 768);
    this.solids = this.spriteBuffer(this.solid.data.byteLength, true);
    this.lights = this.spriteBuffer(this.glow.data.byteLength, true);
    this.meshBuffer = gl.createBuffer()!;
    this.meshArray = gl.createVertexArray()!;
    gl.bindVertexArray(this.meshArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.meshBuffer);
    for (const [i, n, at] of [[0, 3, 0], [1, 4, 3], [2, 2, 7]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at * 4);
    }
    this.starArray = this.staticPoints(this.starCount, 6, (d, i, rnd) => {
      const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
      const big = rnd();
      d.set([Math.cos(a) * r, z, Math.sin(a) * r, rnd(), big > 0.975 ? 5 : big > 0.9 ? 3 : big > 0.62 ? 2 : 1, rnd()], i * 6);
    }, [[0, 4, 0], [1, 2, 4]]);
    this.dustArray = this.staticPoints(this.dustCount * 2, 4, (d, i, rnd) => {
      if (i % 2) d.copyWithin(i * 4, (i - 1) * 4, i * 4);
      else d.set([rnd(), rnd(), rnd(), 0.5 + rnd()], i * 4);
    }, [[0, 4, 0]]);
    gl.bindVertexArray(null);
  }
  private staticPoints(
    n: number, size: number,
    fill: (d: Float32Array, i: number, rnd: () => number) => void,
    parts: number[][],
  ) {
    const gl = this.gl;
    let seed = 20261230;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const data = new Float32Array(n * size);
    for (let i = 0; i < n; i++) fill(data, i, rnd);
    const array = gl.createVertexArray()!;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [i, c, at] of parts) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, c, gl.FLOAT, false, size * 4, at * 4);
    }
    return array;
  }
  private bake(size: number) {
    const gl = this.gl;
    const cube = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube);
    for (let i = 0; i < 6; i++)
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, v);
    const brush = program(gl, BAKE_VS, BAKE_FS);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, size, size);
    gl.useProgram(brush.p);
    gl.uniform1f(brush.u('uSize'), size);
    const empty = gl.createVertexArray();
    gl.bindVertexArray(empty);
    const faces = [
      [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
      [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
      [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
    ];
    faces.forEach(([f, r, u], i) => {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cube, 0);
      gl.uniform3fv(brush.u('uF'), f);
      gl.uniform3fv(brush.u('uR'), r);
      gl.uniform3fv(brush.u('uU'), u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteVertexArray(empty);
    gl.deleteFramebuffer(target);
    gl.deleteProgram(brush.p);
    return cube;
  }
  /** 그림판을 겹칠 자리와 조각의 자리. 아직 안 온 장은 투명해서 보이지 않는다. */
  frameTable(frames: number[][], layers: number) {
    const gl = this.gl;
    this.atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, page.width, page.height, layers);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.frames = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.frames);
    const n = frames.length, data = new Float32Array(n * 8);
    frames.forEach(([x, y, w, h, layer = 0], i) => {
      data.set([x / page.width, y / page.height, (x + w) / page.width, (y + h) / page.height], i * 4);
      data[(n + i) * 4] = layer;
    });
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 2, 0, gl.RGBA, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  sheet(layer: number, image: TexImageSource, height: number) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, page.width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, image);

  }
  /** 철길과 땅의 세모들. 꼭짓점마다 위치 3, 빛깔(또는 무늬 자리와 밝기) 4, 흩어짐, 종류. */
  lay(data?: Float32Array) {
    const gl = this.gl;
    this.meshCount = data ? data.length / 9 : 0;
    if (!data) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.meshBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  }
  /** 별마다 한 줄, 뜻마다 한 칸의 빛깔(0..1). */
  colors(rows: number[][][]) {
    const gl = this.gl, width = Math.max(8, ...rows.map((r) => r.length)), data = new Uint8Array(Math.max(1, rows.length) * width * 4);
    rows.forEach((row, y) => row.slice(0, width).forEach((c, x) =>
      data.set([...c.map((v) => Math.round(v * 255)), 255], (y * width + x) * 4)));
    this.meanings ??= gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.meanings);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, Math.max(1, rows.length), 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  private scale = 1;
  resize(w: number, h: number, scale = this.scale) {
    if (this.dots[0] === w && this.dots[1] === h && this.scale === scale) return false;
    this.dots = [w, h];
    this.scale = scale;
    const [width, height] = rasterSize(w, h, scale);
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
    return true;
  }
  matrix = new Float32Array(16);
  render(eye: Eye, time: number, scene: Scene, flow: Vec) {
    const gl = this.gl, w = this.canvas.width, h = this.canvas.height;
    const { right: r, up: u, forward: f, pos: e } = eye;
    const top = Math.tan(eye.fov / 2), side = (top * this.dots[0]) / this.dots[1];
    const near = 0.4, far = 1200;
    const a = 1 / side, b = 1 / top, c = -(far + near) / (far - near), d = (-2 * far * near) / (far - near);
    const dot = (m: Vec) => -(m[0] * e[0] + m[1] * e[1] + m[2] * e[2]);
    const tr = dot(r), tu = dot(u), tf = -dot(f);
    const m = this.matrix;
    for (let i = 0; i < 3; i++) {
      m[i * 4] = r[i] * a;
      m[i * 4 + 1] = u[i] * b;
      m[i * 4 + 2] = -f[i] * c;
      m[i * 4 + 3] = f[i];
    }
    m[12] = tr * a;
    m[13] = tu * b;
    m[14] = tf * c + d;
    m[15] = -tf;
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.sky.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, this.cube);
    gl.uniform1i(this.sky.u('uSky'), 0);
    const turn = [...r, ...u, -f[0], -f[1], -f[2]];
    gl.uniformMatrix3fv(this.sky.u('uCam'), false, turn);
    gl.uniform2f(this.sky.u('uHalf'), side, top);
    gl.uniform2f(this.sky.u('uRes'), w, h);
    gl.uniform1f(this.sky.u('uGlow'), scene.glow);
    gl.uniform1f(this.sky.u('uTime'), time);
    gl.uniform1f(this.sky.u('uLush'), scene.lush);
    gl.uniform1f(this.sky.u('uRays'), scene.rays);
    gl.uniform1f(this.sky.u('uDance'), scene.dance);
    gl.uniform3fv(this.sky.u('uWarm'), scene.warm);
    gl.uniform3fv(this.sky.u('uCool'), scene.cool);
    gl.bindVertexArray(this.starArray);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(this.star.p);
    gl.uniformMatrix4fv(this.star.u('uVP'), false, m);
    gl.uniform3fv(this.star.u('uEye'), e);
    gl.uniform1f(this.star.u('uTime'), time);
    gl.uniform1f(this.star.u('uPixel'), Math.max(.6, this.scale));
    gl.uniform1f(this.star.u('uDim'), 1 - scene.lush * 0.45);
    gl.drawArrays(gl.POINTS, 0, this.starCount);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    const wide = scene.wide;
    if (wide.some((v) => v.show > 0.02)) {
      const l = this.land;
      gl.useProgram(l.p);
      gl.uniform1i(l.u('uArt'), 1);
      gl.uniformMatrix3fv(l.u('uCam'), false, turn);
      gl.uniform2f(l.u('uHalf'), side, top);
      gl.uniform2f(l.u('uRes'), w, h);
      gl.uniform4fv(l.u('uWide'), wide.flatMap(({ box: [x, y, bw, bh] }) => [x / page.width, y / page.height, (x + bw) / page.width, (y + bh) / page.height]));
      gl.uniform3fv(l.u('uSpot'), wide.flatMap((v) => [v.layer, v.show, v.top]));
      gl.uniform1fv(l.u('uSpan'), wide.map((v) => v.span));
      gl.uniform3fv(l.u('uFloor'), wide.flatMap((v) => v.floor));
      gl.uniform3fv(l.u('uMist'), scene.mist);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(this.dust.p);
    gl.uniformMatrix4fv(this.dust.u('uVP'), false, m);
    gl.uniform3fv(this.dust.u('uEye'), e);
    gl.uniform3fv(this.dust.u('uFlow'), flow);
    gl.uniform1f(this.dust.u('uBox'), 90);
    gl.bindVertexArray(this.dustArray);
    gl.drawArrays(gl.LINES, 0, this.dustCount * 2);

    if (this.meshCount && scene.shown > 0.01) {
      const g = this.mesh, [x, y, bw, bh] = scene.tile?.box ?? [0, 0, 1, 1];
      gl.useProgram(g.p);
      gl.uniformMatrix4fv(g.u('uVP'), false, m);
      gl.uniform3fv(g.u('uEye'), e);
      gl.uniform1i(g.u('uArt'), 1);
      gl.uniform4f(g.u('uTile'), x / page.width, y / page.height, (x + bw) / page.width, (y + bh) / page.height);
      gl.uniform1f(g.u('uTileLayer'), scene.tile?.layer ?? 0);
      gl.uniform3fv(g.u('uGround'), scene.tile?.tone ?? [0.2, 0.2, 0.4]);
      gl.uniform3fv(g.u('uTint'), scene.tile?.tint ?? [1, 1, 1]);
      gl.uniform1f(g.u('uHaze'), scene.haze);
      gl.uniform1f(g.u('uShown'), scene.shown);
      gl.uniform3fv(g.u('uMist'), scene.mist);
      gl.bindVertexArray(this.meshArray);
      gl.drawArrays(gl.TRIANGLES, 0, this.meshCount);
    }
    const s = this.sprite;
    gl.useProgram(s.p);
    gl.uniformMatrix4fv(s.u('uVP'), false, m);
    gl.uniform3fv(s.u('uRight'), r);
    gl.uniform3fv(s.u('uUp'), u);
    gl.uniform3fv(s.u('uEye'), e);
    gl.uniform3fv(s.u('uMist'), scene.mist);
    gl.uniform1f(s.u('uHaze'), scene.haze);
    gl.uniform1i(s.u('uAtlas'), 1);
    gl.uniform1i(s.u('uFrames'), 2);
    gl.uniform1i(s.u('uMeanings'), 3);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.frames);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.meanings);
    gl.activeTexture(gl.TEXTURE0);
    // Do not upload the light sprites over vertices the GPU is still reading.
    const indexed = this.scale <= 0.375;
    if (indexed) this.drawPacked();
    else this.drawInstances(this.solid, this.solids);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    if (indexed) {
      if (this.glow.count) gl.drawElements(gl.TRIANGLES, 6 * this.glow.count, gl.UNSIGNED_SHORT,
        this.solid.count * 6 * Uint16Array.BYTES_PER_ELEMENT);
    } else this.drawInstances(this.glow, this.lights);
    // Depth is cleared on every pass. A mobile tile renderer can discard it
    // on chip instead of copying it back to device memory for presentation.
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
  private spriteBuffer(bytes: number, instanced: boolean): SpriteBuffer {
    const gl = this.gl, array = gl.createVertexArray()!, buffer = gl.createBuffer()!;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STREAM_DRAW);
    for (const [i, n, at] of [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 2, 12]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, FIELDS * 4, at * 4);
      if (instanced) gl.vertexAttribDivisor(i, 1);
    }
    return { array, buffer };
  }
  // Some low-power renderers execute each instance separately. Both passes
  // now share a single contiguous upload, preserving depth and blend order.
  private setupQuads() {
    const gl = this.gl;
    const floats = this.solid.data.length + this.glow.data.length;
    this.packed = new Float32Array(floats * 4);
    this.quads = this.spriteBuffer(this.packed.byteLength, false);
    const indices = new Uint16Array(floats / FIELDS * 6);
    for (let i = 0, j = 0; i < indices.length; i += 6, j += 4) {
      indices[i] = j;
      indices[i+1] = indices[i+3] = j+1;
      indices[i+2] = indices[i+4] = j+2;
      indices[i+5] = j+3;
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  }
  private drawPacked() {
    if (!this.quads) this.setupQuads();
    const gl = this.gl, { array, buffer } = this.quads!;
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const end = packSprites(this.packed!, this.solid, this.glow);
    if (end) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.packed!, 0, end);
    if (this.solid.count) gl.drawElements(gl.TRIANGLES, 6 * this.solid.count, gl.UNSIGNED_SHORT, 0);
  }
  private drawInstances(batch: Batch, stream: SpriteBuffer) {
    if (!batch.count) return;
    const gl = this.gl;
    gl.bindVertexArray(stream.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, stream.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.count * FIELDS);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, batch.count);
  }
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
