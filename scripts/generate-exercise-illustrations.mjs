import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const artDir = path.join(root, 'public/images/exercises')

const standing = {
  head: [60, 18], shL: [45, 43], shR: [75, 43], hipL: [52, 90], hipR: [68, 90],
  elL: [34, 61], handL: [30, 88], elR: [86, 61], handR: [90, 88],
  knL: [50, 128], footL: [47, 174], knR: [70, 128], footR: [73, 174],
}
const seated = {
  head: [58, 18], shL: [45, 43], shR: [73, 43], hipL: [48, 91], hipR: [67, 91],
  elL: [35, 65], handL: [40, 96], elR: [82, 65], handR: [78, 96],
  knL: [58, 104], footL: [58, 162], knR: [80, 104], footR: [80, 162],
}
const squat = { ...standing, elL: [36, 65], handL: [42, 71], elR: [84, 65], handR: [78, 71], knL: [38, 127], footL: [45, 174], knR: [82, 127], footR: [73, 174] }
const wideSquat = { ...standing, elL: [36, 65], handL: [42, 71], elR: [84, 65], handR: [78, 71], knL: [25, 128], footL: [15, 174], knR: [95, 128], footR: [105, 174] }
const kneelift = { ...standing, elL: [37, 62], handL: [40, 90], elR: [83, 62], handR: [80, 90], knR: [88, 111], footR: [100, 131] }
const raisedKneeCross = { ...standing, elL: [38, 62], handL: [76, 104], elR: [91, 62], handR: [100, 83], knR: [82, 111], footR: [92, 133] }
const jacks = { ...standing, elL: [30, 22], handL: [31, 3], elR: [90, 22], handR: [89, 3], knL: [31, 127], footL: [16, 174], knR: [89, 127], footR: [104, 174] }
const frontJacks = { ...standing, elL: [31, 22], handL: [32, 3], elR: [89, 22], handR: [88, 3], knL: [47, 126], footL: [40, 174], knR: [82, 125], footR: [97, 157] }
const wallPush = { head: [64, 23], shL: [58, 47], shR: [72, 47], hipL: [50, 94], hipR: [64, 94], elL: [100, 59], handL: [126, 57], elR: [102, 68], handR: [126, 69], knL: [34, 132], footL: [17, 174], knR: [47, 132], footR: [30, 174] }
const wallPushBent = { ...wallPush, head: [83, 32], shL: [73, 52], shR: [86, 52], hipL: [53, 94], hipR: [67, 94] }
const bridge = { head: [18, 135], shL: [38, 127], shR: [51, 127], hipL: [73, 127], hipR: [87, 127], elL: [32, 147], handL: [52, 151], elR: [54, 147], handR: [68, 151], knL: [103, 101], footL: [123, 128], knR: [113, 101], footR: [135, 128] }
const bridgeUp = { ...bridge, hipL: [70, 92], hipR: [84, 92], knL: [103, 100], knR: [113, 100] }
const birdDog = { head: [21, 62], shL: [48, 80], shR: [64, 80], hipL: [88, 80], hipR: [103, 80], elL: [47, 105], handL: [48, 130], elR: [65, 105], handR: [65, 130], knL: [88, 106], footL: [88, 130], knR: [103, 106], footR: [103, 130] }
const birdDogExtend = { ...birdDog, elL: [28, 63], handL: [7, 57], knR: [121, 90], footR: [139, 87] }
const hinge = { ...standing, head: [92, 47], shL: [78, 61], shR: [96, 64], hipL: [53, 91], hipR: [68, 91], elL: [63, 78], handL: [56, 101], elR: [111, 82], handR: [120, 105], knL: [48, 130], footL: [47, 174], knR: [69, 130], footR: [73, 174] }
const wallAngelLow = { ...standing, elL: [39, 47], handL: [28, 59], elR: [81, 47], handR: [92, 59] }
const wallAngelHigh = { ...standing, elL: [43, 20], handL: [44, 1], elR: [77, 20], handR: [76, 1] }
const sideLegLift = { ...standing, knR: [92, 122], footR: [112, 118] }
const sideCrunch = { ...standing, head: [49, 25], shL: [39, 46], shR: [65, 50], elL: [29, 66], handL: [27, 93], elR: [88, 65], handR: [97, 89] }
const sideCrunchEnd = { ...sideCrunch, head: [58, 30], shL: [49, 50], shR: [75, 48], elL: [42, 71], handL: [36, 91], knL: [38, 121], footL: [44, 170] }
const armsDown = { ...standing, elL: [34, 64], handL: [31, 91], elR: [86, 64], handR: [89, 91] }
const armsOut = { ...standing, elL: [31, 43], handL: [17, 43], elR: [89, 43], handR: [103, 43] }
const bicepsTense = { ...standing, elL: [36, 69], handL: [57, 57], elR: [84, 69], handR: [62, 58] }
const seatedExtendedOne = { ...seated, knL: [40, 104], footL: [20, 104] }
const seatedKneesUp = { ...seated, knL: [43, 104], footL: [42, 127], knR: [83, 104], footR: [83, 127], handL: [43, 101], handR: [79, 101] }
const seatedBothStraight = { ...seated, knL: [43, 112], footL: [28, 126], knR: [82, 112], footR: [98, 126] }
const seatedOneStraight = { ...seated, knL: [43, 117], footL: [25, 117] }
const deadBug = { head: [19, 136], shL: [37, 128], shR: [52, 128], hipL: [75, 128], hipR: [90, 128], elL: [31, 111], handL: [24, 91], elR: [57, 111], handR: [66, 94], knL: [74, 96], footL: [91, 100], knR: [93, 96], footR: [110, 100] }
const deadBugExtend = { ...deadBug, elL: [21, 87], handL: [14, 68], knR: [113, 117], footR: [132, 151] }
const skater = { ...standing, head: [50, 32], shL: [47, 51], shR: [72, 47], hipL: [53, 93], hipR: [68, 91], elL: [30, 67], handL: [21, 87], elR: [91, 55], handR: [105, 45], knL: [38, 123], footL: [32, 167], knR: [97, 111], footR: [116, 133] }
const underKnee = { ...standing, elL: [43, 72], handL: [73, 108], elR: [77, 72], handR: [91, 108], knR: [81, 110], footR: [91, 132] }
const sideKnee = { ...standing, knR: [97, 111], footR: [100, 132] }
const kneePress = { ...standing, elL: [35, 61], handL: [33, 89], elR: [81, 61], handR: [86, 109], knR: [82, 116], footR: [88, 138] }
const wideTouch = { ...wideSquat, elL: [36, 78], handL: [39, 115], elR: [84, 78], handR: [81, 115] }
const squatTouch = { ...squat, handL: [44, 119], handR: [76, 119] }

