import { frame } from './atlas';
import { clamp, cross, dot, minus, plus, unit, type Vec } from './steer';
import type { Batch, Eye } from './screen';

const trim = frame('way_rail');
const islands = ['way_bloom','way_beacon','way_palace','way_peaks'].map(frame);
const lamp = frame('way_lamp'), wings = frame('way_wings');
type Prop = { p: Vec; w: number; art: number };
type Edge = { a: Vec; b: Vec };

// Geometry is built once for the active path. The seed follows the word
// rather than the camera, so each stretch has its own recognisable skyline.
export class WayArt {
  private edges: Edge[] = [];
  private props: Prop[] = [];
  readonly word: string;
  readonly level: number;
  constructor(points: Float32Array, word: string, level: number, drop: number, rail = false) {
    this.word = word;
    this.level = level;
    const seed = word.charCodeAt(0) + 3 * word.charCodeAt(1);
    const n = points.length / 3, gold = level >= 5;
    const last: Vec[] = [];
    for (let i = 0; i < n; i++) {
      const k = i * 3, a = Math.max(0,k-3), b = Math.min(points.length-3,k+3);
      const p: Vec = [points[k],points[k+1]-drop,points[k+2]];
      const right = unit(cross([points[b]-points[a],points[b+1]-points[a+1],points[b+2]-points[a+2]],[0,1,0]));
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1;
        const q = plus(p, right, side * (rail ? 3.8 : 2.3));
        if (gold && !rail && i) this.edges.push({ a: last[j], b: q });
        last[j] = q;
        if (i % (level === 1 ? 6 : 4) === 1 && (level >= 2 || j === (i % 12 === 1 ? 0 : 1)))
          this.props.push({ p: plus(q,[0,1,0],1), w: gold ? 2.7 : 2.2, art: gold ? wings : lamp });
      }
      if (level < 3 || i % (level >= 4 ? 3 : 5) !== 2) continue;
      const side = (Math.floor(i / (level >= 4 ? 3 : 5)) + seed) % 2 ? 1 : -1;
      const pick = /[수해강하호어]/.test(word) ? 1 : /[설빙산동]/.test(word) ? 3 : seed % 4;
      const art = i === 2 ? pick : gold && i % 4 === 0 ? 2 : (seed+i) % 4;
      const island = plus(p,right,side * (gold ? 9 : 7));
      island[1] += rail ? 3 : .4 + (i % 4) * .7;
      this.props.push({p: island, w: gold ? 7.5 : 5.4, art: islands[art]});
    }
  }

  paint(e: Eye, solid: Batch, glow: Batch, t: number, fade = 1) {
    // Join each pair at its projected endpoints, even head-on on a bend.
    for (const edge of this.edges) {
      const a = minus(edge.a,e.pos), za = dot(a,e.forward);
      if (za < 1.5 || za > 90) continue;
      const b = minus(edge.b,e.pos), zb = dot(b,e.forward);
      if (zb < 1.5) continue;
      const f = za / (za+zb), z = 2 * zb * f;
      const x = z * (dot(b,e.right)/zb - dot(a,e.right)/za);
      const y = z * (dot(b,e.up)/zb - dot(a,e.up)/za);
      const mid = plus(edge.a,minus(edge.b,edge.a),f);
      const alpha = clamp(Math.min((z-2)/4,(88-z)/22),0,1);
      if (alpha > 0) solid.add(...mid,Math.atan2(y,x),Math.sqrt(x*x+y*y)+.09,.33,trim,0,1,1,1,alpha*fade);
    }
    for (const { p,w,art } of this.props) {
      const d = minus(p,e.pos), z = dot(d,e.forward);
      if (z < 3 || z > 92 || Math.abs(dot(d,e.right)) > 2*z+w || Math.abs(dot(d,e.up)) > z+w) continue;
      const a = clamp(Math.min((z-3)/6,(92-z)/25),0,1)*fade;
      solid.add(...p,0,w,w*11/12,art,0,1,1,1,a);
      if (w < 3 && z < 48) glow.add(p[0],p[1]+.25,p[2],0,2.5,2.5,0,1,1,.67,.15,(.54+.16*Math.sin(t*3+z*.3))*a);
    }
  }
}

// The guided camera turns independently of the route, sometimes through
// almost 180 degrees on a short hop. Carry the foreground with the ship
// so even the shortest link passes a pair of lights and a little island.
export function paintFlyby(e: Eye, solid: Batch, glow: Batch, word: string, level: number, u: number, span: number) {
  const fade = clamp(Math.min(u,1-u)*7,0,1);
  if (!fade) return;
  const distance = u * clamp(span,32,92);
  const gold = level === 5;
  const seat = 3.6;
  const point = (x: number,y: number,z: number) => plus(plus(plus(e.pos,e.forward,z),e.right,x),e.up,y);
  const place = (x: number,y: number,z: number,w: number,art: number) => {
    const alpha = fade*clamp(Math.min((z-6)/5,(54-z)/15),0,1);
    if (!alpha) return;
    solid.add(...point(x,y,z),0,w,w*11/12,art,0,1,1,1,alpha);
    if (w < 3) glow.add(...point(x,y+.35,z),0,3.2,3.2,0,1,1,.65,.18,.65*alpha);
  };
  for (const side of [-1,1]) {
    if (gold) {
      const x = side * 1.85;
      const slope = Math.sqrt(x*x+seat*seat);
      for (let z=4; z<48; z+=5) {
        const depth = 2*z*(z+5)/(2*z+5);
        const length = slope*10/(2*z+5);
        solid.add(...point(x,-seat,depth),Math.atan2(-seat,x),length+.06,.27,trim,0,1,1,1,fade*clamp((48-z)/15,0,1));
      }
    }
    const offset = level === 1 ? 16 : 10;
    for (let z=5+offset-(distance%offset); z<50; z+=offset)
      place(side*2.35,-2.54,z, gold ? 2.65 : 2.05,gold ? wings : lamp);
    if (level >= 3) {
      const art = side < 0 ? 0 : /[수해강하호어]/.test(word) ? 1 : word.charCodeAt(1)%4;
      const first = 8+((side < 0 ? 22 : 36)+32-distance%32)%32;
      place(side*4.5,-.9,first,5.3,islands[art]);
      if (level >= 4) place(side*6.7,1.2,first < 24 ? first+16 : first-16,6.4,islands[gold ? 2 : 3]);
    }
  }
}
