import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const frame = new RoundedBoxGeometry(1, 1, 1, 3, .12)
const dot = new T.SphereGeometry(1, 9, 6)
const cylinder = new T.CylinderGeometry(1, 1, 1, 20)

function material(color: string, metalness = .15) {
  return new T.MeshStandardMaterial({ color, metalness, roughness: .58 })
}
function light(color: string) {
  return new T.MeshBasicMaterial({ color })
}
function block(root: T.Group, mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, shape: T.BufferGeometry = frame) {
  const mesh = new T.Mesh(shape, mat)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  mesh.castShadow = true
  root.add(mesh)
  return mesh
}

function batchStaticMeshes(root: T.Group) {
  const batches = new Map<T.BufferGeometry, Map<T.Material, T.Mesh[]>>()
  for (const child of root.children) {
    if (!(child instanceof T.Mesh) || child instanceof T.InstancedMesh || Array.isArray(child.material)) continue
    let materials = batches.get(child.geometry)
    if (!materials) {
      materials = new Map()
      batches.set(child.geometry, materials)
    }
    const batch = materials.get(child.material) ?? []
    batch.push(child)
    materials.set(child.material, batch)
  }

  for (const [geometry, materials] of batches) {
    for (const [material, meshes] of materials) {
      if (meshes.length < 2) continue
      const instances = new T.InstancedMesh(geometry, material, meshes.length)
      instances.castShadow = meshes[0].castShadow
      instances.receiveShadow = meshes[0].receiveShadow
      meshes.forEach((mesh, i) => {
        mesh.updateMatrix()
        instances.setMatrixAt(i, mesh.matrix)
        root.remove(mesh)
      })
      instances.computeBoundingSphere()
      root.add(instances)
    }
  }
}

const shell = material('#36434e', .35)
const nickel = material('#83949b', .55)
const dark = material('#172832', .28)
const rubber = material('#121b22')
const glass = material('#14182d', .18)
const amberGlass = material('#1c1919', .18)
const brass = material('#aa8050', .42)
const signal = light('#ff8038')
const amber = light('#ffc16b')
const status = light('#f3e0cb')
const grille = material('#576774', .25)

function chassis(scene: T.Object3D, x: number, second: boolean) {
  const root = new T.Group()
  root.position.set(x, 7.4, -27)
  scene.add(root)
  block(root, dark, 0, -2.22, -.1, 6.15, .32, 1.66)
  block(root, nickel, 0, -2.04, -.12, 5.85, .08, 1.48)
  for (const side of [-1, 1]) {
    block(root, shell, side * 2.13, -1.77, -.16, .6, .45, 1.09)
    block(root, rubber, side * 2.28, -2.34, .3, .86, .11, .88)
  }
  block(root, shell, 0, .16, -.2, 6.34, 3.96, 1.19)
  block(root, nickel, 0, .16, .364, 6.12, 3.79, .18)
  block(root, dark, -.41, .32, .476, 4.99, 3.35, .36)
  block(root, rubber, -.41, .32, .642, 4.78, 3.15, .12)
  block(root, second ? amberGlass : glass, -.41, .32, .719, 4.49, 2.85, .08)
  block(root, dark, 2.58, .32, .51, .83, 3.3, .25)
  block(root, shell, 0, -1.75, .26, 6.01, .344, .68)
  block(root, second ? amber : signal, -2.39, -1.76, .627, .87, .055, .023)
  block(root, status, 2.65, 1.76, .659, .104, .104, .04, dot)
  for (const sign of [-1, 1]) {
    for (const row of [-1, 1]) {
      const bolt = block(root, nickel, sign * 2.92, row * 1.87 + .1, .509, .067, .056, .067, cylinder)
      bolt.rotation.x = Math.PI / 2
      block(root, dark, sign * 2.92, row * 1.87 + .1, .547, .04, .014, .009)
    }
    for (let i = 0; i < 7; i++) {
      block(root, dark, sign * 3.15, .9 - .21 * i, -.32, .045, .097, .69)
    }
    block(root, dark, sign * 2.26, 2.15, -.22, .25, .15, .583)
    block(root, nickel, sign * 2.26, 2.29, -.22, .77, .15, .38)
  }
  // Knurled encoder, signal ports and bank of recessed control keys.
  const encoder = block(root, rubber, 2.58, .9, .716, .31, .3, .31, cylinder)
  encoder.rotation.x = Math.PI / 2
  const encoderCap = block(root, nickel, 2.58, .9, .88, .21, .09, .21, cylinder)
  encoderCap.rotation.x = Math.PI / 2
  block(root, dark, 2.58, 1.023, .929, .027, .103, .015)
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6
    block(root, nickel, 2.58 + .298 * Math.sin(angle), .9 + .298 * Math.cos(angle), .755, .023, .062, .124).rotation.z = -angle
  }
  for (let i = 0; i < 8; i++) {
    block(root, dark, 2.4 + .29 * (i % 2), .25 - .25 * Math.floor(i / 2), .64, .21, .18, .05)
    block(root, i === 0 ? (second ? amber : signal) : grille, 2.4 + .29 * (i % 2), .25 - .25 * Math.floor(i / 2), .682, .151, .122, .048)
  }
  for (let i = 0; i < 3; i++) {
    const ring = block(root, brass, 1.01 + .38 * i, -1.75, .627, .094, .041, .094, cylinder)
    ring.rotation.x = Math.PI / 2
    const inner = block(root, rubber, 1.01 + .38 * i, -1.75, .65, .056, .03, .056, cylinder)
    inner.rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 11; i++) {
    block(root, grille, -.64 + .11 * i, -1.755, .597, .055, .104, .022)
  }

  batchStaticMeshes(root)
  const display = new T.Group()
  display.position.set(-.41, .32, .772)
  root.add(display)
  return display
}

