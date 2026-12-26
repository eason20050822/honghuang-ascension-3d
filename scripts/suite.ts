import './validate'
import { readdirSync } from 'node:fs'
for (const path of readdirSync(new URL('./qa/', import.meta.url))
  .filter((x) => x.endsWith('.ts'))
  .sort()) {
  await import('./qa/' + path)
  console.log('PASS', path)
}
