// Keep a normal Vite distribution, plus a self-contained, file:// friendly build.
import fs from 'node:fs'
import path from 'node:path'
const read = (f) => fs.readFileSync(f, 'utf8')
const url = (file) =>
  'data:image/' +
  (file.endsWith('.svg') ? 'svg+xml' : 'png') +
  ';base64,' +
  fs.readFileSync(file).toString('base64')
const files = {}
for (const f of fs.readdirSync('public/assets', { recursive: true })) {
  if (f.endsWith('.png')) files[f.split(path.sep).join('/')] = url(path.join('public/assets', f))
}
let html = read('dist/index.html')
const script = html.match(/<script [^>]*src="(.+?\.js)"[^>]*><\/script>/)[1]
const style = html.match(/<link [^>]*href="(.+?\.css)"[^>]*>/)[1]
html = html
  .replace(/<script [^>]*><\/script>/, '')
  .replace(/<link [^>]*href=".+?\.css"[^>]*>/, () => '<style>' + read('dist/' + style) + '</style>')
  .replace('./logo.svg', url('public/logo.svg'))
  .replace(
    '</body>',
    () =>
      '<script>window.embedded=' +
      JSON.stringify(files) +
      '</script><script type="module">' +
      read('dist/' + script).replace(/<\/script/gi, '<\\/script') +
      '</script></body>',
  )
const notices = [read('LICENSE'), read('THIRD_PARTY_NOTICES.md')].join('\n')
html = html.replace('</head>', () => '<!--\n' + notices.replaceAll('--', '—') + '\n-->\n</head>')
fs.writeFileSync('合奏107.html', html.replace(/^ +$/gm, ''))
