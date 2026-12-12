let ac,
  out,
  next = 0,
  index = 0
const notes = [
  0, 7, 12, 16, 14, 12, 7, 4, -3, 4, 9, 12, 16, 19, 16, 12, -5, 2, 7, 11, 14, 16, 14, 7, -7, 0, 5, 9, 12,
  9, 7, 5,
]
function tone(n, start, vol, duration) {
  if (!ac) return
  const o = ac.createOscillator(),
    env = ac.createGain()
  o.frequency.value = 220 * 2 ** (n / 12)
  env.gain.setValueAtTime(0.00001, start)
  env.gain.exponentialRampToValueAtTime(vol, start + 0.04)
  env.gain.exponentialRampToValueAtTime(0.00001, start + duration)
  o.connect(env)
  env.connect(out)
  o.start(start)
  o.stop(start + duration)
}
export function sound(on) {
  if (!ac) {
    ac = new AudioContext()
    out = ac.createGain()
    out.gain.value = 0
    lowPass = ac.createBiquadFilter()
    lowPass.type = 'lowpass'
    lowPass.frequency.value = immersed ? 520 : 20000
    out.connect(lowPass).connect(ac.destination)
    let len = ac.sampleRate * 4,
      b = ac.createBuffer(1, len, ac.sampleRate),
      a = b.getChannelData(0)
    for (let i = 0; i < len; i++) a[i] = (Math.random() - 0.5) * 0.09
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter()
    filter.frequency.value = 650
    src.buffer = b
    src.loop = true
    src.connect(filter)
    filter.connect(out)
    src.start()
    setInterval(() => {
      if (!onAir || document.hidden) return
      let t = ac.currentTime
      if (next < t + 0.1) {
        next = Math.max(t, next)
        if (index % 8 === 0) tone(notes[index] - 12, next, 0.082, 5)
        tone(notes[index] + 12, next, index % 2 ? 0.032 : 0.057, 2.45)
        next += index % 8 === 7 ? 1.28 : 0.48
        index = (index + 1) % notes.length
      }
    }, 90)
  }
  ac.resume()
  onAir = on
  out.gain.setTargetAtTime(on ? 0.77 : 0, ac.currentTime, 0.07)
}
let onAir = false
export function chime(n = 0) {
  if (!onAir) return
  ;[12, 19, 24, 28, 31]
    .slice(0, n === 5 ? 5 : 3)
    .forEach((k, j) => tone(k + n, ac.currentTime + 0.083 * j, 0.115, 1.5))
}

let lowPass,
  immersed = false
export function waterAudio(below) {
  if (immersed === below) return
  immersed = below
  if (lowPass) lowPass.frequency.setTargetAtTime(below ? 520 : 20000, ac.currentTime, 0.115)
}
