// Mini-me leaves the last chapter at `leave` and is home by `end`.
export const leave=1
export const end=leave+.46
// What scrolling adds to the lab bench, and where in the bench stop (0 to 1) each step begins.
export const build=[
  {at:.15,text:'An ESP32 runs the lock.'},
  {at:.27,text:'A sensor reads the finger.'},
  {at:.38,text:'Red means locked.'},
  {at:.48,text:'Two switches guard the battery.'},
  {at:.58,text:'The battery drives the motor.'},
  {at:.7,text:'Now unlock it.'},
  {at:.92,text:'Then it goes in the bike.'}
]
// Fade in, hold and fade out in scroll units. Each stop is inside the fully visible interval.
export const chapters=[
  {
    id:'bengaluru', stop:.282, until:.377, fade:[.218,.248,.321,.358],
    company:'Delta X Automotive', place:'2022–23 · Bengaluru, India', title:'A fingerprint for a key',
    text:'I built a fingerprint lock for an electric scooter. It only started with the side stand up.',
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
    text:'I cut the search for similar radio failures from over ten minutes to under one.',
    proof:'RF measurements intern · Used by the team in Malaysia'
  },
  {
    id:'thesis', stop:.974, until:1.09, fade:[.886,.92,1,1.042],
    company:'FAU Erlangen-Nürnberg', place:'2026 · Erlangen, Germany', title:'Tracking on less power',
    text:'Four radios follow a car while they carry data to two phones. I trained an agent to decide who sends, where and how loudly.',
    proof:'Project thesis · Integrated sensing and communication'
  }
] as const
