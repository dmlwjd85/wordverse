import { Screen, FIELDS } from './screen';
import type { WorldJob, WorldReply } from './worldSurface';

const port = self as unknown as {
  postMessage(message: WorldReply, transfer?: Transferable[]): void;
  onmessage: (event: MessageEvent<WorldJob>) => void;
};
let screen: Screen;
const failed = () => port.postMessage({ type: 'error' });
port.onmessage = ({ data: job }) => {
  try {
    switch (job.type) {
      case 'init': {
        const { canvas, atlas } = job;
        canvas.addEventListener('webglcontextlost', failed);
        screen = new Screen(canvas, job.touch);
        screen.frameTable(atlas.frames, atlas.layers);
        port.postMessage({ type: 'ready' });
        break;
      }
      case 'sheet':
        try {
          screen.sheet(job.index, job.bitmap, job.height);
        } finally {
          job.bitmap.close();
        }
        break;
      case 'colors':
        screen.colors(job.rows);
        break;
      case 'track':
        screen.lay(job.mesh);
        break;
      case 'frame': {
        const { sprites, solid, glow } = job;
        screen.solid.count = solid;
        screen.glow.count = glow;
        screen.solid.data.set(sprites.subarray(0, solid * FIELDS));
        screen.glow.data.set(sprites.subarray(solid * FIELDS, (solid + glow) * FIELDS));
        screen.resize(job.width, job.height, job.scale);
        screen.render(job.eye, job.time, job.scene, job.flow);
        // Wait for a presentation opportunity before accepting another camera pose.
        const done = () => port.postMessage({ type: 'painted', sprites }, [sprites.buffer]);
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(done);
        else setTimeout(done, 0);
        break;
      }
    }
  } catch {
    failed();
  }
};
