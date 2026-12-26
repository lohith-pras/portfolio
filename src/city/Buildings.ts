import * as THREE from "three";

const mat = (color: number, metalness = 0.3) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.61 });

export function makeBuildings() {
  const root = new THREE.Group();
  const dark = mat(0x222128);
  const trim = mat(0x444049, 0.55);
  const black = mat(0x131217);
  const concrete = mat(0x434048);
  const warm = mat(0x7b5740);
  const wood = mat(0x7f5638);
  const ivory = mat(0xffdfad, 0.15);
  const silver = mat(0x857d80, 0.75);
  const glass = mat(0x34343f, 0.72);
  const accent = new THREE.MeshBasicMaterial({ color: 0xff843e });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffc17b });
  const dim = new THREE.MeshBasicMaterial({ color: 0xb17b4b });
  const white = new THREE.MeshBasicMaterial({ color: 0xffe6bc });
  const green = mat(0x545027);
  const safety = mat(0xb88d2e);
  const teal = mat(0x28636b, 0.58);
  const tealGlow = new THREE.MeshBasicMaterial({ color: 0x74cbcd });
  const paleStone = mat(0x8c8580, 0.16);
  const blue = mat(0x36516f, 0.38);
  let parent = root;
  function building(x: number, z: number) {
    parent = new THREE.Group();
    parent.position.set(x, 0, z);
    root.add(parent);
  }
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material = dark) =>
    mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const ball = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => {
    const s = mesh(new THREE.SphereGeometry(1, 12, 8), m, x, y, z);
    s.scale.set(w, h, d);
    return s;
  };
  function bar(a: number[], b: number[], r: number, m: THREE.Material = trim) {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const delta = end.clone().sub(start);
    const mid = start.addScaledVector(delta, 0.5);
    const segment = mesh(new THREE.CylinderGeometry(r, r, delta.length(), 7), m, mid.x, mid.y, mid.z);
    segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  }
  function table(x: number, y: number, z: number, w: number, d: number) {
    box(x, y, z, w, 0.12, d, wood);
    for (const dx of [-w / 2 + 0.1, w / 2 - 0.1])
      for (const dz of [-d / 2 + 0.09, d / 2 - 0.09])
        box(x + dx, y - 0.48, z + dz, 0.12, 0.94, 0.12, trim);
  }
  function shelf(x: number, y: number, z: number, w: number) {
    box(x, y + 1, z - 0.32, w, 2.2, 0.13, black);
    for (let level = 0; level < 4; level++) {
      const sy = y + level * 0.65;
      box(x, sy, z, w, 0.09, 0.7, wood);
      for (let i = 0; i < w / 0.37; i++) {
        const h = 0.17 + ((i * 7 + level * 3) % 9) * 0.029;
        box(x - w / 2 + 0.2 + i * 0.36, sy + 0.045 + h / 2, z + (i % 3) * 0.07, 0.16 + (i % 3) * 0.045, h, 0.2, [trim, warm, ivory, black][(level + i) % 4]);
      }
    }
    for (const dx of [-w / 2, w / 2]) box(x + dx, y + 0.99, z, 0.09, 2.1, 0.69, trim);
  }
  function storefront(x: number, y: number, z: number, w: number, h: number, n: number, clear = false, lit = true) {
    if (!clear) {
      box(x, y, z - 0.11, w, h, 0.12, glass);
      for (let i = 0; i < n; i++) {
        const sx = x - w / 2 + w * (i + 0.5) / n;
        const sw = w / n;
        if (lit && i % 7 !== 4) {
          box(sx, y + 0.07, z - 0.036, sw * 0.81, h * 0.76, 0.024, (i % 4 === 1) ? dim : amber);
          box(sx, y - h * 0.22, z + 0.025, sw * 0.87, h * 0.22, 0.045, i % 4 === 1 ? warm : trim);
          box(sx + sw * 0.18, y - h * 0.02, z + 0.009, sw * 0.17, h * 0.23, 0.025, warm);
        }
      }
    }
    for (let i = 0; i <= n; i++) box(x - w / 2 + w * i / n, y, z + 0.04, 0.095, h, 0.17, trim);
    for (const dy of [-h / 2, h / 2]) box(x, y + dy, z, w, 0.11, 0.19, trim);
  }
  function roof(x: number, y: number, z: number, w: number, d: number) {
    box(x, y, z, w, 0.25, d, trim);
    for (const side of [-1, 1]) {
      box(x, y + 0.19, z + side * (d / 2 - 0.07), w, 0.22, 0.14, dark);
      box(x + side * (w / 2 - 0.07), y + 0.19, z, 0.14, 0.22, d, dark);
    }
  }
  function hvac(x: number, y: number, z: number, w: number) {
    box(x, y + 0.33, z, w, 0.55, 1.3, dark);
    box(x, y + 0.63, z, w + 0.1, 0.08, 1.4, trim);
    for (let i = 0; i < 5; i++) box(x, y + 0.12 + i * 0.095, z + 0.66, w - 0.17, 0.025, 0.04, silver);
  }
  function light(x: number, y: number, z: number) {
    box(x, y, z, 0.24, 0.47, 0.13, black);
    box(x, y - 0.05, z + 0.074, 0.12, 0.25, 0.04, amber);
  }

  function grille(x: number, y: number, z: number, w: number, h: number) {
    box(x, y, z, w, h, 0.09, black);
    for (let i = 0; i < 6; i++) {
      box(x, y - h * 0.4 + i * h * 0.16, z + 0.05, w * 0.88, 0.035, 0.065, silver);
    }
  }

  function instrument(x: number, y: number, z: number, w: number) {
    box(x, y, z, w, 0.27, 0.53, trim);
    box(x - w * 0.13, y, z + 0.272, w * 0.51, 0.16, 0.017, black);
    box(x - w * 0.13, y + 0.02, z + 0.284, w * 0.39, 0.036, 0.009, accent);
    for (let i = 0; i < 3; i++) {
      ball(x + w * 0.22 + 0.075 * (i % 2), y - 0.05 + 0.085 * Math.floor(i / 2), z + 0.29, 0.025, 0.025, 0.031, silver);
    }
  }

  building(-15, 10);
  box(0, 0.15, 0, 15.8, 0.3, 8.95, concrete);
  box(0, 2.6, -4.16, 15.65, 4.8, 0.38);
  box(-7.55, 2.5, -0.15, 0.45, 4.5, 8.25);
  box(7.55, 2.5, -0.15, 0.45, 4.5, 8.25);
  for (const x of [-7.38, -4.55, 3.25, 7.42]) {
    box(x, 2.54, 4.11, 0.45, 4.5, 0.5, trim);
    light(x, 3.18, 4.39);
  }
  box(0, 4.85, 3.99, 15.65, 0.55, 0.67, dark);
  box(0, 4.64, 4.34, 15.46, 0.055, 0.04, accent);
  for (let i = 0; i < 3; i++) {
    const x = -5.17 + i * 5.17;
    box(x, 5.05, -0.1, 5.07, 0.21, 8.6, trim);
    box(x - 0.2, 5.43, -0.25, 4.58, 0.13, 7.9, dark).rotation.z = -0.13;
    box(x - 2.44, 5.47, -0.25, 0.065, 0.28, 7.85, dim);
    for (let j = 0; j < 29; j++) {
      box(x - 2.39, 5.49, -4.06 + j * 0.267, 0.09, 0.36, 0.055, trim);
      box(x - 2.17 + (j % 14) * 0.32, 5.73 - (j % 14) * 0.042, (j < 14 ? -2 : 2), 0.025, 0.045, 4.12, black);
    }
    box(x, 4.52, 1.63, 3.8, 0.055, 0.11, white);
  }
  storefront(-5.97, 2.39, 4.1, 2.43, 3.98, 4, true);
  shelf(5.8, 0.6, -1.3, 2.1);
  shelf(-5.85, 0.65, -2.55, 2.55);
  shelf(-2.6, 1.6, -3.57, 2.1);
  table(-0.75, 1.25, -2.35, 6.2, 1.05);
  table(5.35, 1.21, 1.6, 2.6, 1.12);
  for (let i = 0; i < 5; i++) box(-3.46 + i * 0.43, 1.39 + i % 3 * 0.065, -2.22, 0.22, 0.16 + i % 3 * 0.13, 0.21, [trim, warm, ivory][i % 3]);
  box(-0.45, 0.52, 1.85, 4.7, 0.24, 2.07, trim);
  box(-0.45, 0.68, 1.85, 4.5, 0.075, 1.87, concrete);
  for (const x of [-2.23, 1.34]) box(x, 0.685, 1.85, 0.13, 0.08, 1.9, dim);
  const sx = -0.44;
  const sy = 1.22;
  const sz = 1.91;
  for (const x of [sx - 1.1, sx + 1.07]) {
    mesh(new THREE.TorusGeometry(0.49, 0.116, 10, 28), black, x, sy, sz);
    mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 20), silver, x, sy, sz);
    ball(x, sy, sz, 0.145, 0.145, 0.19, silver);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4;
      bar([x, sy, sz + 0.105], [x + Math.cos(a) * 0.34, sy + Math.sin(a) * 0.34, sz + 0.105], 0.029, silver);
    }
  }
  ball(sx - 0.74, sy + 0.48, sz, 0.91, 0.53, 0.37, ivory).rotation.z = -0.11;
  ball(sx - 0.64, sy + 0.98, sz, 0.78, 0.13, 0.32, black).rotation.z = -0.075;
  ball(sx + 0.29, sy + 0.32, sz, 0.66, 0.13, 0.27, ivory);
  ball(sx + 0.38, sy + 0.43, sz, 0.5, 0.057, 0.25, black);
  ball(sx + 0.85, sy + 0.83, sz, 0.27, 0.55, 0.35, ivory).rotation.z = 0.3;
  ball(sx + 1.08, sy + 0.3, sz, 0.53, 0.16, 0.26, ivory).rotation.z = -0.12;
  bar([sx + 1.08, sy, sz + 0.16], [sx + 0.68, sy + 1.53, sz + 0.08], 0.068, silver);
  bar([sx + 0.68, sy + 1.52, sz - 0.34], [sx + 0.68, sy + 1.52, sz + 0.39], 0.064, black);
  ball(sx + 0.81, sy + 1.44, sz, 0.16, 0.19, 0.22, ivory);
  ball(sx + 0.94, sy + 1.45, sz + 0.07, 0.073, 0.116, 0.15, black);
  for (const side of [-1, 1]) {
    bar([sx + 0.69, sy + 1.51, sz + side * 0.32], [sx + 0.64, sy + 1.85, sz + side * 0.44], 0.025, silver);
    ball(sx + 0.64, sy + 1.85, sz + side * 0.44, 0.13, 0.07, 0.1, silver);
  }
  ball(sx - 1.57, sy + 0.63, sz, 0.095, 0.09, 0.2, dim);

  // The service equipment sits beside the main display platform.
  for (const x of [-6.8, 6.7]) {
    for (let i = 0; i < 15; i++)
      box(x + (x < 0 ? -0.83 : 0.94), 2.51, -3.85 + i * 0.55, 0.075, 4.35, 0.065, trim);
  }
  box(4.9, 0.83, 0.63, 1.18, 0.98, 0.68, warm);
  box(4.9, 1.36, 0.63, 1.24, 0.08, 0.74, black);
  for (let i = 0; i < 5; i++) {
    box(4.9, 0.47 + i * 0.17, 0.98, 1.12, 0.145, 0.04, trim);
    box(4.9, 0.50 + i * 0.17, 1.01, 0.72, 0.027, 0.041, silver);
  }
  for (const x of [4.44, 5.36])
    ball(x, 0.32, 0.85, 0.10, 0.12, 0.10, black);

  for (let i = 0; i < 3; i++) {
    mesh(new THREE.TorusGeometry(0.37, 0.095, 8, 18), black, -6.2 + i * 0.67, 0.78, -0.5);
  }
  box(5.22, 1.32, 1.67, 0.42, 0.19, 0.45, silver);
  box(5.22, 1.46, 1.67, 0.36, 0.13, 0.36, trim);
  for (let i = 0; i < 4; i++) {
    bar([-2.6 + i * 0.32, 1.32, -2.58], [-2.39 + i * 0.32, 1.32, -2.43], 0.023, silver);
  }
  for (const x of [-6.75, 6.85]) {
    bar([x, 3.78, -3.92], [x, 3.78, 3.7], 0.076, trim);
    bar([x, 3.78, 3.7], [x, 0.6, 3.7], 0.076, trim);
    for (let i = 0; i < 4; i++) {
      box(x, 3.78, -3 + i * 1.9, 0.21, 0.21, 0.09, silver);
    }
  }
  // A drain grate runs along the entrance floor.
  box(0.4, 0.309, 3.95, 5.4, 0.02, 0.22, black);
  for (let i = 0; i < 24; i++) box(-2.18 + i * 0.225, 0.322, 3.95, 0.041, 0.012, 0.19, trim);

  // Raised steel shutters and protected columns frame the working service bay.
  box(-0.67, 4.18, 4.13, 7.25, 0.69, 0.39, trim);
  for (let row = 0; row < 6; row++) {
    box(-0.67, 3.90 + row * 0.103, 4.35, 7.16, 0.095, 0.035, silver);
    box(-0.67, 3.95 + row * 0.103, 4.38, 7.16, 0.014, 0.027, black);
  }
  for (const x of [-4.25, 2.96]) {
    box(x, 2.41, 4.12, 0.11, 3.65, 0.12, silver);
    box(x, 0.93, 4.18, 0.22, 1.18, 0.25, safety);
    for (let i = 0; i < 3; i++) box(x, 0.66 + i * 0.31, 4.315, 0.26, 0.12, 0.025, black).rotation.z = 0.27;
  }
  for (const x of [-3.45, 2.54]) {
    box(x, 0.316, 1.81, 0.073, 0.021, 3.4, safety);
    for (const z of [0.13, 3.49]) box(x, 0.322, z, 0.64, 0.021, 0.075, safety);
  }
  // Side-facing sectional metal panels and high bay equipment.
  for (let i = 0; i < 6; i++) {
    box(7.79, 1.06 + i * 0.53, -0.48, 0.07, 0.47, 3.9, trim);
  }
  box(7.835, 4.30, -0.48, 0.08, 0.11, 3.95, safety);
  box(-5.51, 2.34, -1.91, 0.83, 0.61, 0.17, safety);
  for (let i = 0; i < 5; i++)
    bar([-5.8 + i * 0.14, 2.15, -1.79], [-5.76 + i * 0.14, 2.52, -1.79], 0.023, black);

  building(-15, -10);
  box(0, 0.16, 0, 15.9, 0.32, 9.96, concrete);
  box(0, 3.8, -4.77, 15.8, 7.1, 0.39);
  for (const x of [-7.6, 7.6]) {
    box(x, 3.8, 0, 0.45, 7.05, 9.7);
    for (let i = 0; i < 32; i++) box(x * 1.033, 3.8, -4.6 + i * 0.295, 0.09, 6.85, 0.075, trim);
  }
  box(0, 3.7, 0, 15.5, 0.33, 9.56, trim);
  roof(0, 7.36, 0, 15.97, 9.97);
  for (const x of [-7.49, 2.62, 7.47]) {
    box(x, 3.71, 4.64, 0.53, 7, 0.58);
    light(x, 2.52, 4.91);
  }
  storefront(-2.5, 1.91, 4.67, 9.35, 3.04, 1, true);
  storefront(-2.5, 5.46, 4.67, 9.35, 3.04, 9, true);
  storefront(5.03, 5.45, 4.67, 4.31, 3.04, 6);
  storefront(5.04, 1.92, 4.67, 4.32, 3.04, 5);
  for (const y of [0.36, 3.86]) {
    shelf(-5.58, y + 0.13, 0.9, 2.39);
    shelf(0.41, y + 0.13, 0.38, 2.9);
    table(-2.9, y + 0.99, 2.57, 5.82, 0.97);
    for (const x of [-4.9, -2.95, -1, 1.05]) {
      box(x, y + 2.84, 2.14, 1.37, 0.06, 0.11, amber);
      box(x, y + 0.39, 3.67, 0.49, 0.12, 0.49, trim);
      bar([x, y + 0.08, 3.67], [x, y + 0.35, 3.67], 0.065, trim);
    }
  }
  box(-2.55, 5.67, 4.15, 4.4, 1.53, 0.14, black);
  const amplitude = (i: number) => 0.04 * Math.cos(i * 7) + 0.46 * Math.exp(-((i - 26) ** 2) / 1.2) + 0.2 * Math.exp(-((i - 10) ** 2) / 2);
  for (let i = 0; i < 40; i++) {
    const x = -4.63 + i * 0.103;
    bar([x, 5.49 + amplitude(i), 4.24], [x + 0.103, 5.49 + amplitude(i + 1), 4.24], 0.014, accent);
  }
  for (let i = 0; i < 9; i++) box(-4.46 + i * 0.47, 5.67, 4.22, 0.009, 1.25, 0.008, trim);
  hvac(-5.1, 7.49, -1.37, 2.25);
  hvac(-2.3, 7.49, -1.52, 1.71);
  box(3, 7.6, 0, 2, 0.23, 2, trim);
  bar([3, 7.7, 0], [3, 8.81, 0], 0.2, silver);
  const aim = new THREE.Vector3(0.39, 0.66, 0.57).normalize();
  const center = new THREE.Vector3(3, 9.04, 0);
  const dish = new THREE.Group();
  dish.position.copy(center);
  dish.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim);
  parent.add(dish);
  const lab = parent;
  parent = dish;
  const profile = Array.from({ length: 13 }, (_, i) => new THREE.Vector2(i / 6, (i / 6) ** 2 * 0.17));
  const receiver = mat(0x6d6367, 0.7);
  receiver.side = THREE.DoubleSide;
  mesh(new THREE.LatheGeometry(profile, 44), receiver, 0, 0, 0);
  mesh(new THREE.TorusGeometry(2, 0.037, 8, 48), silver, 0, 0.68, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    bar([Math.cos(a) * 1.83, 0.6, Math.sin(a) * 1.83], [0, 1.24, 0], 0.023, silver);
  }
  ball(0, 1.26, 0, 0.085, 0.095, 0.085, accent);
  parent = lab;

  // Communication rack, bench equipment and roof service piping.
  for (const x of [-6.7, 1.62]) {
    box(x, 1.66, -1.6, 0.83, 2.2, 0.74, black);
    for (let i = 0; i < 6; i++) {
      const y = 0.78 + i * 0.31;
      box(x, y, -1.21, 0.72, 0.25, 0.065, trim);
      box(x - 0.13, y, -1.168, 0.31, 0.062, 0.01, black);
      box(x + 0.24, y + 0.048, -1.167, 0.052, 0.038, 0.012, i % 3 === 0 ? accent : amber);
    }
  }
  for (const y of [1.54, 5.04]) {
    for (const x of [-4.91, -2.82, -0.77]) instrument(x, y, 2.43, 0.71);
  }
  for (const x of [-5.1, -2.3]) {
    bar([x, 7.55, -2], [x, 7.55, -3.32], 0.072, silver);
  }
  bar([-6.27, 7.55, -3.32], [1.55, 7.55, -3.32], 0.075, trim);
  for (const x of [-6.4, 6.23]) grille(x, 6.97, 4.87, 0.86, 0.27);
  for (const x of [1.6, 4.4]) {
    bar([x, 7.71, 0.9], [3, 8.66, 0], 0.06, trim);
  }
  box(4.88, 7.61, 0.4, 1.06, 0.24, 0.85, dark);
  grille(4.88, 7.62, 0.84, 0.91, 0.18);

  // RF laboratory: blue-green anodized aluminum framing and antenna equipment.
  for (const y of [0.41, 3.72, 7.18]) {
    box(0, y, 4.91, 15.45, 0.12, 0.10, teal);
  }
  for (const x of [-7.24, 2.92, 7.23])
    box(x, 3.77, 4.88, 0.09, 6.7, 0.095, teal);
  for (const y of [2.84, 6.28])
    box(5.08, y, 4.805, 4.14, 0.036, 0.035, tealGlow);
  for (const x of [-6.7, 1.62]) {
    box(x - 0.42, 1.67, -1.17, 0.09, 2.2, 0.075, teal);
    box(x + 0.42, 1.67, -1.17, 0.09, 2.2, 0.075, teal);
  }
  // Yagi-style antenna array set back from the satellite dish.
  box(-1.1, 7.58, 2.89, 1.03, 0.27, 0.95, teal);
  bar([-1.1, 7.70, 2.89], [-1.1, 9.63, 2.89], 0.048, silver);
  bar([-2.35, 9.46, 2.89], [0.15, 9.46, 2.89], 0.04, silver);
  for (let i = 0; i < 6; i++) {
    const x = -2.24 + i * 0.44;
    const half = 0.62 - i * 0.055;
    bar([x, 9.46, 2.89 - half], [x, 9.46, 2.89 + half], 0.021, silver);
  }
  for (const x of [5.63, 6.64]) {
    box(x, 7.69, -3.24, 0.67, 0.43, 0.86, teal);
    bar([x, 7.91, -3.24], [x, 8.85, -3.24], 0.030, silver);
  }

  building(12, -9);
  box(0, 0.18, 0, 19.9, 0.36, 11.95, concrete);
  const low = -3.55;
  box(low, 3.93, -5.44, 12.7, 7.6, 0.45);
  box(-9.66, 3.94, -0.1, 0.45, 7.6, 10.8);
  box(low, 3.79, -0.11, 12.9, 0.37, 11.04);
  roof(low, 7.9, -0.12, 12.84, 11.52);
  box(low, 7.51, 5.57, 12.7, 0.51, 0.47);
  storefront(low, 5.73, 5.53, 12.43, 2.92, 16, false, false);
  storefront(low, 1.97, 5.55, 12.43, 3.02, 1, true);
  for (const x of [-9.68, -6.64, 2.65]) {
    box(x, 2, 5.52, 0.24, 3.2, 0.37, trim);
    light(x, 2.59, 5.75);
  }
  for (let i = 0; i < 3; i++) {
    hvac(-7.48 + i * 3.42, 8.01, -1.69, 2.37);
    box(-7.35 + i * 3.54, 3.49, 2.65, 2.53, 0.06, 0.14, white);
    table(-7.55 + i * 3.44, 1.33, -1.46, 2.1, 1.09);
  }
  shelf(-7.59, 0.73, -4.43, 2.9);
  shelf(0.44, 0.73, -4.43, 3.1);
  const towerX = 6.41;
  const towerZ = -0.78;
  box(towerX, 8.04, towerZ, 6.8, 15.64, 8.4, black);
  for (let level = 0; level < 6; level++) {
    const y = 3.04 + level * 2.1;
    storefront(towerX, y, 3.49, 6.49, 1.39, 7, false, false);
    const wallIndex = parent.children.length;
    storefront(0, y, 0, 8.31, 1.39, 10, false, false);
    const side = new THREE.Group();
    for (const m of parent.children.slice(wallIndex)) side.add(m);
    side.rotation.y = Math.PI / 2;
    side.position.set(9.85, 0, towerZ);
    parent.add(side);
  }
  storefront(towerX - 0.7, 1.0, 3.53, 2.73, 1.65, 4, false, false);
  for (let i = 0; i < 12; i++) {
    const z = towerZ - 4.1 + i * 0.735;
    box(9.88, 8.12, z, 0.23, 15.53, 0.138, trim);
    box(2.99, 8.12, z, 0.22, 15.56, 0.13, trim);
  }
  for (let i = 0; i < 12; i++) {
    const x = towerX - 3.29 + i * 0.596;
    box(x, 8.12, -5.01, 0.14, 15.5, 0.25, trim);
    box(x, 8.12, 3.54, 0.129, 15.5, i < 4 || i > 9 ? 0.49 : 0.29, trim);
  }
  roof(towerX, 15.9, towerZ, 7.1, 8.8);
  roof(towerX, 16.19, towerZ, 6.69, 8.39);
  hvac(towerX - 1.23, 16.32, -1.42, 2.09);
  hvac(towerX + 1.23, 16.32, -1.55, 1.69);
  bar([towerX, 16.34, -1.76], [towerX, 19, -1.76], 0.036, silver);
  bar([towerX - 0.51, 17.55, -1.76], [towerX + 0.51, 17.55, -1.76], 0.025, silver);
  ball(towerX, 19, -1.76, 0.092, 0.093, 0.092, accent);
  for (const x of [-7, 6.9]) {
    box(x, 0.47, 5.79, 2.42, 0.28, 0.39, trim);
    for (let i = 0; i < 10; i++)
      ball(x - 1.03 + i * 0.224, 0.62 + i % 3 * 0.055, 5.78, 0.17, 0.13 + i % 3 * 0.025, 0.16, green);
  }
  // The research lab has floor service channels, wheeled diagnostic equipment,
  // and a tightly packed row of engineering workstations behind the display.
  for (const z of [-0.58, 4.64]) {
    box(-3.6, 0.367, z, 7.25, 0.015, 0.14, black);
    for (let i = 0; i < 24; i++) box(-7.08 + i * 0.302, 0.377, z, 0.035, 0.012, 0.12, trim);
  }
  for (const x of [-7.54, -4.1, -0.67]) {
    box(x, 1.73, -1.75, 0.89, 0.58, 0.12, black);
    box(x, 1.75, -1.68, 0.79, 0.46, 0.018, glass);
    box(x, 1.83, -1.665, 0.55, 0.031, 0.010, accent);
    box(x, 1.44, -1.76, 0.13, 0.16, 0.17, silver);
    box(x, 1.405, -1.32, 0.47, 0.026, 0.19, black);
    instrument(x + 0.68, 1.52, -1.71, 0.48);
  }
  for (const x of [-8.8, 1.6]) {
    box(x, 0.85, 2.2, 0.7, 0.79, 0.64, trim);
    box(x, 1.32, 2.17, 0.66, 0.13, 0.53, black);
    box(x, 1.4, 2.14, 0.47, 0.022, 0.31, glass);
    for (const dx of [-0.24, 0.24]) ball(x + dx, 0.42, 2.45, 0.083, 0.092, 0.065, black);
  }
  for (let i = 0; i < 3; i++) {
    bar([-8.35 + i * 3.42, 8.08, -2.36], [-8.35 + i * 3.42, 8.08, -3.64], 0.069, silver);
  }
  bar([-9.12, 8.08, -3.64], [0.58, 8.08, -3.64], 0.073, trim);
  for (const y of [4.6, 8.8, 13]) {
    box(9.88, y, towerZ, 0.09, 0.09, 8.17, silver);
    box(towerX, y, 3.67, 6.57, 0.09, 0.09, silver);
  }
  // Campus building: limestone-colored pilotis, deep navy weather strips,
  // and a horizontal sunshade separating the office floors from the research hall.
  for (const x of [-9.39, 2.43]) {
    box(x, 1.99, 5.07, 0.43, 3.26, 0.43, paleStone);
    box(x, 0.48, 5.07, 0.53, 0.25, 0.53, blue);
  }
  box(low, 3.86, 5.71, 12.45, 0.22, 0.50, paleStone);
  box(low, 4.06, 5.77, 12.45, 0.095, 0.34, blue);
  box(low, 7.43, 5.77, 12.45, 0.24, 0.36, paleStone);
  for (let i = 0; i < 9; i++) {
    const x = -9.2 + i * 1.43;
    box(x, 5.82, 5.73, 0.13, 2.9, 0.35, paleStone);
  }
  for (const y of [4.06, 8.29, 12.5, 15.81]) {
    box(towerX, y, 3.76, 6.6, 0.13, 0.095, blue);
  }
  box(towerX, 1.95, 3.61, 2.62, 0.16, 0.49, paleStone);
  return root;
}
