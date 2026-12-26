export const end=1.22
// Fade in, hold and fade out in scroll units. Each stop is inside the fully visible interval.
export const chapters=[
  {
    id:'bengaluru', stop:.282, until:.377, fade:[.218,.248,.321,.358],
    company:'Delta X Automotive', place:'2022–23 · Bengaluru, India', title:'A fingerprint for a key',
    text:'I built the lock for an electric scooter. A fingerprint could unlock the motor, but only after the rider lifted the side stand.',
    proof:'Embedded systems intern · Two prototypes'
  },
  {
    id:'erlangen', stop:.454, until:.522, fade:[.37,.407,.5,.531],
    company:'FAU Erlangen-Nürnberg', place:'2024 · Erlangen, Germany', title:'From circuits to cars',
    text:'I moved to Germany to study electromobility. At FAU, I started exploring how vehicles communicate and how AI can help them drive.',
    proof:'M.Sc. · Autonomous driving and connectivity'
  },
  {
    id:'dresden', stop:.632, until:.79, fade:[.548,.58,.668,.702],
    company:'National Instruments', place:'2025–26 · Dresden, Germany', title:'Finding the fault',
    text:'I cut the time it took to find similar radio test failures from over ten minutes to under one. Engineers could also see five fixes that had worked before.',
    proof:'RF measurements intern · Used by the team in Malaysia'
  },
  {
    id:'thesis', stop:.974, until:1.09, fade:[.886,.92,1,1.042],
    company:'FAU Erlangen-Nürnberg', place:'2026 · Erlangen, Germany', title:'Which radios should listen?',
    text:'I’m studying how to track a moving target with less power. As it moves, my model decides which radios send signals and which listen for echoes.',
    proof:'Project thesis · Integrated sensing and communication'
  }
] as const
