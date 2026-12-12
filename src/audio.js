let ac,
  out,
  next = 0,
  index = 0
const notes = [
  0, 7, 12, 16, 14, 12, 7, 4, -3, 4, 9, 12, 16, 19, 16, 12, -5, 2, 7, 11, 14, 16, 14, 7, -7, 0, 5, 9,
  12, 9, 7, 5,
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
    noiseBed = b
    rainLevel = ac.createGain()
    rainLevel.gain.value = 0
    const rainFilter = ac.createBiquadFilter()
    rainFilter.type = 'bandpass'
    rainFilter.frequency.value = 3200
    rainFilter.Q.value = 0.55
    src.connect(rainFilter).connect(rainLevel).connect(out)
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

// Share the noise bed with the rain loop. Offset each heel and toe burst
// independently, so consecutive footsteps don't replay a single sample.
let noiseBed,
  rainLevel,
  lastRain = 0
export function rainAudio(amount) {
  if (!rainLevel || Math.abs(lastRain - amount) < 0.005) return
  lastRain = amount
  rainLevel.gain.setTargetAtTime(amount * 0.97, ac.currentTime, 0.24)
}
const surfaces = {
  snow: [790, 3400, 0.18, 0.68],
  puddle: [520, 2350, 0.21, 0.89],
  grass: [360, 2580, 0.13, 0.42],
  dirt: [280, 1410, 0.105, 0.55],
  wood: [195, 825, 0.088, 0.41],
}
export function footstep(surface, strength) {
  if (!onAir || immersed || document.hidden) return
  const [heel, treble, duration, volume] = surfaces[surface]
  const start = ac.currentTime,
    pitch = 0.91 + Math.random() * 0.18
  function burst(delay, hz, life, gain) {
    const src = ac.createBufferSource(),
      filter = ac.createBiquadFilter(),
      env = ac.createGain()
    src.buffer = noiseBed
    filter.type = 'bandpass'
    filter.frequency.value = hz * pitch
    filter.Q.value = 0.74
    const t = start + delay
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(strength * gain, t + 0.007)
    env.gain.exponentialRampToValueAtTime(0.001, t + life)
    src.connect(filter).connect(env).connect(out)
    src.start(t, Math.random() * 3, life)
  }
  burst(0, heel, duration, 6.6)
  burst(0.032, treble, duration * 1.22, volume * 4)
  if (surface === 'snow' || surface === 'puddle') burst(0.075, treble * 0.62, duration * 0.87, 1.64)
  if (surface === 'wood' || surface === 'puddle') {
    const body = ac.createOscillator(),
      env = ac.createGain()
    body.frequency.setValueAtTime((surface === 'wood' ? 164 : 335) * pitch, start)
    body.frequency.exponentialRampToValueAtTime(surface === 'wood' ? 85 : 615, start + 0.075)
    env.gain.setValueAtTime(0.042 * strength, start)
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.086)
    body.connect(env).connect(out)
    body.start(start)
    body.stop(start + 0.09)
  }
}