const illustrations = {
  squat: { a: standing, b: squat, scene: 'floor' },
  'wall-push-up': { a: wallPush, b: wallPushBent, scene: 'wall' },
  'glute-bridge': { a: bridge, b: bridgeUp, scene: 'mat' },
  'bird-dog': { a: birdDog, b: birdDogExtend, scene: 'mat' },
  'knee-cross-touch': { a: standing, b: raisedKneeCross, scene: 'floor' },
  'calf-raise': { a: standing, b: { ...standing, footL: [47, 165], footR: [73, 165] }, scene: 'floor' },
  'hip-hinge': { a: standing, b: hinge, scene: 'floor' },
  'wall-angels': { a: wallAngelLow, b: wallAngelHigh, scene: 'wall-back' },
  'standing-side-leg-raise': { a: standing, b: sideLegLift, scene: 'floor' },
  'dead-bug': { a: deadBug, b: deadBugExtend, scene: 'mat' },
  'standing-side-crunch': { a: standing, b: sideCrunchEnd, scene: 'floor' },
  'biceps-isometric': { a: standing, b: bicepsTense, scene: 'floor' },
  'seated-leg-extension': { a: seated, b: seatedExtendedOne, scene: 'chair' },
  'seated-knee-raise': { a: seated, b: seatedKneesUp, scene: 'chair' },
  'wide-squat': { a: { ...standing, knL: [25, 128], footL: [15, 174], knR: [95, 128], footR: [105, 174] }, b: wideSquat, scene: 'floor' },
  'lateral-arm-raise': { a: armsDown, b: armsOut, scene: 'floor' },
  'jumping-jacks': { a: standing, b: jacks, scene: 'floor' },
  'front-jacks': { a: standing, b: frontJacks, scene: 'floor' },
  'squat-touches': { a: standing, b: squatTouch, scene: 'floor' },
  'high-knees': { a: standing, b: kneelift, scene: 'floor' },
  'alternate-knee-raises': { a: standing, b: kneelift, scene: 'floor' },
  'speed-skaters': { a: standing, b: skater, scene: 'floor' },
  'seated-straight-leg-raise': { a: seated, b: seatedBothStraight, scene: 'chair' },
  'seated-alternating-leg-moves': { a: seated, b: seatedOneStraight, scene: 'chair' },
  'under-knee-clap': { a: standing, b: underKnee, scene: 'floor' },
  'side-knee-raise': { a: standing, b: sideKnee, scene: 'floor' },
  'knee-raise-hand-press': { a: standing, b: kneePress, scene: 'floor' },
}

