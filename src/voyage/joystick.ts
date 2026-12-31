// Both surfaces are painted in the same 41-cell coordinate system. The
// cap stays exactly centred, including at the smaller control size.
export function joystickArt(stick: HTMLElement, knob: HTMLElement) {
  const layer = (n: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    return canvas;
  };
  const plate = layer(41), cap = layer(19);
  const circle = (canvas: HTMLCanvasElement, x: number, y: number, r: number, fill: string) => {
    const c = canvas.getContext('2d')!;
    c.fillStyle = fill;
    for (let i=-r; i<=r; i++) {
      const d = Math.floor(Math.sqrt((r+.35)**2 - i*i));
      c.fillRect(x-d,y+i,d*2+1,1);
    }
  };
  circle(plate,20,21,19,'#080b30');
  circle(plate,20,21,18,'#373477');
  circle(plate,20,19,19,'#131342');
  circle(plate,20,19,18,'#9dbaff');
  circle(plate,20,20,18,'#535aa8');
  circle(plate,20,19,17,'#30356e');
  circle(plate,20,19,13,'#161c4b');
  circle(plate,20,20,12,'#6578bc');
  circle(plate,20,19,12,'#080f33');
  circle(plate,20,20,10,'#141b49');
  const c = plate.getContext('2d')!;
  c.translate(20.5,19.5);
  for (let i=0;i<4;i++) {
    c.fillStyle='#111640'; c.fillRect(-2.5,-13.5,5,1);
    c.fillStyle='#c1e9ff';
    for(let j=0;j<3;j++) c.fillRect(-j-.5,j-16.5,1+j*2,1);
    c.fillStyle='#7989d4';c.fillRect(10.5,-11.5,2,2);
    c.rotate(Math.PI/2);
  }
  circle(cap,9,10,8,'#100d35');
  circle(cap,9,10,7,'#ac5134');
  circle(cap,9,8,8,'#331932');
  circle(cap,9,8,7,'#ed8836');
  circle(cap,9,7,6,'#ffe485');
  circle(cap,9,8,5,'#ffbd44');
  circle(cap,7,6,2,'#ffed96');
  circle(cap,7,5,1,'#fffce2');
  circle(cap,11,10,1,'#ed9630');
  stick.style.backgroundImage = 'url(' + plate.toDataURL() + ')';
  knob.style.backgroundImage = 'url(' + cap.toDataURL() + ')';
}
