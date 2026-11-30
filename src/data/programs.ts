import { exercisesById } from './exercises'

export type ProgramId = 'a' | 'b' | 'c'
export type ProgramTracking =
  | { kind: 'repetitions'; target: number; perSide: boolean }
  | { kind: 'timer'; seconds: number }
export type ProgramExercise = {
  exerciseId: string
  prescription: string
  secondsPerSet: number
  fromCatalog: boolean
  tracking: ProgramTracking
}
export type ProgramBlock = { title: string; duration: string; items: string[] }
export type Program = {
  id: ProgramId
  letter: string
  title: string
  description: string
  focus: string
  duration: string
  tone: 'moss' | 'clay' | 'sky'
  exercises: ProgramExercise[]
  warmup: ProgramBlock
  cooldown: ProgramBlock
  rests: { weeks1to2: number; weeks3to4: number }
  restBetweenExercisesSeconds: number
}

const warmup: ProgramBlock = {
  title: 'Розминка', duration: '7 хв', items: [
    '2 хвилини спокійно походіть кімнатою або крокуйте на місці.',
    '2 хвилини м’яко порухайте плечима, руками, щиколотками й кульшовими суглобами.',
    '2 хвилини виконайте невеликі контрольовані рухи з теми сьогоднішнього заняття.',
    '1 хвилину перевірте стійку опору та спокійне дихання перед першим підходом.',
  ],
}

const cooldown: ProgramBlock = {
  title: 'Завершення', duration: '6 хв', items: [
    '2 хвилини повільно походіть і поступово знизьте темп.',
    '3 хвилини зробіть м’які, безболісні розтягування ніг, грудей і спини.',
    '1 хвилину спокійно подихайте; не пружиньте та не тягніться через біль.',
  ],
}

const item = (exerciseId: string, prescription: string, secondsPerSet: number, fromCatalog = true): ProgramExercise => {
  if (!exercisesById[exerciseId]) throw new Error(`Невідома вправа в програмі: ${exerciseId}`)
  const timer = prescription.match(/(\d+)\s*секунд/i)
  const repetitions = prescription.match(/^(\d+)/)
  if (timer) return { exerciseId, prescription, secondsPerSet, fromCatalog, tracking: { kind: 'timer', seconds: secondsPerSet } }
  if (!repetitions) throw new Error(`Не вдалося визначити дозування вправи ${exerciseId}`)
  return {
    exerciseId, prescription, secondsPerSet, fromCatalog,
    tracking: { kind: 'repetitions', target: Number(repetitions[1]), perSide: /на (сторону|ногу)/i.test(prescription) },
  }
}

export const programs: Record<ProgramId, Program> = {
  a: {
    id: 'a', letter: 'A', title: 'Все тіло', description: 'Базова сила й контроль у спокійному темпі.', focus: 'Сила всього тіла', duration: '35–40 хв', tone: 'moss',
    exercises: [
      item('squat', '10 повторень', 30),
      item('wall-push-up', '10 повторень', 30),
      item('glute-bridge', '12 повторень', 36),
      item('wall-angels', '9 повторень', 27),
      item('hip-hinge', '11 повторень', 33),
      item('dead-bug', '9 повторень на сторону', 54),
      item('calf-raise', '14 повторень', 42),
      item('biceps-isometric', '15 секунд на руку', 30),
      item('knee-cross-touch', '10 повторень на сторону', 60),
    ],
    warmup, cooldown, rests: { weeks1to2: 60, weeks3to4: 45 }, restBetweenExercisesSeconds: 30,
  },
  b: {
    id: 'b', letter: 'B', title: 'Спина, корпус і мобільність', description: 'Стабільність тулуба, координація та рухливість без поспіху.', focus: 'Контроль і мобільність', duration: '35–40 хв', tone: 'clay',
    exercises: [
      item('bird-dog', '9 повторень на сторону', 54),
      item('seated-leg-extension', '9 повторень на ногу', 54),
      item('lateral-arm-raise', '13 повторень', 39),
      item('seated-knee-raise', '9 повторень', 27),
      item('standing-side-leg-raise', '11 повторень на ногу', 66),
      item('standing-side-crunch', '10 повторень на сторону', 60),
      item('seated-alternating-leg-moves', '6 повторень на сторону', 36, false),
      item('knee-raise-hand-press', '6 повторень на сторону, легкий опір', 36, false),
      item('seated-straight-leg-raise', '6 повторень у комфортній амплітуді', 18, false),
    ],
    warmup, cooldown, rests: { weeks1to2: 50, weeks3to4: 45 }, restBetweenExercisesSeconds: 30,
  },
  c: {
    id: 'c', letter: 'C', title: 'Кардіо та витривалість', description: 'Низькоударні кроки й плавні рухи для поступового розвитку витривалості.', focus: 'Ритм і витривалість', duration: '35–40 хв', tone: 'sky',
    exercises: [
      item('jumping-jacks', '20 секунд, кроки без стрибка', 20, false),
      item('front-jacks', '20 секунд, кроки без стрибка', 20, false),
      item('squat-touches', '8 неглибоких повторень', 24, false),
      item('high-knees', '20 секунд спокійного маршу', 20, false),
      item('alternate-knee-raises', '8 повторень на сторону', 48, false),
      item('speed-skaters', '20 секунд бічних кроків без стрибка', 20, false),
      item('under-knee-clap', '8 повторень на сторону; хлопок можна пропустити', 48, false),
      item('side-knee-raise', '8 повторень на сторону', 48, false),
      item('wide-squat', '10 повторень', 30),
    ],
    warmup, cooldown, rests: { weeks1to2: 60, weeks3to4: 45 }, restBetweenExercisesSeconds: 30,
  },
}

export const programList = Object.values(programs)

export function estimateProgramSeconds(program: Program, phase: 'weeks1to2' | 'weeks3to4') {
  const sets = 2
  const work = program.exercises.reduce((total, exercise) => total + exercise.secondsPerSet * sets, 0)
  const betweenSets = program.exercises.length * program.rests[phase]
  const transitions = (program.exercises.length - 1) * program.restBetweenExercisesSeconds
  const warmupSeconds = 7 * 60
  const cooldownSeconds = 6 * 60
  const setupSeconds = 2 * 60
  return work + betweenSets + transitions + warmupSeconds + cooldownSeconds + setupSeconds
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return seconds === 0 ? `${minutes} хв` : `${minutes} хв ${seconds.toString().padStart(2, '0')} с`
}
