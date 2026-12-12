import { DefaultLoadingManager as textures } from 'three'

const panel = document.querySelector('#loading')
const label = panel.querySelector('small')
const bar = panel.querySelector('progress')
const retry = panel.querySelector('button')
const started = performance.now()
let failed = false
export function failLoading(message) {
  failed = true
  label.textContent = message
  retry.hidden = false
  bar.hidden = true
}
retry.onclick = () => location.reload()

// Register before scene modules create their texture loaders.
const ready = new Promise((resolve) => {
  textures.onLoad = resolve
  textures.onProgress = (_, done, total) => {
    bar.value = Math.max(bar.value, 50 + (38 * done) / total)
  }
  textures.onError = () =>
    failLoading('A world texture could not load. Check your connection and try again.')
})
export async function stage(name, value) {
  if (failed) return
  label.textContent = name
  bar.value = Math.max(bar.value, value)
  // Let the browser paint the splash between CPU-heavy geometry batches.
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}
export async function prepareScene() {
  await stage('Painting the isles', 50)
  await ready
  textures.onProgress = textures.onLoad = textures.onError = undefined
  await stage('Lighting the lanterns', 92)
}
export async function reveal() {
  if (failed) return
  await stage('The wind paths are open', 100)
  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(320, 1800 - (performance.now() - started))),
  )
  panel.classList.add('depart')
  setTimeout(() => panel.remove(), 650)
}
