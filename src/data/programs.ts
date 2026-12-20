import { exercisesById } from './exercises'

export type ProgramId = 'a' | 'b' | 'c'
export type ProgramPhase = 'weeks1to2' | 'weeks3to4'
export type ProgramTracking =
  | { kind: 'repetitions'; target: number; perSide: boolean }
  | { kind: 'timer'; seconds: number; alternateSides?: boolean; sideSeconds?: number }
export type ProgramExercise = {
  exerciseId: string
  prescription: string
  secondsPerSet: number
  restAfterSeconds: number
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
  rounds: Record<ProgramPhase, number>
  restBetweenRoundsSeconds: number
}

const warmup: ProgramBlock = {
  title: 'Розминка', duration: '5 хв', items: [
    '1 хвилину спокійно походіть кімнатою або крокуйте на місці.',
    '1 хвилину м’яко порухайте плечима, руками та щиколотками.',
    '1 хвилину виконайте легкі рухи тазом і колінами.',
    '2 хвилини зробіть кілька спокійних присідань, нахилів таза та маршових кроків.',
  ],
}

const cooldown: ProgramBlock = {
  title: 'Заминка', duration: '4 хв', items: [
    '1 хвилину повільно походіть і поступово знизьте темп.',
    '2 хвилини м’яко розтягніть ноги, груди та спину без болю.',
    '1 хвилину спокійно подихайте й розслабте плечі.',
  ],
}

const item = (exerciseId: string, secondsPerSet: number, options: { alternateSides?: boolean; sideSeconds?: number } = {}): ProgramExercise => {
  if (!exercisesById[exerciseId]) throw new Error(`Невідома вправа в програмі: ${exerciseId}`)
  const restAfterSeconds = restAfterExercise[exerciseId] ?? 20
  const prescription = options.sideSeconds
    ? `${secondsPerSet} секунд · по ${options.sideSeconds} с на сторону`
    : options.alternateSides ? `${secondsPerSet} секунд · чергуй сторони` : `${secondsPerSet} секунд`
  return { exerciseId, prescription, secondsPerSet, restAfterSeconds, fromCatalog: false, tracking: { kind: 'timer', seconds: secondsPerSet, ...options } }
}

const restAfterExercise: Record<string, number> = {
  squat: 30,
  'knee-push-up': 30,
  'glute-bridge': 25,
  'bird-dog': 25,
  'knee-cross-touch': 25,
  'calf-raise': 15,
  'hip-hinge': 20,
  'wall-angels': 15,
  'standing-side-leg-raise': 25,
  'dead-bug': 30,
  'standing-side-crunch': 20,
  'biceps-isometric': 15,
  'seated-leg-extension': 20,
  'seated-knee-raise': 25,
  'wide-squat': 30,
  'lateral-arm-raise': 15,
  'jumping-jacks': 30,
  'front-jacks': 25,
  'squat-touches': 25,
  'high-knees': 30,
  'alternate-knee-raises': 25,
  'speed-skaters': 30,
  'seated-bent-knee-tucks': 25,
  'seated-alternating-leg-extensions': 25,
  'seated-straight-leg-raise': 30,
  'seated-alternating-leg-moves': 20,
  'side-knee-raise': 25,
}

const threeWeekStructure = { weeks1to2: 1, weeks3to4: 2 }

export const programs: Record<ProgramId, Program> = {
  a: {
    id: 'a', letter: 'A', title: 'Все тіло', description: 'Загальна активація ніг, сідниць, верхньої частини тіла й корпуса.', focus: 'Загальна активація', duration: '22–34 хв', tone: 'moss',
    exercises: [
      item('squat', 48),
      item('knee-push-up', 30),
      item('glute-bridge', 60),
      item('bird-dog', 80, { alternateSides: true }),
      item('calf-raise', 60),
      item('wall-angels', 48),
      item('biceps-isometric', 30, { alternateSides: true, sideSeconds: 15 }),
      item('high-knees', 30),
      item('seated-bent-knee-tucks', 40),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenRoundsSeconds: 30,
  },
  b: {
    id: 'b', letter: 'B', title: 'Спина, корпус і мобільність', description: 'Силова робота ніг і плечей разом зі стабілізацією та координацією.', focus: 'Стабільність і координація', duration: '25–41 хв', tone: 'clay',
    exercises: [
      item('wide-squat', 48),
      item('hip-hinge', 48),
      item('dead-bug', 80, { alternateSides: true }),
      item('standing-side-crunch', 80, { alternateSides: true }),
      item('lateral-arm-raise', 48),
      item('seated-leg-extension', 96, { alternateSides: true }),
      item('speed-skaters', 30),
      item('squat-touches', 80, { alternateSides: true }),
      item('knee-cross-touch', 80, { alternateSides: true }),
      item('seated-straight-leg-raise', 40),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenRoundsSeconds: 30,
  },
  c: {
    id: 'c', letter: 'C', title: 'Кардіо та витривалість', description: 'Крокові кардіорухи, робота корпуса й верхньої частини тіла без стрибків.', focus: 'Ритм і витривалість', duration: '24–40 хв', tone: 'sky',
    exercises: [
      item('standing-side-leg-raise', 96, { alternateSides: true }),
      item('seated-knee-raise', 48),
      item('knee-push-up', 30),
      item('jumping-jacks', 30),
      item('front-jacks', 30),
      item('alternate-knee-raises', 80, { alternateSides: true }),
      item('seated-alternating-leg-extensions', 80, { alternateSides: true }),
      item('seated-alternating-leg-moves', 40),
      item('side-knee-raise', 80, { alternateSides: true }),
      item('wall-angels', 48),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenRoundsSeconds: 30,
  },
}

export const programList = Object.values(programs)

export function roundsForPhase(program: Program, phase: ProgramPhase) {
  return program.rounds[phase]
}

export function estimateProgramSeconds(program: Program, phase: ProgramPhase, loadPercent = 0) {
  const rounds = roundsForPhase(program, phase)
  const multiplier = 1 + Math.max(0, loadPercent) / 100
  const work = program.exercises.reduce((total, exercise) => total + Math.round(exercise.secondsPerSet * multiplier), 0) * rounds
  const betweenExercisesPerRound = program.exercises.slice(0, -1).reduce((total, exercise) => total + Math.round(exercise.restAfterSeconds * multiplier), 0)
  const betweenExercises = betweenExercisesPerRound * rounds
  const betweenRounds = Math.max(0, rounds - 1) * Math.round(program.restBetweenRoundsSeconds * multiplier)
  const warmupSeconds = 5 * 60
  const cooldownSeconds = 4 * 60
  const setupSeconds = 2 * 60
  return work + betweenExercises + betweenRounds + warmupSeconds + cooldownSeconds + setupSeconds
}

export function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return seconds === 0 ? `${minutes} хв` : `${minutes} хв ${seconds.toString().padStart(2, '0')} с`
}
