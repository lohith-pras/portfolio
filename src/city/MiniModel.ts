import * as T from 'three'

type XYZ = [number, number, number]
type Ring = [y: number, width: number, depth: number, z?: number, x?: number]

// Local Y is up, +Z faces forward. Radii are half widths.
const skin = 0xb9693d

function shapes(compact: boolean) {
  const materials = new Map<number, T.MeshStandardMaterial>()
  function add(parent: T.Group, geometry: T.BufferGeometry, color: number, at: XYZ = [0, 0, 0]) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }))
    const mesh = new T.Mesh(geometry, materials.get(color))
    mesh.position.set(...at)
    parent.add(mesh)
    return mesh
  }
  function group(parent: T.Group, at: XYZ) {
    const g = new T.Group()
    g.position.set(...at)
    parent.add(g)
    return g
  }
  const sphere = new T.SphereGeometry(1, compact ? 12 : 24, compact ? 8 : 18)
  function oval(g: T.Group, c: number, p: XYZ, s: XYZ) {
    const m = add(g, sphere, c, p)
    m.scale.set(...s)
    return m
  }
  function line(g: T.Group, c: number, r: number, ...points: XYZ[]) {
    return add(
      g,
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), compact ? 10 : 20, r, compact ? 5 : 8),
      c,
    )
  }
  function loft(g: T.Group, c: number, rings: Ring[], n = 12, smooth = false) {
    const verts: number[] = [],
      idx: number[] = []
    rings.forEach(([y, w, d, z = 0, x = 0], i) => {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n
        verts.push(x + w * Math.sin(a), y, z + d * Math.cos(a))
        const k = i * n + j,
          l = i * n + ((j + 1) % n)
        if (i) idx.push(k - n, l - n, k, k, l - n, l)
      }
    })
    const end = (rings.length - 1) * n
    for (let j = 1; j < n - 1; j++) idx.push(0, j + 1, j, end, end + j, end + j + 1)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(idx)
    const shape = smooth ? geo : geo.toNonIndexed()
    shape.computeVertexNormals()
    return add(g, shape, c)
  }
  return { materials, add, group, oval, line, loft }
}

