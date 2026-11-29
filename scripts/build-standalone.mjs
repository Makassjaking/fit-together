import { readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDirectory = path.join(projectRoot, 'dist')
const assetsDirectory = path.join(distDirectory, 'assets')
const assets = await readdir(assetsDirectory)
const scriptFile = assets.find((file) => file.endsWith('.js'))
const styleFile = assets.find((file) => file.endsWith('.css'))

if (!scriptFile || !styleFile) throw new Error('Спершу створіть production-збірку Vite.')

let html = await readFile(path.join(distDirectory, 'index.html'), 'utf8')
const script = await readFile(path.join(assetsDirectory, scriptFile), 'utf8')
const style = await readFile(path.join(assetsDirectory, styleFile), 'utf8')
const illustrationsDirectory = path.join(projectRoot, 'public/images/exercises')
const illustrationFiles = await readdir(illustrationsDirectory)
let standaloneScript = script
for (const file of illustrationFiles.filter((name) => name.endsWith('.svg'))) {
  const svg = await readFile(path.join(illustrationsDirectory, file), 'utf8')
  const dataUri = `data:image/svg+xml,${encodeURIComponent(svg)}`
  standaloneScript = standaloneScript.split(`images/exercises/${file}`).join(dataUri)
}

const scriptStart = html.indexOf('<script type="module"')
const scriptEnd = html.indexOf('</script>', scriptStart) + '</script>'.length
if (scriptStart < 0 || scriptEnd < 9) throw new Error('Не вдалося знайти JS-збірку в HTML.')
html = `${html.slice(0, scriptStart)}<script type="module">${standaloneScript}</script>${html.slice(scriptEnd)}`

const styleStart = html.indexOf('<link rel="stylesheet"')
const styleEnd = html.indexOf('>', styleStart) + 1
if (styleStart < 0 || styleEnd < 1) throw new Error('Не вдалося знайти CSS-збірку в HTML.')
html = `${html.slice(0, styleStart)}<style>${style}</style>${html.slice(styleEnd)}`

await writeFile(path.join(projectRoot, 'outputs', 'FIT-TOGETHER.html'), html)
