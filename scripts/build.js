import { copyFile, mkdir, readFile } from 'node:fs/promises'
const files = [
  'index.html',
  'app.js',
  'sw.js',
  'rig.js',
  'diagram.js',
  'notes.js',
  'style.css',
  'mark.svg',
  'dit-lab.svg',
  'dit-chrome.css',
  'dit-theme.js',
  '.nojekyll',
]
await mkdir('dist', { recursive: true })
for (const file of files) {
  const src = await readFile(file, 'utf8')
  if (src.includes('/Users/') || src.includes('localhost')) throw Error(file)
  await copyFile(file, 'dist/' + file)
}
