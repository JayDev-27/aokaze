import { DefaultLoadingManager as textures } from 'three'

const panel = document.querySelector('#loading')
const label = panel.querySelector('small')
const bar = panel.querySelector('[role=progressbar]')
const video = panel.querySelector('video')
const retry = panel.querySelector('button')
const started = performance.now()
let failed = false
function progress(value) {
  bar.setAttribute('aria-valuenow', value)
  bar.style.setProperty('--fraction', value / 100)
}
export function failLoading(message) {
  failed = true
  video.pause()
  label.textContent = message
  retry.hidden = false
  bar.hidden = true
}
retry.onclick = () => location.reload()

// Register before scene modules create their texture loaders.
const ready = new Promise((resolve) => {
  textures.onLoad = resolve
  textures.onError = () =>
    failLoading('A world texture could not load. Check your connection and try again.')
})
export function paintFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
}
export async function stage(name, value) {
  if (failed) return
  label.textContent = name
  progress(value)
  // Let the browser paint the splash between CPU-heavy geometry batches.
  await paintFrame()
}
export async function prepareScene() {
  await stage('Painting the isles', 82)
  await ready
  textures.onLoad = textures.onError = undefined
  await stage('Lighting the lanterns', 92)
}
export async function reveal() {
  if (failed) return
  await stage('The wind paths are open', 100)
  await new Promise((resolve) =>
    setTimeout(resolve, Math.max(320, 1800 - (performance.now() - started))),
  )
  panel.classList.add('depart')
  setTimeout(() => {
    video.pause()
    video.querySelector('source').remove()
    video.load()
    panel.remove()
  }, 650)
}