// Same profiles and hair paths for the full-size study and the small moving figure.
export function makeMiniHead(compact = false) {
  const { materials, add, group, oval, line, loft } = shapes(compact)
  const head = new T.Group()
  const hair = 0x150e0b
  const ink = 0x170b07
  const { sin, cos, abs, sqrt, PI, exp } = Math
  const smooth = T.MathUtils.smoothstep
  // A continuous surface keeps the chin, nose and beard attached at every angle.
  function surface(
    parent: T.Group,
    cols: number,
    rows: number,
    sample: (u: number, v: number) => [XYZ, T.Color],
  ) {
    const positions: number[] = [],
      colors: number[] = [],
      indices: number[] = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [p, color] = sample(i / cols, j / rows)
        positions.push(...p)
        colors.push(color.r, color.g, color.b)
        const k = j * (cols + 1) + i
        if (i && j) indices.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.83 }))
    parent.add(m)
    return m
  }
  // Horizontal sections, bottom to crown. Offset the chin toward the viewer.
  const profile = [
    [-0.074, 0.006, 0.009, 0.255],
    [-0.055, 0.104, 0.124, 0.198],
    [-0.014, 0.205, 0.23, 0.129],
    [0.05, 0.308, 0.298, 0.076],
    [0.13, 0.356, 0.344, 0.046],
    [0.23, 0.373, 0.376, 0.02],
    [0.33, 0.373, 0.377, 0.008],
    [0.48, 0.376, 0.364, 0.003],
    [0.61, 0.358, 0.34, 0],
    [0.74, 0.292, 0.285, 0],
    [0.846, 0.14, 0.136, 0],
    [0.87, 0.001, 0.001, 0],
  ]
  function section(y: number) {
    const i = Math.max(
      1,
      profile.findIndex((r) => r[0] >= y),
    )
    const a = profile[i - 1],
      b = profile[i]
    const t = (y - a[0]) / (b[0] - a[0])
    function interp(k: number) {
      const prev = profile[Math.max(i - 2, 0)],
        next = profile[Math.min(i + 1, profile.length - 1)]
      const left = (b[k] - prev[k]) / (b[0] - prev[0]),
        right = (next[k] - a[k]) / (next[0] - a[0])
      return (
        T.MathUtils.lerp(a[k], b[k], t * t * (3 - 2 * t)) +
        (b[0] - a[0]) * t * (1 - t) * ((1 - t) * left - t * right)
      )
    }
    return [interp(1), interp(2), interp(3)]
  }
  const bell = (x: number, y: number) => exp(-x * x - y * y)
  function relief(x: number, y: number) {
    const a = abs(x)
    return (
      0.054 * bell(x / 0.078, (y - 0.232) / 0.054) +
      0.032 * bell(x / 0.05, (y - 0.281) / 0.106) +
      0.025 * bell((a - 0.056) / 0.039, (y - 0.219) / 0.029) -
      0.021 * bell((a - 0.154) / 0.103, (y - 0.339) / 0.067) +
      0.014 * bell((a - 0.19) / 0.094, (y - 0.235) / 0.055) +
      0.012 * bell(x / 0.145, (y - 0.106) / 0.04)
    )
  }
  function front(x: number, y: number) {
    const [w, d, z] = section(y)
    return z + d * sqrt(Math.max(0, 1 - (x / w) ** 2)) + relief(x, y)
  }
  const beard = new T.Color(0x2a1812)
  surface(head, compact ? 80 : 208, compact ? 60 : 156, (u, v) => {
    const angle = (u - 0.5) * 2 * PI,
      y = T.MathUtils.lerp(-0.074, 0.87, v)
    const [w, d, z] = section(y),
      x = w * sin(angle),
      a = abs(x)
    const point: XYZ = [x, y, z + d * cos(angle) + (cos(angle) > 0 ? relief(x, y) : 0)]
    const tint = new T.Color(0xd67a3b)
    const edge =
      0.027 +
      0.12 * smooth(a, 0.08, 0.186) +
      0.045 * smooth(a, 0.168, 0.312) +
      0.219 * smooth(a, 0.305, 0.369)
    const jaw = 1 - smooth(y, edge - 0.07, edge + 0.06)
    const goatee = 1 - smooth(a, 0.006 + 0.49 * y, 0.029 + 0.57 * y)
    const fade = Math.max(jaw, goatee * (1 - smooth(y, 0.05, 0.088)))
    const shadow =
      bell((a - 0.157) / 0.116, (y - 0.371) / 0.08) +
      bell(x / 0.069, (y - 0.193) / 0.018) +
      0.6 * bell((a - 0.053) / 0.022, (y - 0.208) / 0.011)
    tint.multiplyScalar((1 - 0.43 * shadow) * (1 - 0.38 * smooth(y, 0.46, 0.62)))
    tint.lerp(beard, Math.min(1, fade * (1.06 + 0.038 * sin(141 * x + 34 * y) * cos(218 * y - 21 * x))))
    return [point, tint]
  })
  // Tapered sweeps for brows, moustache and sculpted locks.
  type Knot = [number, number, number, number]
  const lockMaterials = new Map<number, T.MeshStandardMaterial>()
  function sweep(color: number, path: Knot[], depth = 1, lock = false, axis: XYZ = [0, 0, 1]) {
    // Sample each lock along a smooth path while retaining the sculpted tip widths.
    const centers = path.map(([x, y, z]) => new T.Vector3(x, y, z))
    const steps = (path.length - 1) * (compact ? 2 : 4)
    const points = lock ? new T.CatmullRomCurve3(centers).getPoints(steps) : centers
    const radii = lock
      ? new T.SplineCurve(path.map((k, i) => new T.Vector2(i, k[3]))).getPoints(steps).map((p) => p.y)
      : path.map((k) => k[3])
    const geo = new T.BufferGeometry()
    const vertices: number[] = [],
      faces: number[] = []
    const n = (lock ? 18 : 12) / (compact ? 2 : 1)
    const pigment: number[] = []
    const normal = new T.Vector3(...axis)
    points.forEach((p, i) => {
      const dir = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize()
      const up = normal.clone().cross(dir).normalize()
      const out = dir.clone().cross(up)
      if (lock) normal.copy(out)
      for (let j = 0; j < n; j++) {
        const a = (j * 2 * PI) / n + (lock ? (0.65 * i) / steps : 0)
        const t = i / steps
        const groove = lock ? cos(4 * a - 3.1 * t) + 0.46 * sin(7 * a - 5.1 * t) : 0
        const r = lock ? radii[i] * (1 + 0.066 * groove) : radii[i]
        if (lock) {
          const shade = 0.77 + 0.27 * groove + 0.125 * cos(2 * a - 4 * t)
          pigment.push(shade, shade, shade)
        }
        vertices.push(
          ...p
            .clone()
            .addScaledVector(up, r * cos(a))
            .addScaledVector(out, r * depth * sin(a) * (lock ? 0.87 : 1))
            .toArray(),
        )
        const k = i * n + j,
          l = i * n + ((j + 1) % n)
        if (i) faces.push(k - n, l - n, k, k, l - n, l)
      }
    })
    const end = (points.length - 1) * n
    for (let i = 1; i < n - 1; i++) faces.push(0, i + 1, i, end, end + i, end + i + 1)
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    const mesh = add(head, geo, color)
    if (lock) {
      geo.setAttribute('color', new T.Float32BufferAttribute(pigment, 3))
      // Keep a hint of planar shading without interrupting the curved silhouette.
      const planar = geo.toNonIndexed()
      const normals = planar.getAttribute('normal').clone()
      planar.computeVertexNormals()
      const facesNormal = planar.getAttribute('normal')
      const vector = new T.Vector3(),
        flat = new T.Vector3()
      for (let i = 0; i < normals.count; i++) {
        flat.fromBufferAttribute(facesNormal, i)
        vector.fromBufferAttribute(normals, i).lerp(flat, 0.22).normalize()
        normals.setXYZ(i, vector.x, vector.y, vector.z)
      }
      planar.setAttribute('normal', normals)
      mesh.geometry = planar
      let finish = lockMaterials.get(color)
      if (!finish) {
        finish = mesh.material.clone()
        finish.vertexColors = true
        finish.roughness = 0.69
        lockMaterials.set(color, finish)
      }
      mesh.material = finish
    }
    return mesh
  }
  function feature(color: number, points: XYZ[], depth = 0.6) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    return sweep(
      color,
      path.getPoints(points.length * 3).map(({ x, y, z: r }) => [x, y, front(x, y) + 0.004, r]),
      depth,
    )
  }
  const frame = 0x38200f
  for (const s of [-1, 1]) {
    const ear = group(head, [s * 0.369, 0.187, 0.018])
    ear.rotation.y = s * 0.48
    oval(ear, 0xd97e42, [0, 0, 0], [0.099, 0.113, 0.05])
    oval(ear, 0xad5025, [s * 0.005, 0.006, 0.038], [0.061, 0.071, 0.016])
    oval(ear, 0xd97e42, [-s * 0.026, -0.014, 0.046], [0.033, 0.042, 0.009])
    line(
      ear,
      0xd27b44,
      0.013,
      [-s * 0.051, 0.046, 0.033],
      [0, 0.08, 0.036],
      [s * 0.06, 0.046, 0.033],
      [s * 0.068, -0.009, 0.031],
    )
    // Curved almond-shaped eye with the pupil straight ahead, because the head does the looking.
    const eye = group(head, [s * 0.158, 0.34, 0.34])
    eye.name = 'eye'
    eye.rotation.y = s * 0.29
    const ivory = new T.Color(0xf3e4da),
      iris = new T.Color(0x431807),
      pupil = new T.Color(0x000000)
    const eyeSurface = surface(eye, compact ? 24 : 64, compact ? 12 : 32, (u, v) => {
      const x = (2 * u - 1) * 0.092
      const arch = sqrt(4 * u * (1 - u))
      const y = arch * T.MathUtils.lerp(-0.055, 0.071, v)
      const z = 0.003 + 0.035 * (1 - (x / 0.098) ** 2 - (y / 0.078) ** 2)
      const r = Math.hypot(x + 0.006, y - 0.008)
      const color = pupil
        .clone()
        .lerp(iris, smooth(r, 0.037, 0.045) * (1 - smooth(r, 0.054, 0.062)))
        .lerp(ivory, smooth(r, 0.06, 0.064))
        .multiplyScalar(1 - 0.68 * smooth(v, 0.64, 1))
      return [[x, y, z], color]
    })
    eyeSurface.material.roughness = 0.55
    eyeSurface.material.specularIntensity = 0.16
    oval(eye, 0xfff4d7, [-0.024, 0.025, 0.036], [0.008, 0.008, 0.005])
    line(
      eye,
      ink,
      0.006,
      [-0.092, 0, 0.005],
      [-0.062, 0.052, 0.012],
      [0, 0.071, 0.011],
      [0.062, 0.052, 0.012],
      [0.092, 0, 0.005],
    )
    feature(
      hair,
      [
        [s * 0.068, 0.501, 0.027],
        [s * 0.09, 0.508, 0.032],
        [s * 0.151, 0.513, 0.029],
        [s * 0.211, 0.496, 0.019],
        [s * 0.257, 0.448, 0.002],
      ],
      0.8,
    ).name = 'brow'
    feature(ink, [
      [-s * 0.005, 0.164, 0.021],
      [s * 0.04, 0.164, 0.024],
      [s * 0.104, 0.165, 0.025],
      [s * 0.141, 0.16, 0.022],
      [s * 0.156, 0.144, 0.019],
      [s * 0.158, 0.127, 0.016],
      [s * 0.157, 0.09, 0.012],
      [s * 0.148, 0.058, 0.002],
    ])
    const lens = group(head, [s * 0.171, 0.342, 0.436])
    lens.rotation.y = s * 0.024
    add(lens, new T.TorusGeometry(0.128, 0.0053, compact ? 5 : 10, compact ? 32 : 64), frame)
    line(
      head,
      frame,
      0.007,
      [s * 0.299, 0.354, 0.434],
      [s * 0.324, 0.35, 0.373],
      [s * 0.394, 0.31, 0.119],
      [s * 0.352, 0.297, -0.02],
    )
  }
  line(head, frame, 0.007, [-0.044, 0.352, 0.443], [0, 0.364, 0.459], [0.042, 0.352, 0.443])
  feature(0x512018, [
    [-0.144, 0.149, 0.003],
    [-0.112, 0.136, 0.005],
    [-0.066, 0.129, 0.005],
    [0, 0.125, 0.005],
    [0.066, 0.129, 0.005],
    [0.112, 0.136, 0.005],
    [0.144, 0.149, 0.003],
  ])
  feature(0xad4c29, [
    [-0.101, 0.126, 0.001],
    [-0.053, 0.116, 0.006],
    [0, 0.112, 0.006],
    [0.053, 0.116, 0.006],
    [0.101, 0.126, 0.001],
  ])
  loft(
    head,
    hair,
    [
      [0.05, 0.14, 0.14, -0.19],
      [0.17, 0.308, 0.218, -0.167],
      [0.385, 0.409, 0.325, -0.123],
      [0.6, 0.422, 0.405, -0.048],
      [0.78, 0.349, 0.346],
      [0.928, 0.212, 0.234],
      [0.951, 0.025, 0.04],
    ],
    26,
    true,
  )
  const dark = 0x1b1111,
    mid = 0x30211d,
    lit = 0x3a2721
  for (const s of [-1, 1]) {
    sweep(
      dark,
      [
        [s * 0.334, 0.18, 0.131, 0.04],
        [s * 0.345, 0.36, 0.095, 0.069],
        [s * 0.351, 0.548, 0.081, 0.103],
      ],
      0.85,
      true,
    )
    const axis: XYZ = [s, 0, 0]
    sweep(
      dark,
      [
        [s * 0.211, 0.592, 0.279, 0.014],
        [s * 0.346, 0.494, 0.204, 0.083],
        [s * 0.452, 0.408, -0.03, 0.1],
        [s * 0.46, 0.353, -0.188, 0.074],
        [s * 0.516, 0.339, -0.243, 0.051],
        [s * 0.566, 0.392, -0.291, 0.002],
      ],
      1,
      true,
      axis,
    )
    sweep(
      mid,
      [
        [s * 0.303, 0.635, 0.237, 0.116],
        [s * 0.42, 0.608, 0.117, 0.128],
        [s * 0.461, 0.553, -0.062, 0.107],
        [s * 0.421, 0.495, -0.224, 0.096],
        [s * 0.348, 0.572, -0.341, 0.049],
        [s * 0.214, 0.566, -0.404, 0.008],
      ],
      1,
      true,
      axis,
    )
    sweep(
      hair,
      [
        [s * 0.35, 0.38, -0.129, 0.092],
        [s * 0.384, 0.229, -0.195, 0.101],
        [s * 0.335, 0.159, -0.294, 0.079],
        [s * 0.274, 0.126, -0.359, 0.042],
        [s * 0.238, 0.158, -0.371, 0.005],
      ],
      0.98,
      true,
      axis,
    )
    sweep(
      dark,
      [
        [s * 0.31, 0.25, -0.14, 0.071],
        [s * 0.25, 0.091, -0.155, 0.095],
        [s * 0.189, 0.003, -0.244, 0.074],
        [s * 0.238, 0.027, -0.326, 0.028],
        [s * 0.258, 0.058, -0.332, 0.003],
      ],
      1,
      true,
      axis,
    )
    sweep(
      mid,
      [
        [s * 0.126, 0.826, 0.176, 0.087],
        [s * 0.28, 0.787, 0.114, 0.141],
        [s * 0.391, 0.724, -0.104, 0.143],
        [s * 0.323, 0.647, -0.288, 0.097],
        [s * 0.249, 0.67, -0.368, 0.047],
        [s * 0.173, 0.736, -0.351, 0.004],
      ],
      1,
      true,
      axis,
    )
  }
  sweep(
    mid,
    [
      [-0.446, 0.779, -0.151, 0.005],
      [-0.39, 0.735, -0.144, 0.073],
      [-0.348, 0.836, -0.129, 0.113],
      [-0.192, 0.861, -0.114, 0.094],
      [0.039, 0.875, -0.128, 0.084],
      [0.216, 0.965, -0.128, 0.007],
    ],
    1.7,
    true,
  )
  sweep(
    hair,
    [
      [0.138, 0.612, 0.288, 0.036],
      [0.284, 0.638, 0.266, 0.094],
      [0.391, 0.572, 0.206, 0.085],
      [0.462, 0.491, 0.151, 0.044],
      [0.507, 0.505, 0.105, 0.003],
    ],
    1.14,
    true,
  )
  sweep(
    mid,
    [
      [0.121, 0.611, 0.345, 0.016],
      [0.232, 0.738, 0.303, 0.098],
      [0.227, 0.858, 0.193, 0.117],
      [0.237, 0.932, 0.133, 0.065],
      [0.259, 1.004, 0.068, 0.003],
    ],
    1.03,
    true,
  )
  sweep(
    hair,
    [
      [0.091, 0.604, 0.329, 0.015],
      [0.075, 0.693, 0.366, 0.056],
      [-0.007, 0.722, 0.36, 0.086],
      [-0.202, 0.689, 0.317, 0.068],
    ],
    1,
    true,
  )
  sweep(
    lit,
    [
      [0.098, 0.629, 0.366, 0.005],
      [0.12, 0.737, 0.402, 0.059],
      [0.069, 0.837, 0.378, 0.083],
      [-0.102, 0.933, 0.299, 0.116],
      [-0.211, 0.878, 0.26, 0.072],
      [-0.284, 0.845, 0.198, 0.061],
      [-0.375, 0.923, 0.135, 0.003],
    ],
    1.13,
    true,
  )
  sweep(
    mid,
    [
      [0.102, 0.637, 0.377, 0.008],
      [0.078, 0.771, 0.43, 0.049],
      [0.003, 0.837, 0.444, 0.063],
      [-0.084, 0.819, 0.442, 0.082],
      [-0.186, 0.701, 0.432, 0.092],
      [-0.296, 0.643, 0.383, 0.102],
      [-0.394, 0.671, 0.291, 0.074],
      [-0.46, 0.711, 0.21, 0.05],
      [-0.509, 0.687, 0.12, 0.003],
    ],
    1.1,
    true,
  )
  sweep(
    dark,
    [
      [-0.189, 0.634, 0.302, 0.034],
      [-0.321, 0.557, 0.281, 0.082],
      [-0.402, 0.507, 0.191, 0.079],
      [-0.481, 0.476, 0.093, 0.061],
      [-0.535, 0.498, 0.019, 0.006],
    ],
    0.95,
    true,
  )
  sweep(
    hair,
    [
      [0.112, 0.634, 0.364, 0.003],
      [0.064, 0.709, 0.374, 0.025],
      [-0.038, 0.675, 0.409, 0.042],
      [-0.091, 0.594, 0.42, 0.035],
      [-0.162, 0.512, 0.403, 0.001],
    ],
    1,
    true,
  )
  // Smaller waves break up the broad sweep above the part.
  sweep(
    mid,
    [
      [0.075, 0.712, 0.365, 0.018],
      [-0.01, 0.861, 0.37, 0.071],
      [-0.123, 0.861, 0.374, 0.069],
      [-0.244, 0.821, 0.35, 0.081],
      [-0.358, 0.836, 0.271, 0.045],
      [-0.419, 0.895, 0.113, 0.003],
    ],
    1.06,
    true,
  )
  sweep(
    dark,
    [
      [0.125, 0.65, 0.336, 0.005],
      [0.219, 0.741, 0.361, 0.055],
      [0.325, 0.748, 0.289, 0.083],
      [0.416, 0.692, 0.225, 0.074],
      [0.485, 0.661, 0.183, 0.043],
      [0.542, 0.708, 0.072, 0.003],
    ],
    1,
    true,
  )
  sweep(
    mid,
    [
      [-0.24, 0.681, 0.372, 0.012],
      [-0.338, 0.599, 0.314, 0.042],
      [-0.442, 0.548, 0.234, 0.055],
      [-0.502, 0.543, 0.172, 0.038],
      [-0.575, 0.616, 0.063, 0.003],
    ],
    1,
    true,
  )
  sweep(
    lit,
    [
      [0.068, 0.758, 0.445, 0.005],
      [-0.026, 0.855, 0.468, 0.033],
      [-0.139, 0.808, 0.49, 0.043],
      [-0.222, 0.722, 0.47, 0.044],
      [-0.294, 0.684, 0.431, 0.04],
      [-0.381, 0.678, 0.387, 0.018],
      [-0.457, 0.721, 0.297, 0.003],
    ],
    1,
    true,
  )
  sweep(
    dark,
    [
      [0.086, 0.717, 0.365, 0.019],
      [-0.011, 0.766, 0.387, 0.055],
      [-0.149, 0.641, 0.401, 0.073],
      [-0.278, 0.604, 0.325, 0.051],
      [-0.382, 0.634, 0.249, 0.005],
    ],
    1,
    true,
  )
  sweep(
    mid,
    [
      [-0.151, 0.809, 0.224, 0.019],
      [-0.273, 0.899, 0.202, 0.072],
      [-0.362, 0.892, 0.136, 0.054],
      [-0.42, 0.847, 0.019, 0.026],
      [-0.437, 0.89, -0.066, 0.002],
    ],
    1,
    true,
  )
  // Irregular tips at the part, temple and nape.
  sweep(
    mid,
    [
      [-0.04, 0.876, 0.221, 0.044],
      [-0.177, 0.913, 0.205, 0.066],
      [-0.296, 0.912, 0.142, 0.058],
      [-0.35, 0.957, 0.054, 0.034],
      [-0.361, 0.986, -0.02, 0.002],
    ],
    1,
    true,
  )
  sweep(
    hair,
    [
      [-0.242, 0.29, -0.201, 0.046],
      [-0.296, 0.19, -0.25, 0.063],
      [-0.319, 0.136, -0.29, 0.044],
      [-0.358, 0.12, -0.305, 0.024],
      [-0.397, 0.141, -0.318, 0.003],
    ],
    1,
    true,
  )
  sweep(
    mid,
    [
      [-0.155, 0.192, -0.191, 0.044],
      [-0.227, 0.106, -0.233, 0.048],
      [-0.252, 0.063, -0.263, 0.032],
      [-0.297, 0.052, -0.312, 0.019],
      [-0.334, 0.078, -0.311, 0.002],
    ],
    1,
    true,
  )
  sweep(
    dark,
    [
      [0.303, 0.596, 0.236, 0.024],
      [0.397, 0.51, 0.171, 0.061],
      [0.479, 0.486, 0.11, 0.044],
      [0.515, 0.49, 0.065, 0.019],
      [0.535, 0.512, 0.041, 0.002],
    ],
    1,
    true,
  )

  // Overlapping locks follow the curve of the back of the skull.
  for (const s of [-1, 1]) {
    sweep(
      dark,
      [
        [s * 0.294, 0.724 + s * 0.03, -0.28, 0.066],
        [s * 0.155, 0.62 + s * 0.045, -0.392, 0.132],
        [-s * 0.028, 0.58 + s * 0.073, -0.435, 0.094],
        [-s * 0.132, 0.621 + s * 0.07, -0.448, 0.004],
      ],
      0.92,
      true,
    )
    sweep(
      mid,
      [
        [s * 0.356, 0.508, -0.249, 0.05],
        [s * 0.251, 0.426, -0.365, 0.111],
        [s * 0.108, 0.361 + s * 0.041, -0.423, 0.108],
        [-s * 0.069, 0.393 + s * 0.066, -0.421, 0.004],
      ],
      0.93,
      true,
    )
  }
  sweep(
    hair,
    [
      [-0.315, 0.337, -0.258, 0.045],
      [-0.19, 0.255, -0.361, 0.103],
      [-0.032, 0.208, -0.395, 0.11],
      [0.153, 0.246, -0.379, 0.078],
      [0.273, 0.33, -0.334, 0.01],
    ],
    0.85,
    true,
  )
  sweep(
    dark,
    [
      [0.263, 0.267, -0.264, 0.065],
      [0.145, 0.134, -0.318, 0.089],
      [-0.011, 0.094, -0.346, 0.079],
      [-0.152, 0.13, -0.335, 0.008],
    ],
    0.88,
    true,
  )
  sweep(
    mid,
    [
      [0.318, 0.777, -0.215, 0.023],
      [0.179, 0.806, -0.326, 0.086],
      [0.037, 0.778, -0.37, 0.108],
      [-0.102, 0.724, -0.411, 0.082],
      [-0.22, 0.749, -0.374, 0.054],
      [-0.321, 0.809, -0.309, 0.003],
    ],
    1,
    true,
  )
  sweep(
    dark,
    [
      [-0.263, 0.821, -0.22, 0.034],
      [-0.153, 0.863, -0.306, 0.09],
      [0.04, 0.87, -0.292, 0.081],
      [0.175, 0.892, -0.232, 0.04],
      [0.244, 0.94, -0.157, 0.005],
    ],
    1,
    true,
  )
  sweep(
    dark,
    [
      [0.248, 0.58, -0.338, 0.04],
      [0.128, 0.542, -0.43, 0.065],
      [-0.015, 0.468, -0.468, 0.076],
      [-0.129, 0.467, -0.457, 0.036],
      [-0.223, 0.507, -0.42, 0.003],
    ],
    1,
    true,
  )
  head.traverse((m) => {
    if (m instanceof T.Mesh) {
      m.castShadow = m.material !== materials.get(frame)
      m.receiveShadow = true
    }
  })
  return head
}
