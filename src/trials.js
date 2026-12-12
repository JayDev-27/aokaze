// Each route starts and ends at its own ledger. Negative indices denote
// interactions without an outdoor prop.
export const trials = [
  {
    name: 'Hearthlight',
    house: 'Frost Lodge',
    route: [0, 1, 2],
    actions: ['Light beacon', 'Light beacon', 'Light beacon'],
    finish: 'Warm the hearth',
  },
  {
    name: 'Song of the Peaks',
    house: 'Star Observatory',
    route: [0, 2, 1, 2],
    actions: ['Ring low bell', 'Ring middle bell', 'Ring high bell'],
    finish: 'Record the song',
  },
  {
    name: 'A Forest Friend',
    house: 'Antler Shrine',
    route: [-1],
    actions: ['Pet a stag'],
    finish: 'Bless the herd',
  },
  {
    name: 'The Redcap Trail',
    house: 'Canopy Library',
    route: [2, 1, 0],
    actions: ['Pick redcap', 'Pick redcap', 'Pick redcap'],
    finish: 'Press the samples',
  },
  {
    name: 'Race the Wind',
    house: 'Amber Mill',
    route: [0, 1, 2],
    actions: ['Run through gate', 'Run through gate', 'Run through gate'],
    finish: 'Turn in the race',
  },
  {
    name: 'Tea at Dusk',
    house: 'Plum Teahouse',
    route: [2, 0, 1],
    actions: ['Draw spring water', 'Gather tea leaves', 'Pick plum blossom'],
    finish: 'Brew plum tea',
  },
  {
    name: 'A Sun Divided',
    house: 'Mirage Court',
    route: [1, 0, 2],
    actions: ['Turn sun mirror', 'Turn sun mirror', 'Turn sun mirror'],
    finish: 'Focus the sunlight',
  },
  {
    name: 'Ember and Steel',
    house: 'Cinder Forge',
    route: [0, 2, 1],
    actions: ['Collect ore', 'Quench the steel', 'Stoke the coals'],
    finish: 'Strike the anvil',
  },
]
const key = 'aokaze.seals'
export function journal(storage) {
  let saved
  try {
    saved = JSON.parse(storage.getItem(key))
  } catch {}
  const end = (i) => trials[i].route.length + 2
  const steps = trials.map((_, i) => {
    const k = saved?.[i]
    if (!Number.isInteger(k) || k < 0 || k > end(i)) return 0
    return i === 4 && k > 1 && k <= trials[i].route.length ? 1 : k
  })
  const save = () => {
    try {
      storage.setItem(key, JSON.stringify(steps))
    } catch {}
  }
  let deadline = 0
  function done(i) {
    return steps[i] === end(i)
  }
  function advance(i, t) {
    if (done(i)) return
    if (i === 4 && steps[i] === 1) deadline = t + 14
    steps[i]++
    if (i === 4 && steps[i] > trials[i].route.length) deadline = 0
    save()
  }
  return {
    steps,
    done,
    advance,
    get count() {
      return steps.filter((_, i) => done(i)).length
    },
    get deadline() {
      return deadline
    },
    expire(i, t) {
      if (!deadline || (i === 4 && t < deadline)) return false
      steps[4] = 1
      deadline = 0
      save()
      return true
    },
    reset() {
      steps.fill(0)
      deadline = 0
      save()
    },
  }
}