const dummy = new T.Object3D()
const pointColor = new T.Color()
const fract = (x: number) => x - Math.floor(x)
const rand = (seed: number) => fract(Math.sin(seed * 127.25 + .355) * 43758.5453)

function constellation(root: T.Group) {
  const grid = light('#292640')
  const axis = light('#534f4c')
  for (let i = -4; i <= 4; i++) {
    block(root, i === 0 ? axis : grid, i * .49, 0, 0, i === 0 ? .022 : .009, 2.65, .008)
  }
  for (let i = -3; i <= 3; i++) {
    block(root, i === 0 ? axis : grid, 0, i * .43, 0, 4.25, i === 0 ? .022 : .009, .008)
  }
  batchStaticMeshes(root)
  const count = 256
  const data = Array.from({length: count}, (_, i) => {
    const q = i % 4
    const radius = Math.sqrt(-2 * Math.log(Math.max(.00001, rand(i + 1))))
    const azimuth = rand(i + 501) * Math.PI * 2
    return {
      x: q < 2 ? -1.07 : 1.07,
      y: q % 2 ? -.69 : .69,
      dx: radius * Math.cos(azimuth),
      dy: radius * Math.sin(azimuth),
      phase: rand(i + 1000) * Math.PI * 2
    }
  })
  const glow = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: '#ffffff' }), count)
  glow.instanceMatrix.setUsage(T.DynamicDrawUsage)
  glow.frustumCulled = false
  root.add(glow)
  for (let i = 0; i < count; i++) {
    glow.setColorAt(i, pointColor.set(i % 4 === 0 ? '#ffe8c2' : '#ff7934'))
  }
  if (glow.instanceColor) glow.instanceColor.needsUpdate = true
  return (time: number, noise: number) => {
    const spread = .065 + .355 * T.MathUtils.clamp(noise, 0, 1)
    data.forEach((p, i) => {
      const x = T.MathUtils.clamp(p.x + spread * p.dx + .026 * Math.sin(time * 3 + p.phase), -2.13, 2.13)
      const y = T.MathUtils.clamp(p.y + .76 * spread * p.dy + .023 * Math.cos(time * 3.4 + p.phase), -1.32, 1.32)
      const size = .018 + .009 * (1 + Math.sin(p.phase + time * 2))
      dummy.position.set(x, y, .035)
      dummy.scale.set(size, size, .015)
      dummy.updateMatrix()
      glow.setMatrixAt(i, dummy.matrix)
    })
    glow.instanceMatrix.needsUpdate = true
  }
}

function carPixel(x: number, y: number, center: number) {
  const dx = x - center
  const wheel = Math.abs(Math.abs(dx) - 4) <= 1.2 && y >= 3 && y <= 6 && (Math.abs(Math.abs(dx) - 4) < 1.1 || y === 4 || y === 5)
  if (wheel) return 2
  if (dx >= -7 && dx <= 7 && y >= 6 && y <= 9) return 1
  if (y === 10 && dx >= -5 && dx <= 4) return 1
  if (y === 11 && dx >= -3 && dx <= 3) return 1
  if (y === 12 && dx >= -2 && dx <= 1) return 1
  if (y === 9 && Math.abs(dx) >= 6 && Math.abs(dx) <= 7) return 2
  return 0
}

