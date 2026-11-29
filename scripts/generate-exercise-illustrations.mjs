import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const poses = {
  squat: 'M150 82v42m0-26-28 16m28-16 28 16m-28 10-22 18 18 10m4-28 22 18-18 10',
  'wall-push-up': 'M142 92l35 17 18-24m-53 7-24-4m24 4-6 24 22 12m16-19 12 16',
  'glute-bridge': 'M100 145h34l16-18 30 2m-46 18-18 8m43-26 12 20',
  'bird-dog': 'M118 124h62m-48 0-9 20m48-20 10 20m-43-20-9-22-25-11m55 33 16-21 25-12',
  'knee-cross-touch': 'M150 82v45m0-25-25 20m25-20 24 22m-24-22 22-5m-22 30-16 24m16-24 17 24',
  'calf-raise': 'M150 82v48m0-27-24-5m24 5 24-5m-24 32-14 28m14-28 15 28',
  'hip-hinge': 'M150 85l-18 27 28 16m-28-16-22 7m40 9 14 23m-14-23 20 20',
  'wall-angels': 'M150 82v48m0-24-26-19v-15m26 34 26-19v-15m-26 39-18 24m18-24 18 24',
  'standing-side-leg-raise': 'M150 82v48m0-25-25 12m25-12 24 12m-24 13-13 26m13-26 33 18',
  'dead-bug': 'M104 139l28-12 32 0m-48 12-20-15m24 3 10 18m10-18 18-21m-18 21 23 20',
  'standing-side-crunch': 'M150 82l-12 44 20 2m-20-24-25 12m25-12 25 12m-5 12-18 23m18-23 15 24',
  'biceps-isometric': 'M150 82v48m0-25 22 17-17 9m-5-26-24 20 17 9m7-4-12 28m12-28 13 28',
  'seated-leg-extension': 'M132 101h32v22m-32-22-12-18m12 18 16-16m16 40-22 4 12 17m10-21 23 18',
  'seated-knee-raise': 'M130 96h39v27m-39-27-13-15m13 15 14-17m25 31-24 8 10 13m14-21 16 13',
  'wide-squat': 'M150 82v38m0-25-26 8m26-8 26 8m-26 17-25 12 14 13m11-25 25 12-14 13',
  'lateral-arm-raise': 'M150 82v48m0-26-34-8m34 8 34-8m-34 34-13 25m13-25 14 25',
  'jumping-jacks': 'M150 82v48m0-26-30-15m30 15 30-15m-30 15-27 24m27-24 27 24',
  'front-jacks': 'M150 82v48m0-25-30-15m30 15 30-15m-30 25-18 24m18-24 34 10',
  'squat-touches': 'M150 82v38m0-25-26 8m26-8 26 8m-26 17-25 12 14 13m11-25 25 12-14 13m-25-13 0 22',
  'high-knees': 'M150 82v48m0-25-25 10m25-10 25 10m-25 15-15 26m15-26 32-4 14-13',
  'alternate-knee-raises': 'M150 82v48m0-25-25 10m25-10 25 10m-25 15-15 26m15-26 26 17 15-3',
  'speed-skaters': 'M150 82l-8 48m8-25-26 7m26-7 25 12m-25 13-24 18m24-18 38 8-17 16',
  'seated-straight-leg-raise': 'M130 96h39v27m-39-27-13-15m13 15 14-17m25 31-24 8 10 13m14-21 33 3 13-13',
  'seated-alternating-leg-moves': 'M130 96h39v27m-39-27-13-15m13 15 14-17m25 31-24 8 10 13m14-21 27 15m-27-15 32 5',
  'under-knee-clap': 'M150 82v48m0-25-15 18m15-18 15 18m-15 7-15 26m15-26 30 3 4-12m-34-17-11 10-10-10',
  'side-knee-raise': 'M150 82v48m0-25-25 10m25-10 25 10m-25 15-15 26m15-26 28-1 12-16',
  'knee-raise-hand-press': 'M150 82v48m0-25-25 6m25-6 23-7m-23 32-15 26m15-26 27 12 8 14m-24-58 0 20',
}
await mkdir(path.join(root, 'public/images/exercises'), { recursive: true })
for (const id of Object.keys(poses)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 210" role="img" aria-label="Тимчасова схематична ілюстрація вправи"><rect width="300" height="210" rx="22" fill="#f1f5e9"/><circle cx="150" cy="65" r="15" fill="#d5f276" stroke="#344b3e" stroke-width="5"/><path d="${poses[id]}" fill="none" stroke="#344b3e" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 178h160" stroke="#d5dfce" stroke-width="3" stroke-linecap="round"/></svg>`
  await writeFile(path.join(root, 'public/images/exercises', `${id}.svg`), svg)
}
