import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

import { makeMiniHead } from './MiniModel'
import { batch } from './Streets'

type Point = [number, number, number]

const ball = new THREE.SphereGeometry(1, 16, 12)
const box = new RoundedBoxGeometry(1, 1, 1, 2, .22)
const vector = (point: Point) => new THREE.Vector3(...point)

function pigment(color: string, roughness = .72) {
  return new THREE.MeshStandardMaterial({ color, roughness })
}

function part(parent: THREE.Group, material: THREE.Material, at: Point, size: Point, geometry: THREE.BufferGeometry = ball) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.scale.set(...size)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

function joint(parent: THREE.Group, at: Point) {
  const group = new THREE.Group()
  group.position.set(...at)
  parent.add(group)
  return group
}

function seam(parent: THREE.Group, material: THREE.Material, points: Point[], radius: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(vector))
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius, 7, false), material)
  parent.add(mesh)
  return mesh
}

export function makeAvatar() {
  const root = new THREE.Group()
  const skin = pigment('#b9693d')
  const cotton = pigment('#24243c')
  const knit = pigment('#181829')
  const denim = pigment('#302a2b')
  const denimSeam = pigment('#403738')
  const scarlet = pigment('#e52521')
  const gold = pigment('#ffb416')
  const sole = pigment('#c7a784')
  const laces = pigment('#fff4dc')
  const sneaker = pigment('#ffe5bd')
  const screen = new THREE.MeshStandardMaterial({ color: '#437a73', emissive: '#43b8a4', emissiveIntensity: .48 })

  const hips = joint(root, [0, .765, 0])
  const upper = joint(hips, [0, 0, 0])
  part(hips, denim, [0, .021, 0], [.208, .142, .144])
  part(upper, cotton, [0, .252, 0], [.389, .47, .301], box)
  part(upper, knit, [0, .029, 0], [.365, .061, .287], box)
  part(upper, knit, [0, .479, 0], [.118, .023, .105])
  part(upper, skin, [0, .516, .008], [.078, .102, .081])

  const head = joint(upper, [0, .56, .012])
  // The eyes and brows stay loose from the rest of the head, so that they can move.
  const model = makeMiniHead(true)
  const eyes = model.children.filter(({ name }) => name === 'eye')
  const brows = model.children.filter(({ name }) => name === 'brow')
  model.remove(...eyes, ...brows)
  const skull = batch(model)
  skull.scale.setScalar(.51)
  head.add(skull)
  const lids = eyes.map(eye => {
    const { x, y, z } = eye.position
    eye.position.set(0, 0, 0)
    const lid = batch(new THREE.Group().add(eye))
    lid.position.set(x, y, z)
    return lid
  })
  skull.add(...lids, ...brows)

  /** `shut` closes the eyes from 0 to 1. `brow` runs from worried (-1) to raised (1). */
  function face(shut: number, brow: number) {
    for (const lid of lids) lid.scale.y = 1 - .93 * shut
    brows.forEach((mesh, index) => {
      mesh.position.y = .028 * brow - .022 * shut
      mesh.rotation.z = (index ? 1 : -1) * .07 * Math.min(0, brow)
    })
  }

  const arms = [-1, 1].map(side => {
    const shoulder = joint(upper, [side * .202, .405, .002])
    const elbow = joint(shoulder, [0, -.236, .004])
    part(shoulder, cotton, [0, -.088, 0], [.159, .308, .18], box)
    part(elbow, cotton, [0, -.078, 0], [.149, .245, .166], box)
    part(elbow, knit, [0, -.203, 0], [.143, .047, .149], box)
    for (const [i, stripe] of [scarlet, gold].entries()) {
      const z = (i - .5) * .043
      seam(shoulder, stripe, [[side*.034,.057,z],[side*.077,.016,z],[side*.077,-.22,z]], .016)
      seam(elbow, stripe, [[side*.071,.014,z],[side*.071,-.09,z],[side*.068,-.18,z]], .016)
    }
    const hand = joint(elbow, [0, -.228, .007])
    part(hand, skin, [0, -.037, 0], [.057, .071, .047])
    part(hand, skin, [-side * .037, -.013, .025], [.029, .045, .025]).rotation.z = side * .35
    return { shoulder, elbow, hand }
  })

  const instrument = joint(arms[1].hand, [0, -.049, .046])
  part(instrument, knit, [0, 0, 0], [.106, .148, .032], box)
  part(instrument, screen, [0, .023, .018], [.081, .067, .005], box)
  part(instrument, sole, [0, -.037, .018], [.036, .013, .005], box)

  const thighLength = .34
  const shinLength = .32
  const ankleHeight = .105
  const legs = [-1, 1].map(side => {
    const thigh = joint(hips, [side * .106, 0, 0])
    part(thigh, denim, [0, -.153, 0], [.207, .414, .241], box)
    const knee = joint(thigh, [0, -thighLength, 0])
    part(knee, denim, [0, -.139, 0], [.19, .387, .212], box)
    part(knee, denimSeam, [0, -.288, 0], [.091, .038, .097])
    seam(thigh, denimSeam, [[side * .101, -.036, .033], [side * .107, -.128, .026], [side * .092, -.235, .02]], .005)
    const ankle = joint(knee, [0, -shinLength, 0])
    part(ankle, sneaker, [0, -.026, .067], [.103, .082, .18])
    part(ankle, sneaker, [0, .008, -.008], [.184, .132, .18], box)
    part(ankle, sneaker, [0, -.074, .073], [.207, .043, .347], box)
    part(ankle, sole, [0, -.097, .073], [.208, .016, .349], box)
    part(ankle, sole, [side * .092, -.019, .068], [.017, .047, .093], box).rotation.x = -.23
    for (let row = 0; row < 3; row++) {
      part(ankle, laces, [0, .06 - row * .006, .078 + row * .032], [.102, .012, .016], box).rotation.y = (row - 1) * .13
    }
    return { thigh, knee, ankle }
  })

  function pose(time: number, seat: number, air: number, crouch: number, stride: number, walking: number,
    reach: number, inspect: number, workshop: number, glance: number) {
    const { lerp } = THREE.MathUtils
    const swing = Math.sin(stride)
    const breath = Math.sin(time * 2.8)
    const gait = walking * (1 - seat) * (1 - air) * (1 - crouch)
    let standingHeight = 0

    legs.forEach(({ thigh, knee, ankle }, index) => {
      const step = (index === 0 ? -1 : 1) * swing
      const lift = Math.max(0, -step) * gait
      const stance = (index === 0 ? -.19 : .19) * workshop
      const thighAngle = stance - .44 * step * gait - .75 * crouch - (.34 + index * .13) * air
      const kneeAngle = .75 * lift + 1.48 * crouch + (.57 - index * .19) * air
      thigh.rotation.x = lerp(thighAngle, -1.47 + .04 * Math.sin(time * 2 + index), seat)
      knee.rotation.x = lerp(kneeAngle, 1.54, seat)
      ankle.rotation.y = (index === 0 ? -.12 : .24) * workshop
      ankle.rotation.x = -thigh.rotation.x - knee.rotation.x + .28 * lift + .18 * air + .13 * seat
      standingHeight = Math.max(standingHeight,
        thighLength * Math.cos(thighAngle) + shinLength * Math.cos(thighAngle + kneeAngle) + ankleHeight)
    })

    hips.position.y = lerp(standingHeight, .119, seat)
    hips.position.z = -.083 * crouch
    upper.position.y = .008 * breath * (1 - air)
    upper.rotation.x = .26 * crouch + .09 * reach + .085 * gait - .1 * air
    upper.rotation.y = .095 * swing * gait + .08 * inspect
    upper.rotation.z = .07 * swing * gait + .025 * breath * (1 - gait) - .095 * reach
    head.rotation.x = .1 * reach - .15 * workshop * glance - .12 * air + .29 * inspect - .09 * crouch
    head.rotation.y = -.35 * seat + workshop * (.27 + 1.03 * glance) + .085 * Math.sin(time * 1.5) * (1 - inspect)
    head.rotation.z = -.11 * inspect - .08 * workshop + .026 * breath

    arms.forEach(({ shoulder, elbow, hand }, index) => {
      const side = index === 0 ? -1 : 1
      shoulder.rotation.z = side * (.16 + .26 * air + .31 * crouch - .11 * inspect)
      shoulder.rotation.x = .48 * swing * side * gait - .54 * air - .48 * crouch
        - reach * (index === 0 ? 1.36 : .12) - inspect * (index === 1 ? .68 : .12)
        - .32 * seat + .034 * breath * (1 - gait)
      elbow.rotation.x = -.16 - .35 * seat - .55 * inspect - .32 * reach - .17 * gait
      if (index === 0) {
        shoulder.rotation.y = -.27 * workshop
      } else {
        shoulder.rotation.x = lerp(shoulder.rotation.x, .36, workshop)
        shoulder.rotation.z = lerp(shoulder.rotation.z, -.082, workshop)
        elbow.rotation.x = lerp(elbow.rotation.x, -1.24, workshop)
      }
      hand.rotation.x = .27 * inspect
      if (index === 1) hand.scale.y = 1 - .65 * workshop
      hand.rotation.y = -.32 * inspect * side
    })
    instrument.visible = inspect > .04
    instrument.scale.setScalar(inspect)
  }

  // A bat for the home studio. Side-on stance: lift is the backswing, swing the follow-through.
  const willow = pigment('#d9b77f')
  const bat = joint(arms[1].hand, [0, -.05, .03])
  part(bat, scarlet, [0, .05, 0], [.045, .24, .045], box)
  part(bat, willow, [0, -.34, 0], [.13, .56, .055], box)
  bat.visible = false
  function play(on: boolean, swing: number) {
    bat.visible = on
    if (!on) return
    const { lerp } = THREE.MathUtils
    arms.forEach(({ shoulder, elbow, hand }, index) => {
      const side = index === 0 ? -1 : 1
      shoulder.rotation.set(lerp(-.62, -1.75, swing), 0, side * lerp(-.2, -.38, swing))
      elbow.rotation.x = lerp(-.55, -.2, swing)
      hand.rotation.set(0, 0, 0)
    })
    bat.rotation.x = lerp(.95, -1.3, swing)
    upper.rotation.x = .2
    upper.rotation.y = lerp(-.35, .5, swing)
    head.rotation.x = .02
  }

  return { root, pose, play, face, rig: { hips, upper, head, arms, legs, bat } }
}