const sensorCycle = 42
const carPosition = (frame: number) => 9 + 21 * (1 - Math.abs((frame % sensorCycle + sensorCycle) % sensorCycle - 21) / 21)

function matrix(root: T.Group) {
  const cols = 40
  const rows = 24
  const mesh = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: '#ffffff' }), cols * rows)
  mesh.frustumCulled = false
  root.add(mesh)
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      dummy.position.set((x - (cols - 1) / 2) * .107, (y - (rows - 1) / 2) * .112, .029)
      dummy.scale.set(.036, .036, .024)
      dummy.updateMatrix()
      mesh.setMatrixAt(y * cols + x, dummy.matrix)
    }
  }
  const palette = ['#53321d', '#31251d', '#fff0db', '#ec7139', '#ffb457'].map(color => new T.Color(color))
  const cycle = sensorCycle
  // Precompute the original sensor states and interpolate LED intensity between
  // adjacent samples so movement is continuous without changing its travel speed.
  function createFrames(events: boolean) {
    return Array.from({ length: cycle }, (_, frame) => {
      const pixels = new Uint8Array(cols * rows)
      const center = carPosition(frame)
      const previous = carPosition(frame - 1)
      const older = carPosition(frame - 4)
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const pixel = carPixel(x, y - 2, center)
          const prior = carPixel(x, y - 2, previous)
          const trail = carPixel(x, y - 2, older)
          let color = events ? 1 : 0
          if (events) {
            if (pixel !== prior) color = pixel ? 2 : 3
            else if (Boolean(pixel) !== Boolean(trail)) color = 4
          } else if (pixel) {
            color = pixel === 1 ? 2 : 3
          }
          pixels[y * cols + x] = color
        }
      }
      return pixels
    })
  }
  const frameSamples = createFrames(false)
  const eventSamples = createFrames(true)
  const blended = new T.Color()
  return (time: number, events: boolean) => {
    const position = ((time * 8) % cycle + cycle) % cycle
    const base = Math.floor(position)
    const fraction = position - base
    const samples = events ? eventSamples : frameSamples
    const current = samples[base]
    const next = samples[(base + 1) % cycle]
    for (let i = 0; i < current.length; i++) {
      const color = blended.copy(palette[current[i]]).lerp(palette[next[i]], fraction)
      mesh.setColorAt(i, color)
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor.needsUpdate = true
    }
  }
}

function inputBench(scene: T.Object3D, x: number) {
  const bench = new T.Group()
  bench.position.set(x, 5, -25.35)
  scene.add(bench)
  block(bench, dark, 0, .13, 0, 6.02, .24, .91)
  block(bench, nickel, 0, .245, 0, 5.9, .075, .86)
  for (const side of [-1, 1]) {
    block(bench, rubber, side * 2.63, .048, 0, .43, .095, .67)
    block(bench, dark, side * 2.84, .285, .255, .19, .035, .071)
  }
  return bench
}

function radioInput(scene: T.Object3D) {
  const bench = inputBench(scene, -17)
  for (const side of [-1, 1]) {
    const x = side * 2.5
    block(bench, dark, x, .355, 0, .65, .15, .61)
    block(bench, shell, x, .45, 0, .51, .1, .44)
    block(bench, nickel, x, .755, 0, .032, .61, .032, cylinder)
    block(bench, dark, x, .488, 0, .088, .12, .088, cylinder)
    block(bench, nickel, x - side * .15, 1.055, 0, .54, .033, .033)
    for (let i = 0; i < 4; i++) {
      block(bench, nickel, x + side * (.095 - i * .142), 1.055, 0, .032, .032, .37 - i * .058)
    }
    block(bench, signal, x - side * .27, .464, .224, .047, .042, .013)
  }
  const count = 48
  const packets = new T.InstancedMesh(dot, new T.MeshBasicMaterial({ color: '#ffffff' }), count)
  packets.instanceMatrix.setUsage(T.DynamicDrawUsage)
  packets.frustumCulled = false
  bench.add(packets)
  batchStaticMeshes(bench)
  const coherent = new T.Color('#ff772e')
  const noisy = new T.Color('#ffdeb0')
  const tint = new T.Color()
  return (time: number, noise: number) => {
    const interference = T.MathUtils.clamp(noise, 0, 1)
    for (let i = 0; i < count; i++) {
      const phase = fract(time * .38 + i / count)
      const scattering = i % 3 === 0 ? Math.min(1, interference * 1.5) : interference * .55
      const spread = scattering * Math.sin(phase * Math.PI)
      const x = -2.24 + 4.48 * phase
      const y = 1.055 + spread * .23 * Math.sin(i * 11.4 + time * 6.8)
      const z = spread * .39 * Math.sin(i * 9.8 + time * 5)
      const radius = .024 + .017 * (1 - scattering)
      dummy.position.set(x, y, z)
      dummy.scale.set(radius * (1.8 - scattering), radius, radius)
      dummy.updateMatrix()
      packets.setMatrixAt(i, dummy.matrix)
      packets.setColorAt(i, tint.copy(coherent).lerp(noisy, scattering))
    }
    packets.instanceMatrix.needsUpdate = true
    if (packets.instanceColor) packets.instanceColor.needsUpdate = true
  }
}

