import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

import { wearModel } from './Model'

type Point = [number, number, number]

const box = new RoundedBoxGeometry(1, 1, 1, 2, .22)

function pigment(color: string, roughness = .72) {
  return new THREE.MeshStandardMaterial({ color, roughness })
}

function part(parent: THREE.Group, material: THREE.Material, at: Point, size: Point, geometry: THREE.BufferGeometry) {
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

// Limbs point down their own -Y and the figure faces +Z. The left side is index 1.
export type Rig = {
  hips: THREE.Group, upper: THREE.Group, head: THREE.Group
  arms: { shoulder: THREE.Group, elbow: THREE.Group, hand: THREE.Group }[]
  legs: { thigh: THREE.Group, knee: THREE.Group, ankle: THREE.Group }[]
}

export function makeAvatar(ready: () => void) {
  const root = new THREE.Group()
  const knit = pigment('#181829')
  const scarlet = pigment('#e52521')
  const sole = pigment('#c7a784')
  const screen = new THREE.MeshStandardMaterial({ color: '#437a73', emissive: '#43b8a4', emissiveIntensity: .48 })

  // Joint positions match the skeleton in public/mini-me.glb, with straight limbs.
  const hips = joint(root, [0, .875, 0])
  const upper = joint(hips, [0, 0, 0])
  const head = joint(upper, [0, .577, .024])
  const arms = [-1, 1].map(side => {
    const shoulder = joint(upper, [side * .188, .43, -.03])
    const elbow = joint(shoulder, [0, -.244, 0])
    const hand = joint(elbow, [0, -.2415, 0])
    return { shoulder, elbow, hand }
  })

  const instrument = joint(arms[1].hand, [0, -.075, .05])
  part(instrument, knit, [0, 0, 0], [.106, .148, .032], box)
  part(instrument, screen, [0, .023, .018], [.081, .067, .005], box)
  part(instrument, sole, [0, -.037, .018], [.036, .013, .005], box)

  const thighLength = .37
  const shinLength = .3737
  const ankleHeight = .095
  const legs = [-1, 1].map(side => {
    const thigh = joint(hips, [side * .092, -.04, 0])
    const knee = joint(thigh, [0, -thighLength, 0])
    const ankle = joint(knee, [0, -shinLength, 0])
    return { thigh, knee, ankle }
  })
  const rig: Rig = { hips, upper, head, arms, legs }

  function pose(time: number, lean: number, air: number, crouch: number, stride: number, walking: number,
    reach: number, inspect: number, workshop: number, glance: number) {
    const { lerp } = THREE.MathUtils
    const swing = Math.sin(stride)
    const breath = Math.sin(time * 2.8)
    const gait = walking * (1 - lean) * (1 - air) * (1 - crouch)
    let standingHeight = 0

    legs.forEach(({ thigh, knee, ankle }, index) => {
      const step = (index === 0 ? -1 : 1) * swing
      const lift = Math.max(0, -step) * gait
      const stance = (index === 0 ? -.19 : .19) * workshop
      const thighAngle = stance - .44 * step * gait - .75 * crouch - (.34 + index * .13) * air
      const kneeAngle = .75 * lift + 1.48 * crouch + (.57 - index * .19) * air
      // Leaning, he stands on his left leg and crosses the right one in front.
      const crossed = index === 0 ? lean : 0
      thigh.rotation.x = thighAngle - .3 * crossed
      thigh.rotation.z = .3 * crossed
      knee.rotation.x = kneeAngle + .42 * crossed
      ankle.rotation.y = (index === 0 ? -.12 : .24) * workshop
      ankle.rotation.x = -thigh.rotation.x - knee.rotation.x + .28 * lift + .18 * air + .3 * crossed
      ankle.rotation.z = -.17 * lean - .3 * crossed
      standingHeight = Math.max(standingHeight,
        thighLength * Math.cos(thighAngle) + shinLength * Math.cos(thighAngle + kneeAngle) + ankleHeight + .04)
    })

    hips.position.y = standingHeight
    hips.position.z = -.083 * crouch
    upper.position.y = .008 * breath * (1 - air)
    upper.rotation.x = .26 * crouch + .09 * reach + .085 * gait - .1 * air
    upper.rotation.y = .095 * swing * gait + .08 * inspect
    upper.rotation.z = .07 * swing * gait + .025 * breath * (1 - gait) - .095 * reach
    head.rotation.x = .1 * reach - .15 * workshop * glance - .12 * air + .29 * inspect - .09 * crouch
    head.rotation.y = -.2 * lean + workshop * (.27 + 1.03 * glance) + .085 * Math.sin(time * 1.5) * (1 - inspect)
    head.rotation.z = -.12 * lean - .11 * inspect - .08 * workshop + .026 * breath

    arms.forEach(({ shoulder, elbow, hand }, index) => {
      const side = index === 0 ? -1 : 1
      shoulder.rotation.z = side * (.16 + .26 * air + .31 * crouch - .11 * inspect)
      shoulder.rotation.x = .48 * swing * side * gait - .54 * air - .48 * crouch
        - reach * (index === 0 ? 1.36 : .12) - inspect * (index === 1 ? .68 : .12)
        - .1 * lean + .034 * breath * (1 - gait)
      elbow.rotation.x = -.16 - .3 * lean - .55 * inspect - .32 * reach - .17 * gait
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

  const model = wearModel(root, rig, ready)
  return { root, pose, play, model, rig: { ...rig, bat } }
}
