import * as T from 'three'
import { batch } from './Streets'

/** Open-front rooftop studio. The monitor is drawn locally and needs no assets. */
export function makeLoft(scene: T.Scene): (time: number, project: number, value: number, word: string) => void {
  const studio = new T.Group()
  const walnut = new T.MeshStandardMaterial({ color: 0x634333, roughness: .76 })
  const dark = new T.MeshStandardMaterial({ color: 0x25272a, roughness: .65 })
  const wall = new T.MeshStandardMaterial({ color: 0xc7b6a1, roughness: .95 })
  const brass = new T.MeshStandardMaterial({ color: 0xb59560, metalness: .65, roughness: .35 })
  const green = new T.MeshStandardMaterial({ color: 0x536c50, roughness: .9 })
  // The dictionaries on the shelf wear the German flag.
  const black = new T.MeshStandardMaterial({ color: 0x0c0c0e, roughness: .8 })
  const crimson = new T.MeshStandardMaterial({ color: 0xb3202a, roughness: .8 })
  const gold = new T.MeshStandardMaterial({ color: 0xe2a92f, roughness: .8 })
  const staticParts = new T.Group()
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: T.Material) {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), material); o.position.set(x, y, z); staticParts.add(o); return o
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
  const lamp = new T.MeshBasicMaterial({color:0xffdb99})
  const keyLight = new T.MeshBasicMaterial({color:0xb29be0})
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
  const fan=new T.MeshBasicMaterial({color:0x8eb6a0})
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
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 560
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace
  const screen = new T.Mesh(new T.PlaneGeometry(4.12, 2.24), new T.MeshBasicMaterial({ map: texture }))
  screen.position.set(0, 2.35, -3.085); studio.add(screen)
  studio.position.set(4.7, 13.6, -28.7); scene.add(studio)
  const round = (x: number, y: number, w: number, h: number, r: number) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
  const label = (text: string, x: number, y: number, size: number, color = '#eee8df') => { ctx.fillStyle = color; ctx.font = `600 ${size}px system-ui, sans-serif`; ctx.fillText(text, x, y) }
  let last=''
  return (time, project, value, word) => {
    const key=project+'-'+value+'-'+word
    if(project!==3&&key===last)return
    last=key
    ctx.fillStyle = '#171a1d'; ctx.fillRect(0, 0, 1024, 560)
    if (project === 0) {
      label('PIT WALL', 45, 65, 38, '#d8d2c9')
      const track = () => { ctx.beginPath(); ctx.moveTo(250, 150); ctx.bezierCurveTo(420, 80, 720, 100, 794, 188); ctx.bezierCurveTo(870, 290, 720, 315, 748, 390); ctx.bezierCurveTo(770, 480, 470, 469, 410, 405); ctx.bezierCurveTo(350, 340, 190, 405, 180, 300); ctx.bezierCurveTo(170, 225, 190, 180, 250, 150); ctx.closePath() }
      track(); ctx.lineWidth = 55; ctx.strokeStyle = '#555b5b'; ctx.stroke(); track(); ctx.lineWidth = 3; ctx.strokeStyle = '#a8a89d'; ctx.setLineDash([9, 12]); ctx.stroke(); ctx.setLineDash([])
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#202226' : '#eee9db'; ctx.fillRect(320 + i * 8, 112, 8, 12); ctx.fillStyle = i % 2 ? '#eee9db' : '#202226'; ctx.fillRect(320 + i * 8, 124, 8, 12) }
      // Two animated open-wheel cars follow the circuit's Bezier path.
      const curves = [ [[250,150],[420,80],[720,100],[794,188]], [[794,188],[870,290],[720,315],[748,390]], [[748,390],[770,480],[470,469],[410,405]], [[410,405],[350,340],[190,405],[180,300]], [[180,300],[170,225],[190,180],[250,150]] ]
      for (let c = 0; c < 2; c++) { const t = ((value / 10 + c * .23) % 1 + 1) % 1 * curves.length, k = Math.floor(t), u = t - k, p = curves[k], q = 1-u; const coord = (axis: number) => q*q*q*p[0][axis]+3*q*q*u*p[1][axis]+3*q*u*u*p[2][axis]+u*u*u*p[3][axis]; const dx = 3*q*q*(p[1][0]-p[0][0])+6*q*u*(p[2][0]-p[1][0])+3*u*u*(p[3][0]-p[2][0]), dy = 3*q*q*(p[1][1]-p[0][1])+6*q*u*(p[2][1]-p[1][1])+3*u*u*(p[3][1]-p[2][1]); ctx.save(); ctx.translate(coord(0),coord(1)); ctx.rotate(Math.atan2(dy,dx)); ctx.scale(1.6,1.6); ctx.fillStyle = '#111'; ctx.fillRect(-12,-10,6,20); ctx.fillRect(7,-10,6,20); ctx.fillStyle = c ? '#ecece5' : '#d74a43'; round(-17,-5,34,10,4); ctx.restore() }
      label(`${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, '0')}`, 828, 65, 40)
    } else if (project === 3) {
      label('VIGIL', 50, 72, 42)
      for (let i = 0; i < 3; i++) { const v = Math.max(0, Math.min(1, i===1?.94:value * (.85 + i * .06) + .04 * Math.sin(time * 2 + i))); const x = 75 + i * 305; ctx.fillStyle = '#282e2d'; round(x, 150, 255, 300, 16); label(['CPU','BATTERY','NETWORK'][i], x+24, 202, 31, '#9faea5'); label(`${Math.round(v*100)}%`, x+24, 297, 64); ctx.fillStyle = '#3d4944'; round(x+24, 360, 207, 12, 6); ctx.fillStyle = '#8eb6a0'; round(x+24, 360, 207*v, 12, 6) }
    } else if (project === 2) {
      label('SPRACHBOOT', 50, 72, 38, '#e5ded1')
      ctx.fillStyle = '#eee4d2'; round(190, 125, 644, 335, 22); ctx.textAlign='center'; label(word, 512, 313, 72, '#302c29'); ctx.textAlign='left'
    } else if (project === 1) {
      // The scoreboard. `value` is runs, `word` the balls and the last call.
      const [balls, call] = word.split('|')
      ctx.fillStyle = '#5c1118'; ctx.fillRect(0, 0, 1024, 96)
      label('ONE MORE OVER', 45, 64, 38, '#f4c430')
      ctx.fillStyle = '#23272a'; round(45, 135, 440, 380, 18); round(520, 135, 459, 380, 18)
      label('RUNS', 85, 200, 32, '#aaa9a0'); label(String(value), 85, 410, 190)
      label('BALLS', 560, 200, 32, '#aaa9a0'); label(balls, 560, 285, 76)
      label(call, 560, 440, 76, '#f4c430')
    }
    texture.needsUpdate = true
  }
}