function visionInput(scene: T.Object3D) {
  const bench = inputBench(scene, -8)
  const lane = material('#252f37')
  const body = material('#a48fc4', .32)
  const windshield = material('#33495f', .55)
  const headlight = light('#e5e8da')
  block(bench, lane, .63, .325, -.08, 4.31, .092, .68)
  for (const side of [-1, 1]) {
    block(bench, nickel, .63, .38, -.08 + side * .29, 4.28, .038, .047)
    block(bench, dark, .63 + side * 2.1, .433, -.08, .075, .13, .6)
  }
  const camera = new T.Group()
  camera.position.set(-2.43, .665, .15)
  camera.rotation.y = 1.77
  bench.add(camera)
  block(camera, dark, 0, -.3, 0, .43, .13, .43)
  block(camera, nickel, 0, -.19, 0, .067, .24, .067, cylinder)
  block(camera, shell, 0, .04, -.015, .39, .37, .43)
  block(camera, nickel, 0, .04, .202, .136, .13, .136, cylinder).rotation.x = Math.PI / 2
  block(camera, dark, 0, .04, .287, .105, .072, .105, cylinder).rotation.x = Math.PI / 2
  block(camera, signal, 0, .04, .324, .068, .016, .068, cylinder).rotation.x = Math.PI / 2
  const modeLight = block(camera, status, -.1, .178, .201, .055, .055, .016, dot)
  const modeMaterial = new T.MeshBasicMaterial({ color: '#f3e0cb' })
  modeLight.material = modeMaterial
  const car = new T.Group()
  car.position.set(.63, .501, -.08)
  bench.add(car)
  block(car, body, 0, .069, 0, .8, .21, .39)
  block(car, body, -.025, .192, 0, .43, .23, .35)
  block(car, windshield, .014, .207, 0, .35, .157, .356)
  block(car, body, -.04, .291, 0, .41, .045, .35)
  block(car, body, -.028, .212, 0, .045, .15, .365)
  for (const side of [-1, 1]) {
    for (const axle of [-1, 1]) {
      const wheel = block(car, rubber, axle * .266, -.005, side * .182, .112, .075, .112, cylinder)
      wheel.rotation.x = Math.PI / 2
      block(car, nickel, axle * .266, -.005, side * .222, .064, .013, .064, cylinder).rotation.x = Math.PI / 2
    }
    block(car, headlight, .395, .087, side * .116, .015, .051, .07)
  }
  batchStaticMeshes(bench)
  batchStaticMeshes(car)
  return (time: number, events: boolean) => {
    car.position.x = .63 + (carPosition(time * 8) - 19.5) * .155
    camera.rotation.y = Math.atan2(car.position.x - camera.position.x, car.position.z - camera.position.z)
    modeMaterial.color.set(events ? '#ffc16b' : '#f3e0cb')
  }
}

export function makeInstruments(scene: T.Scene) {
  const radio = new T.Group()
  const vision = new T.Group()
  scene.add(radio, vision)
  const scatter = constellation(chassis(radio, -17, false))
  const sensor = matrix(chassis(vision, -8, true))
  const send = radioInput(radio)
  const capture = visionInput(vision)
  // lab is how far the camera has arrived, bench which of the two it faces.
  return (time: number, noise: number, events: boolean, lab: number, bench: number) => {
    const flying = lab > 0 && lab < 1
    radio.visible = flying || lab > 0 && bench < 1
    vision.visible = flying || lab > 0 && bench > 0
    if (radio.visible) {
      scatter(time, noise)
      send(time, noise)
    }
    if (vision.visible) {
      sensor(time, events)
      capture(time, events)
    }
  }
}