function point(p) { return p[0] + ',' + p[1] }
function limb(from, to, inner, width, outerWidth) {
  return '<path d="M' + point(from) + 'L' + point(to) + '" fill="none" stroke="#263b32" stroke-width="' + outerWidth + '" stroke-linecap="round"/>' +
    '<path d="M' + point(from) + 'L' + point(to) + '" fill="none" stroke="' + inner + '" stroke-width="' + width + '" stroke-linecap="round"/>'
}
function person(pose) {
  const head = pose.head
  const torso = 'M' + point(pose.shL) + ' Q60,35 ' + point(pose.shR) + ' L' + point(pose.hipR) + ' Q60,98 ' + point(pose.hipL) + ' Z'
  let out = ''
  out += limb(pose.hipL, pose.knL, '#334b40', 12, 17)
  out += limb(pose.knL, pose.footL, '#334b40', 11, 16)
  out += limb(pose.hipR, pose.knR, '#334b40', 12, 17)
  out += limb(pose.knR, pose.footR, '#334b40', 11, 16)
  out += limb(pose.shL, pose.elL, '#9ab989', 11, 16)
  out += limb(pose.elL, pose.handL, '#d99c76', 8, 12)
  out += limb(pose.shR, pose.elR, '#9ab989', 11, 16)
  out += limb(pose.elR, pose.handR, '#d99c76', 8, 12)
  out += '<path d="' + torso + '" fill="#d5f276" stroke="#263b32" stroke-width="4" stroke-linejoin="round"/>'
  out += '<circle cx="' + head[0] + '" cy="' + head[1] + '" r="12" fill="#d99c76" stroke="#263b32" stroke-width="3"/>'
  out += '<path d="M' + (head[0] - 11) + ',' + (head[1] - 3) + 'q1,-13 12,-12q10,1 11,12q-7,-6 -14,-5q-4,4 -9,5" fill="#263b32"/>'
  out += '<circle cx="' + (head[0] + 4) + '" cy="' + (head[1] + 1) + '" r="1.4" fill="#263b32"/>'
  out += '<ellipse cx="' + (pose.footL[0] + 4) + '" cy="' + (pose.footL[1] + 5) + '" rx="10" ry="5" fill="#f6f3e7" stroke="#263b32" stroke-width="2"/>'
  out += '<ellipse cx="' + (pose.footR[0] + 4) + '" cy="' + (pose.footR[1] + 5) + '" rx="10" ry="5" fill="#f6f3e7" stroke="#263b32" stroke-width="2"/>'
  return out
}
function props(scene, x) {
  if (scene === 'wall') return '<path d="M' + (x + 188) + ',44v190" stroke="#d9dfd3" stroke-width="6"/><path d="M' + (x + 184) + ',44h8" stroke="#a7b49f" stroke-width="3"/>'
  if (scene === 'wall-back') return '<path d="M' + (x + 82) + ',42v191" stroke="#d9dfd3" stroke-width="7"/>'
  if (scene === 'chair') return '<path d="M' + (x + 92) + ',143v-38h47v37m-49,0h54m-48,0v68m42-68v68" fill="none" stroke="#82927d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
  if (scene === 'mat') return '<rect x="' + (x + 12) + '" y="228" width="135" height="8" rx="4" fill="#d5dfce"/>'
  return ''
}
function makeSvg(data) {
  const x1 = 12
  const x2 = 268
  const y = 49
  const leftCenter = x1 + 115
  const rightCenter = x2 + 115
  const leftOffset = leftCenter - 60
  const rightOffset = rightCenter - 60
  const body1 = '<g transform="translate(' + leftOffset + ' ' + y + ')">' + person(data.a) + '</g>'
  const body2 = '<g transform="translate(' + rightOffset + ' ' + y + ')">' + person(data.b) + '</g>'
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 280" role="img" aria-label="Початкове положення тіла та основний рух вправи">',
    '<rect width="520" height="280" rx="22" fill="#f4f6ed"/>',
    '<rect x="10" y="10" width="242" height="260" rx="18" fill="#fff" stroke="#e2e8dc"/>',
    '<rect x="268" y="10" width="242" height="260" rx="18" fill="#fff" stroke="#e2e8dc"/>',
    '<text x="' + leftCenter + '" y="34" text-anchor="middle" fill="#778472" font-family="Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="1.5">ПОЧАТОК</text>',
    '<text x="' + rightCenter + '" y="34" text-anchor="middle" fill="#526c49" font-family="Arial,sans-serif" font-size="11" font-weight="700" letter-spacing="1.5">РУХ</text>',
    '<path d="M' + (x1 + 18) + ',235h206M' + (x2 + 18) + ',235h206" stroke="#e5eadf" stroke-width="3" stroke-linecap="round"/>',
    props(data.scene, x1),
    props(data.scene, x2),
    body1,
    body2,
    '<circle cx="260" cy="143" r="16" fill="#e9f1da"/>',
    '<path d="M253,143h14m-5,-5 5,5-5,5" fill="none" stroke="#597543" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
    '</svg>',
  ].join('')
}
await mkdir(artDir, { recursive: true })
for (const [id, data] of Object.entries(illustrations)) {
  await writeFile(path.join(artDir, id + '.svg'), makeSvg(data), 'utf8')
}
console.log('Generated ' + Object.keys(illustrations).length + ' consistent two-pose exercise illustrations.')
