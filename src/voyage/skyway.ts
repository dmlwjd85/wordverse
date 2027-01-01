import { clamp, cross, damp, facing, plus, smooth, unit, type Vec } from './steer';
import { railAt, type Rail } from './rail';

// Ship contact and camera share a single rail sample. Looking to the side
// or easing the camera through a bend never changes the vehicle's path.
export function chase(rail: Rail, s: number, ahead: number, yaw: number, pitch: number, height: number) {
  const contact = railAt(rail, Math.min(rail.len, s + ahead));
  const forward = facing(yaw, pitch);
  const up = cross(unit(cross(forward, [0, 1, 0])), forward);
  const camera = plus(plus(contact, forward, -ahead), up, height);
  return { contact, camera };
}

type Ribbon = {points: Float32Array; sweet:boolean};
const cell = 16;
const key = (x:number,y:number,z:number) => (x * 4096 + y) * 4096 + z;
type Segment = {lane:number;start:number;span:number;x:number;y:number;z:number;dx:number;dy:number;dz:number;inv:number;gain:number};

// The flight corridors use the very same curved segments as the visible candy trails.
// Index each little segment once per chart, never scan the full star map on a frame.
export class Skyways {
  private cells = new Map<number,Segment[]>();
  near = -1;
  progress = 0;
  private multiplier = 1;
  constructor(lanes: Ribbon[]) {
    for (const [lane, { points: p, sweet }] of lanes.entries()) {
      const span=1/Math.max(1,p.length/3-1);
      for(let i=0; i<p.length; i+=3) {
        if(i===0 && p.length>3) continue;
        const a=Math.max(0,i-3), x=p[a], y=p[a+1], z=p[a+2];
        const dx=p[i]-x, dy=p[i+1]-y, dz=p[i+2]-z;
        const segment={lane,start:a/3*span,span,x,y,z,dx,dy,dz,inv:1/Math.max(.001,dx*dx+dy*dy+dz*dz),gain:sweet?1:.84};
        const k=key(Math.floor((x+dx*.5)/cell),Math.floor((y+dy*.5)/cell),Math.floor((z+dz*.5)/cell));
        const bucket=this.cells.get(k);
        if(bucket)bucket.push(segment);
        else this.cells.set(k,[segment]);
      }
    }
  }
  strength(pos:Vec, dir:Vec) {
    const x=Math.floor(pos[0]/cell), y=Math.floor(pos[1]/cell), z=Math.floor(pos[2]/cell);
    this.near=-1;
    let best=0, lock=0;
    for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(let k=z-1;k<=z+1;k++){
      const nearby=this.cells.get(key(i,j,k));
      if(!nearby)continue;
      for(const s of nearby){
        const ax=pos[0]-s.x,ay=pos[1]-s.y,az=pos[2]-s.z;
        const t=clamp((ax*s.dx+ay*s.dy+az*s.dz)*s.inv,0,1);
        const d2=(ax-t*s.dx)**2+(ay-t*s.dy)**2+(az-t*s.dz)**2;
        if(d2>=81)continue;
        // A crossing gives a small lift. Following the lane either way gives full speed.
        const alignment=(dir[0]*s.dx+dir[1]*s.dy+dir[2]*s.dz)**2*s.inv;
        const amount=(1-smooth((Math.sqrt(d2)-2)/7))*(.32+.68*alignment)*s.gain;
        if(amount>best)best=amount;
        if(s.gain===1 && alignment>.42 && d2<36 && amount>lock){
          lock=amount;
          this.near=s.lane;
          this.progress=s.start+t*s.span;
        }
      }
    }
    return best;
  }
  speed(pos:Vec, dir:Vec, dt:number, moving:boolean) {
    this.near=-1;
    const target=!moving||!this.cells.size ? 1 : .78 + .69*this.strength(pos,dir);
    this.multiplier=damp(this.multiplier,target,target>this.multiplier?5:3.6,dt);
    return this.multiplier;
  }
  reset(){this.multiplier=1;this.near=-1}
}
