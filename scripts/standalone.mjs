// Package Vite's single entry point for demos without a web server.
import { readFile, writeFile } from 'node:fs/promises'
const read = (file) => readFile(file, 'utf8')
const index = await read('dist/index.html')
const js = index.match(/<script[^>]+src="\.\/([^"]+)"[^>]*><\/script>/)
const css = index.match(/<link rel="stylesheet"[^>]+href="\.\/([^"]+)"[^>]*>/)
if (!js || !css) throw new Error('Expected one Vite JS and CSS bundle')
const script = await read('dist/' + js[1])
const style = await read('dist/' + css[1])
const icon = 'data:image/svg+xml;base64,' + (await readFile('public/icon.svg')).toString('base64')
const licenses = await Promise.all(
  [
    'react',
    'react-dom',
    'lucide-react',
    'scheduler',
    '@fontsource/jersey-10',
    '@fontsource-variable/space-grotesk',
  ].map(async (pkg) => pkg + '\n' + (await read('node_modules/' + pkg + '/LICENSE'))),
)
const notices = licenses.join('\n\n')
await writeFile('dist/THIRD_PARTY.txt', notices)
const html = index
  .replace(js[0], '')
  .replace(css[0], () => '<style>' + style + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script>\n</body>',
  )
  .replaceAll('./icon.svg', icon)
  .replace('</html>', () => '<!--\n' + notices.replaceAll('--', '—') + '\n-->\n</html>')
if (html.includes('./assets/') || html.includes('url(./')) throw new Error('Unexpected external asset')
await writeFile('Subnet-Arena.html', html)
console.log('Wrote self-contained Subnet-Arena.html')
