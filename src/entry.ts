import { startPagesCutover } from './lib/cutover'

async function launch() {
  // Resolve old links before routing, account restoration, or any lesson writes.
  if (location.hostname.endsWith('.github.io') && await startPagesCutover()) return
  await import('./main')
}
void launch()
