import { readFileSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const picture = (p) => 'data:image/jpeg;base64,' + readFileSync('public/' + p).toString('base64')
const license =
  read('LICENSE') +
  '\nThree.js\n' +
  read('node_modules/three/LICENSE') + '\nAbyssal Garden\n' + read('public/abyssal-garden-LICENSE.txt')
writeFileSync('dist/LICENSE.txt', read('LICENSE'))
let html = read('dist/index.html')
  .replace(/(poster|src)="(\/assets\/[^"]+\.(jpg|mp4))"/g, (_, attr, path, ext) => {
    const type = ext === 'mp4' ? 'video/mp4' : 'image/jpeg'
    return attr + '="data:' + type + ';base64,' + readFileSync('dist' + path).toString('base64') + '"'
  })
  .replace(
    /href="(\/assets\/logo-[^"]+\.svg)"/,
    (_, path) =>
      'href="data:image/svg+xml;base64,' + readFileSync('dist' + path).toString('base64') + '"',
  )
  .replace(/<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/, (_, p) => {
    const js = read('dist' + p)
      .replace('./clouds.jpg', picture('clouds.jpg'))
      .replace('./ren-silk.jpg', picture('ren-silk.jpg'))
      .replace('./silk.jpg', picture('silk.jpg'))
      .replace('./atlas.jpg', picture('atlas.jpg'))
      .replaceAll('</script', '<\\/script')
    return '<!-- ' + license + ' -->\n<script type="module">' + js + '</script>'
  })
  .replace(/<link[^>]*href="([^"]+\.css)"[^>]*>/, (_, p) => {
    return (
      '<style>' +
      read('dist' + p)
        .replace('/yuna.jpg', picture('yuna.jpg'))
        .replace('/ren.jpg', picture('ren.jpg')) +
      '</style>'
    )
  })
if (
  html.match(/data:image\/jpeg;base64/g)?.length !== 7 ||
  !html.includes('data:video/mp4;base64,') ||
  html.includes('src="/assets/')
)
  throw Error('Failed to inline game resources')
writeFileSync('Aokaze.html', html)
console.log('Offline game built in Aokaze.html (' + (Buffer.byteLength(html) / 1e6).toFixed(2) + ' MB)')
