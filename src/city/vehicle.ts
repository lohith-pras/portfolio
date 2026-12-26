import * as T from 'three'

// +X is forward; the body is approximately 156 units long and rests at y=0.
export function vehicle() {
  const car = new T.Group()
  const body = new T.MeshStandardMaterial({ color: '#adb0b8', metalness: .72, roughness: .3, side: T.DoubleSide })
  const glass = new T.MeshStandardMaterial({ color: '#202a36', metalness: .38, roughness: .18, side: T.DoubleSide })
  const dark = new T.MeshStandardMaterial({ color: '#171a20', metalness: .25, roughness: .55 })
  const rim = new T.MeshStandardMaterial({ color: '#a8abb1', metalness: .8, roughness: .27 })
  const white = new T.MeshBasicMaterial({ color: new T.Color('#fff1d6').multiplyScalar(5) })
  const red = new T.MeshBasicMaterial({ color: new T.Color('#ff2a24').multiplyScalar(4) })
  function mesh(geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, material); m.position.set(x, y, z); car.add(m); return m
  }
  function box(w: number, h: number, d: number, mat: T.Material, x: number, y: number, z: number) {
    return mesh(new T.BoxGeometry(w, h, d), mat, x, y, z)
  }
  // Cross sections form a rounded bonnet, shoulders, boot and lower sill.
  const sections = [[-78, 12, 23, 22], [-74, 18, 28, 27], [-63, 22, 30, 29], [-49, 25, 30, 30], [-28, 26, 30, 30], [20, 25, 30, 30], [49, 23, 29, 29], [67, 20, 27, 27], [77, 15, 23, 23]]
  const positions: number[] = [], indices: number[] = []
  sections.forEach(([x, top, width, shoulder], i) => {
    const arch = (Math.abs(x - 49) < 14 || Math.abs(x + 49) < 14) ? 14 : 5
    positions.push(x, arch, -width * .85, x, top - 5, -shoulder, x, top, -width * .82, x, top, width * .82, x, top - 5, shoulder, x, arch, width * .85)
    if (i) for (let j = 0; j < 5; j++) { const a = (i - 1) * 6 + j, b = i * 6 + j; indices.push(a, b, a + 1, a + 1, b, b + 1) }
  })
  const shell = new T.BufferGeometry(); shell.setAttribute('position', new T.Float32BufferAttribute(positions, 3)); shell.setIndex(indices); shell.computeVertexNormals(); mesh(shell, body)
  const cabinSections = [[-57, 24, 25], [-35, 39, 21], [-23, 43, 20], [7, 43, 20], [19, 40, 21], [42, 24, 26]]
  const cp: number[] = [], ci: number[] = []
  cabinSections.forEach(([x, y, w], i) => { cp.push(x, y, -w, x, y, w); if (i) { const k = i * 2; ci.push(k - 2, k, k - 1, k - 1, k, k + 1) } })
  const roof = new T.BufferGeometry(); roof.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); roof.setIndex(ci); roof.computeVertexNormals(); mesh(roof, glass)
  for (const s of [-1, 1]) {
    const side = new T.BufferGeometry(); side.setAttribute('position', new T.Float32BufferAttribute(cabinSections.flatMap(([x, y, w]) => [x, y, w * s]), 3)); side.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); side.computeVertexNormals(); mesh(side, glass)
    box(8, 1.2, 1.2, rim, -22, 22, s * 30)
    box(8, 1.2, 1.2, rim, 21, 21, s * 30)
    const mirror = box(8, 4, 6, body, 27, 27, s * 31); mirror.rotation.y = s * .15
    for (const x of [-49, 49]) {
      const wheel = mesh(new T.CylinderGeometry(11, 11, 8, 24), dark, x, 11, s * 27); wheel.rotation.x = Math.PI / 2
      const hub = mesh(new T.CylinderGeometry(7.6, 7.6, 1, 20), rim, x, 11, s * 31.3); hub.rotation.x = Math.PI / 2
      const inset = mesh(new T.CylinderGeometry(5.8, 5.8, 1.1, 20), dark, x, 11, s * 31.9); inset.rotation.x = Math.PI / 2
      for (let j = 0; j < 5; j++) { const spoke = box(1.5, 10.5, .7, rim, x, 11, s * 32.6); spoke.rotation.z = j * Math.PI / 5 }
      const center = mesh(new T.CylinderGeometry(1.8, 1.8, 1.5, 12), rim, x, 11, s * 32.6); center.rotation.x = Math.PI / 2
    }
    box(2, 3, 15, white, 76, 17, s * 15)
    box(2, 3, 16, red, -77, 17, s * 15)
  }
  box(26, 1.4, 39, body, -7, 43, 0)
  box(1, 5, 29, dark, 77, 10, 0)
  mesh(new T.CylinderGeometry(5.5, 6, 5, 16), dark, -5, 46, 0)
  mesh(new T.CylinderGeometry(5.5, 5.5, 1, 16), new T.MeshBasicMaterial({ color: '#c1abff' }), -5, 49, 0)
  return car
}
