import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { batch } from './Streets'

/** Open-front rooftop studio. The monitor is drawn locally and needs no assets. */
export function makeLoft(scene: T.Scene): (time: number, project: number, value: number, word: string) => void {
  const studio = new T.Group()
  const walnut = new T.MeshStandardMaterial({ color: 0x4c3529, roughness: .55 })
  const dark = new T.MeshStandardMaterial({ color: 0x25272a, roughness: .65 })
  const wall = new T.MeshStandardMaterial({ color: 0x4a4a54, roughness: .9 })
  const brass = new T.MeshStandardMaterial({ color: 0xb59560, metalness: .65, roughness: .35 })
  const green = new T.MeshStandardMaterial({ color: 0x536c50, roughness: .9 })
  // The dictionaries on the shelf wear the German flag.
  const black = new T.MeshStandardMaterial({ color: 0x0c0c0e, roughness: .8 })
  const crimson = new T.MeshStandardMaterial({ color: 0xb3202a, roughness: .8 })
  const gold = new T.MeshStandardMaterial({ color: 0xe2a92f, roughness: .8 })
  const staticParts = new T.Group()
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: T.Material) {
    const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.018, w * .3, h * .3, d * .3)), material); o.position.set(x, y, z); staticParts.add(o); return o
  }
  box(0, .08, 0, 6.8, .16, 6.9, walnut)
  box(0, 1.85, -3.35, 6.8, 3.7, .16, wall)
  box(-3.32, 1.85, 0, .16, 3.7, 6.7, wall)
  box(3.32, 1.85, -1.85, .16, 3.7, 3, wall)
  box(0, 3.68, -2.9, 6.8, .14, 1, walnut)
  // Narrow side glazing and mullions frame the studio without obscuring the view.
  box(-3.22, 2.35, -.5, .05, 1.8, 3.5, dark)
  box(-3.17, 2.35, -.5, .04, 1.7, 3.35, new T.MeshStandardMaterial({ color: 0x8ba3aa, metalness: .2, roughness: .25 }))
  for (const z of [-1.7, -.5, .7]) box(-3.11, 2.35, z, .08, 1.8, .06, walnut)
  box(0, 1.03, -2.05, 5.8, .16, 1.3, walnut)
  for (const x of [-2.65, 2.65]) for (const z of [-2.45, -1.65]) box(x, .52, z, .12, 1, .12, dark)
  // Screen bezel, shelf, books and a warm desk lamp.
  box(0, 2.35, -3.17, 4.35, 2.45, .13, dark)
  box(-2.7, 2.35, -3.05, .65, .07, .45, walnut)
  for (let i = 0; i < 5; i++) box(-2.92 + i * .11, 2.55, -3.04, .08, .34 + (i % 3) * .08, .26, [black, crimson, gold][i % 3])
  box(2.45, 1.15, -2.08, .42, .07, .35, dark)
  box(2.45, 1.55, -2.12, .045, .8, .045, brass)
  box(2.25, 1.94, -2.12, .45, .05, .05, brass)
  box(2.06, 1.85, -2.12, .26, .16, .26, dark)
  const light = new T.PointLight(0xffce8a, 1.1, 3); light.position.set(2.05, 1.72, -2); studio.add(light)
  box(-2.5, 1.22, -1.9, .5, .25, .5, dark)
  for (let i = 0; i < 7; i++) {
    const leaf = new T.Mesh(new T.SphereGeometry(.18, 7, 5), green); leaf.position.set(-2.5 + Math.sin(i * 2.4) * .19, 1.48 + (i % 3) * .12, -1.9 + Math.cos(i * 2.4) * .19); leaf.scale.set(.7, 1.7, .7); staticParts.add(leaf)
  }
  // Small, recognisable things on the desk keep the display at human scale.
  const charcoal = new T.MeshStandardMaterial({color:0x14151a})
  const bone = new T.MeshStandardMaterial({color:0xddcfbb})
  const lamp = new T.MeshBasicMaterial({color:new T.Color(0xffc680).multiplyScalar(2.2)})
  const keyLight = new T.MeshBasicMaterial({color:new T.Color(0xff8a48).multiplyScalar(2)})
  const red = new T.MeshStandardMaterial({color:0xb83d2c})
  const cylinder = new T.CylinderGeometry(1,1,1,20)
  function drum(x:number,y:number,z:number,r:number,h:number,m:T.Material){
    const part=new T.Mesh(cylinder,m)
    part.position.set(x,y,z);part.scale.set(r,h,r);staticParts.add(part)
    return part
  }
  box(0,3.58,-2.53,5.8,.045,.055,lamp)
  box(0,3.53,-2.48,5.96,.1,.06,dark)
  for(const side of [-1,1]){
    for(let i=0;i<7;i++)box(side*(2.23+i*.157),2.12,-3.22,.097,2.88,.076,walnut)
    box(side*2.44,.595,-1.64,.65,.82,.98,dark)
    for(let i=0;i<3;i++){
      box(side*2.44,.34+i*.26,-1.13,.6,.235,.036,walnut)
      box(side*2.44,.34+i*.26,-1.10,.19,.016,.024,brass)
    }
    box(side*1.68,1.35,-2.35,.32,.49,.35,charcoal)
    for(const j of [0,1])drum(side*1.68,1.27+.21*j,-2.168,j?.055:.107,.024,dark).rotation.x=Math.PI/2
    drum(side*1.68,1.27,-2.146,.041,.024,brass).rotation.x=Math.PI/2
  }
  box(.09,1.119,-1.86,2.58,.018,.79,charcoal)
  box(-.16,1.15,-1.87,1.58,.056,.52,dark)
  for(let row=0;row<5;row++)for(let k=0;k<15;k++){
    box(-.854+.099*k,1.19,-2.06+.098*row,.079,.035,.08,row===0&&k===0?keyLight:charcoal)
  }
  box(-.28,1.205,-1.662,.5,.027,.076,bone)
  box(.91,1.17,-1.84,.19,.082,.315,bone)
  box(.91,1.22,-1.92,.02,.01,.083,dark)
  drum(1.46,1.26,-1.74,.125,.295,bone)
  drum(1.46,1.411,-1.74,.109,.01,charcoal)
  const handle=new T.Mesh(new T.TorusGeometry(.083,.019,8,18),bone)
  handle.position.set(1.594,1.26,-1.74);staticParts.add(handle)
  box(2.06,1.762,-2.12,.225,.028,.22,lamp)
  const strip = new T.PointLight(0xffc38e,4.4,5)
  strip.position.set(.25,3.38,-1.74);studio.add(strip)
  // Model racer, red body and exposed wheels.
  box(-1.45,1.204,-1.62,.78,.1,.19,red)
  box(-1.52,1.27,-1.62,.27,.08,.145,red)
  box(-1.82,1.309,-1.62,.115,.045,.38,charcoal)
  box(-1.08,1.159,-1.62,.115,.044,.39,charcoal)
  for(const dx of [-.255,.251])for(const dz of [-.157,.157]){
    drum(-1.45+dx,1.208,-1.62+dz,.094,.107,charcoal).rotation.x=Math.PI/2
    drum(-1.45+dx,1.208,-1.62+dz,.044,.113,brass).rotation.x=Math.PI/2
  }
  // The desktop PC for Vigil and stumps for cricket.
  box(1.35,.62,-1.75,.44,.9,.95,charcoal)
  box(1.35,.62,-1.265,.36,.8,.02,new T.MeshStandardMaterial({color:0x1d2a30}))
  const fan=new T.MeshBasicMaterial({color:new T.Color(0x3f9bff).multiplyScalar(2.6)})
  for(const y of [.4,.82]){
    const ring=new T.Mesh(new T.TorusGeometry(.13,.017,8,24),fan)
    ring.position.set(1.35,y,-1.245);staticParts.add(ring)
  }
  for(const dz of [-.14,0,.14])drum(-2,.58,.6+dz,.022,.84,brass)
  box(-2,1.015,.6,.03,.025,.34,brass)
  // Club colours beside the screen: no logos, just the names.
  function banner(x:number,ground:string,ink:string,top:string,bottom:string){
    const c=document.createElement('canvas');c.width=128;c.height=320
    const g=c.getContext('2d')!
    g.fillStyle=ground;g.fillRect(0,0,128,320)
    g.fillStyle=ink;g.textAlign='center'
    g.font='700 54px system-ui, sans-serif';g.fillText(top,64,130)
    g.font='700 84px system-ui, sans-serif';g.fillText(bottom,64,230)
    g.fillRect(0,286,128,12)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    const cloth=new T.Mesh(new T.PlaneGeometry(.42,1.05),new T.MeshStandardMaterial({map,roughness:.9}))
    cloth.position.set(x,2.72,-3.12);studio.add(cloth)
    box(x,3.25,-3.12,.48,.035,.035,brass)
  }
  banner(2.42,'#b3131f','#f4c430','RCB','18')
  banner(2.92,'#14213f','#f4c430','MAX','V')
  studio.add(batch(staticParts))
  // Light behind the screen, so the wall catches it.
  const halo = new T.MeshBasicMaterial({ color: new T.Color(0xff8a48).multiplyScalar(2.6) })
  for (const y of [1.115, 3.585]) { const edge = new T.Mesh(new T.BoxGeometry(4.2, .016, .02), halo); edge.position.set(0, y, -3.2); studio.add(edge) }
  const canvas = document.createElement('canvas'); canvas.width = 1536; canvas.height = 840
  const ctx = canvas.getContext('2d')!
  ctx.scale(1.5, 1.5)
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace; texture.anisotropy = 8
  const screen = new T.Mesh(new T.PlaneGeometry(4.12, 2.24), new T.MeshBasicMaterial({ map: texture, color: new T.Color(1.55, 1.55, 1.55) }))
  screen.position.set(0, 2.35, -3.085); studio.add(screen)
  studio.position.set(4.7, 13.6, -28.7); scene.add(studio)
  const orange = '#ff8a4c', blue = '#5aa9ff', soft = '#8d97a5', cream = '#f1ece4'
  const family = getComputedStyle(document.body).getPropertyValue('--font-mono') + ',monospace'
  const label = (text: string, x: number, y: number, size: number, color = cream, align: CanvasTextAlign = 'left', mono = false) => {
    ctx.fillStyle = color; ctx.textAlign = align; ctx.font = `${mono ? 500 : 600} ${size}px ${mono ? family : 'system-ui, sans-serif'}`; ctx.fillText(text, x, y)
  }
  const stroke = (color: string, width: number) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke() }
  // The circuit as points along its line. A car slows where the line bends.
  const curves = [[[250,150],[420,80],[720,100],[794,188]], [[794,188],[870,290],[720,315],[748,390]], [[748,390],[770,480],[470,469],[410,405]], [[410,405],[350,340],[190,405],[180,300]], [[180,300],[170,225],[190,180],[250,150]]]
  const track = curves.flatMap(p => Array.from({ length: 72 }, (_, i) => {
    const u = i / 72, q = 1 - u, at = (axis: number) => q*q*q*p[0][axis] + 3*q*q*u*p[1][axis] + 3*q*u*u*p[2][axis] + u*u*u*p[3][axis]
    return [(at(0) - 160) * .92 + 45, at(1) + 12]
  }))
  const count = track.length, spot = (i: number) => track[((Math.floor(i) % count) + count) % count]
  const bend = track.map((_, i) => {
    const [a, b, c] = [spot(i - 5), spot(i), spot(i + 5)]
    const turn = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])
    return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))
  })
  const pace = bend.map((_, i) => { let sum = 0; for (let k = -14; k <= 14; k++) sum += bend[(i + k + count) % count]; return Math.max(.12, 1 - sum / 29 * 5.2) })
  const heat = (v: number) => `rgb(${Math.round(70 + 185 * v)},${Math.round(120 + 30 * Math.sin(v * 3.1))},${Math.round(255 - 190 * v)})`
  // The car's place on the line at any moment of the lap, from its pace.
  const clock = [0]; for (let i = 0; i < count; i++) clock.push(clock[i] + 1 / (.35 + pace[i]))
  const place = (lap: number) => { const goal = ((lap % 1) + 1) % 1 * clock[count]; let low = 0, high = count; while (high - low > 1) { const mid = (low + high) >> 1; if (clock[mid] <= goal) low = mid; else high = mid } return low + (goal - clock[low]) / (clock[high] - clock[low]) }
  function grid() {
    ctx.fillStyle = '#06080c'; ctx.fillRect(0, 0, 1024, 560)
    ctx.fillStyle = '#ffffff12'; for (let x = 32; x < 1024; x += 32) for (let y = 24; y < 560; y += 32) ctx.fillRect(x, y, 1.6, 1.6)
  }
  function pitWall(value: number) {
    label('PIT WALL', 45, 64, 32, soft, 'left', true)
    label(`${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`, 979, 64, 44, cream, 'right', true)
    ctx.beginPath(); track.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.lineJoin = 'round'
    stroke('#1d2534', 44); stroke('#0c1018', 37)
    for (let i = 0; i < count; i += 3) { ctx.beginPath(); ctx.moveTo(...spot(i) as [number, number]); ctx.lineTo(...spot(i + 3.5) as [number, number]); ctx.globalAlpha = .8; stroke(heat(pace[i]), 5); ctx.globalAlpha = 1 }
    const lead = place(value / 10 + .23)
    for (let car = 0; car < 2; car++) {
      const at = car ? place(value / 10) : lead, color = car ? cream : orange
      for (let k = 34; k > 0; k--) { ctx.globalAlpha = (1 - k / 34) ** 2 * .9; ctx.beginPath(); ctx.moveTo(...spot(at - k) as [number, number]); ctx.lineTo(...spot(at - k + 1.4) as [number, number]); stroke(color, 9) }
      ctx.globalAlpha = 1
      const [x, y] = spot(at), [nx, ny] = spot(at + 1), f = at - Math.floor(at)
      ctx.shadowColor = color; ctx.shadowBlur = 26; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + (nx - x) * f, y + (ny - y) * f, 9, 0, 7); ctx.fill(); ctx.shadowBlur = 0
    }
    // Pace of the lead car around the lap.
    label('PACE', 742, 262, 26, soft, 'left', true)
    const px = (i: number) => 742 + i / count * 237, py = (v: number) => 420 - v * 120
    ctx.beginPath(); pace.forEach((v, i) => i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))); stroke('#33405a', 3)
    ctx.save(); ctx.beginPath(); ctx.rect(742, 270, lead / count * 237, 170); ctx.clip()
    ctx.beginPath(); pace.forEach((v, i) => i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v))); stroke(orange, 4); ctx.restore()
    ctx.fillStyle = cream; ctx.fillRect(px(lead) - 1, 290, 2, 140)
  }
  function vigil(time: number, value: number) {
    label('VIGIL', 45, 64, 32, soft, 'left', true)
    const level = (i: number, at: number) => Math.max(0, Math.min(1, i === 1 ? .94 : value * (.85 + i * .06) + .04 * Math.sin(at * 2 + i) + .02 * Math.sin(at * 5.3 + i * 4)))
    for (let i = 0; i < 3; i++) {
      const v = level(i, time), x = 192 + i * 320, y = 235, from = Math.PI * .75, sweep = Math.PI * 1.5
      const color = i !== 1 && v > .8 ? orange : i === 1 ? '#6fe08d' : blue
      for (let k = 0; k <= 48; k++) {
        const a = from + sweep * k / 48, on = k / 48 <= v
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 94, y + Math.sin(a) * 94); ctx.lineTo(x + Math.cos(a) * 118, y + Math.sin(a) * 118); stroke(on ? color : '#1c2431', 5)
      }
      label(`${Math.round(v * 100)}%`, x, y + 18, 54, cream, 'center'); label(['CPU', 'BATTERY', 'NETWORK'][i], x, y + 118, 24, soft, 'center', true)
      ctx.beginPath(); for (let k = 0; k <= 60; k++) { const yy = 500 - 90 * level(i, time - (60 - k) * .12); if (k) ctx.lineTo(x - 118 + k * 3.93, yy); else ctx.moveTo(x - 118, yy) }
      stroke(color, 3); ctx.lineTo(x + 118, 512); ctx.lineTo(x - 118, 512); ctx.closePath(); ctx.globalAlpha = .12; ctx.fillStyle = color; ctx.fill(); ctx.globalAlpha = 1
    }
  }
  function card(word: string, squeeze: number) {
    label('SPRACHBOOT', 45, 64, 32, soft, 'left', true)
    ctx.save(); ctx.translate(512, 300); ctx.scale(Math.max(.02, squeeze), 1)
    ctx.beginPath(); ctx.roundRect(-330, -165, 660, 330, 26); ctx.fillStyle = '#0e131c'; ctx.fill(); stroke('#3a4a66', 2.5)
    const [article, noun] = word.split(' '), german = article !== 'the'
    // German nouns wear the colour of their article.
    const tint = !german ? soft : article === 'der' ? blue : '#6fe08d'
    ctx.font = '600 76px system-ui, sans-serif'
    const gap = 20, a = ctx.measureText(article).width, all = a + gap + ctx.measureText(noun).width
    label(article, -all / 2, 26, 76, tint); label(noun, -all / 2 + a + gap, 26, 76)
    ctx.fillStyle = tint; ctx.fillRect(-all / 2, 60, all, 3)
    label(german ? 'DE' : 'EN', 296, 132, 26, soft, 'right', true); ctx.restore()
  }
  function board(value: number, word: string) {
    const [balls, call] = word.split('|')
    label('ONE MORE OVER', 45, 64, 32, soft, 'left', true)
    label(String(value), 45, 330, 250); label('RUNS', 52, 396, 27, soft, 'left', true)
    label(balls, 330, 330, 84, soft); label('BALLS', 334, 396, 27, soft, 'left', true)
    label(call, 979, 72, 54, '#f4c430', 'right')
    // The ground from above. A four reaches the rope, a six clears it.
    const x = 770, y = 296, far = call === 'SIX!' ? 1.16 : call === 'FOUR!' ? 1 : call === 'ONE' ? .5 : 0
    ctx.beginPath(); ctx.ellipse(x, y, 205, 190, 0, 0, 7); stroke('#3a4a66', 3)
    ctx.beginPath(); ctx.ellipse(x, y, 100, 92, 0, 0, 7); ctx.setLineDash([6, 9]); stroke('#263145', 2); ctx.setLineDash([])
    ctx.fillStyle = '#2a3446'; ctx.fillRect(x - 7, y - 36, 14, 72)
    if (far) {
      const tx = x + 205 * far * .82, ty = y - 190 * far * .57
      ctx.shadowColor = '#f4c430'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.moveTo(x, y + 28); ctx.quadraticCurveTo((x + tx) / 2 - 24, (y + ty) / 2 - 60, tx, ty); stroke('#f4c430', 5)
      ctx.beginPath(); ctx.arc(tx, ty, 9, 0, 7); ctx.fillStyle = '#f4c430'; ctx.fill(); ctx.shadowBlur = 0
    }
  }
  const warm = strip.color.clone(), party = new T.Color(0xffd23c)
  let last = '', shown = '', turned = -1, cheered = -9, called = ''
  return (time, project, value, word) => {
    // The room celebrates a six, once.
    const call = project === 1 ? word : ''
    if (call !== called) { if (call.endsWith('SIX!') && time) cheered = time; called = call }
    const since = time - cheered, cheer = time && since < 1.6 ? Math.exp(-since * 2.4) * (.55 + .45 * Math.cos(since * 17)) : 0
    strip.intensity = 4.4 + 26 * cheer; strip.color.copy(warm).lerp(party, Math.min(1, cheer * 2))
    let squeeze = 1, face = word
    if (project === 2) {
      if (!shown || !time) shown = word
      if (word !== shown && turned < 0) turned = time
      if (turned >= 0) {
        const k = (time - turned) / .28
        if (k >= 1) { shown = word; turned = -1 } else { squeeze = Math.abs(Math.cos(k * Math.PI)); face = k < .5 ? shown : word }
      }
    } else { shown = ''; turned = -1 }
    const key = project + '-' + value + '-' + face + '-' + squeeze
    if (project !== 3 && key === last) return
    last = key
    grid()
    if (project === 0) pitWall(value)
    else if (project === 1) board(value, word)
    else if (project === 2) card(face, squeeze)
    else vigil(time, value)
    texture.needsUpdate = true
  }
}
