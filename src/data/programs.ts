import { exercisesById } from './exercises'

export type ProgramId = 'a' | 'b' | 'c'
export type ProgramPhase = 'weeks1to2' | 'weeks3to4'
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
  rounds: Record<ProgramPhase, number>
  restBetweenExercisesSeconds: number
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

const item = (exerciseId: string, prescription: string, secondsPerSet: number): ProgramExercise => {
  if (!exercisesById[exerciseId]) throw new Error(`Невідома вправа в програмі: ${exerciseId}`)
  const timer = prescription.match(/(\d+)\s*секунд/i)
  const repetitions = prescription.match(/^(\d+)/)
  if (timer) return { exerciseId, prescription, secondsPerSet, fromCatalog: false, tracking: { kind: 'timer', seconds: /на кожну руку/i.test(prescription) ? secondsPerSet : Number(timer[1]) } }
  if (!repetitions) throw new Error(`Не вдалося визначити дозування вправи ${exerciseId}`)
  return {
    exerciseId, prescription, secondsPerSet, fromCatalog: false,
    tracking: { kind: 'repetitions', target: Number(repetitions[1]), perSide: /на (кожну сторону|кожну ногу|кожну руку|сторону|ногу|руку)/i.test(prescription) },
  }
}

const threeWeekStructure = { weeks1to2: 1, weeks3to4: 2 }

export const programs: Record<ProgramId, Program> = {
  a: {
    id: 'a', letter: 'A', title: 'Все тіло', description: 'Загальна активація ніг, сідниць, верхньої частини тіла й корпуса.', focus: 'Загальна активація', duration: '22–34 хв', tone: 'moss',
    exercises: [
      item('squat', '12 повторень', 48),
      item('wall-push-up', '12 повторень', 48),
      item('glute-bridge', '15 повторень', 60),
      item('bird-dog', '10 повторень на кожну сторону', 80),
      item('calf-raise', '15 повторень', 60),
      item('wall-angels', '12 повторень', 48),
      item('biceps-isometric', '15 секунд на кожну руку', 30),
      item('high-knees', '30 секунд', 30),
      item('seated-bent-knee-tucks', '10 повторень', 40),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenExercisesSeconds: 25, restBetweenRoundsSeconds: 75,
  },
  b: {
    id: 'b', letter: 'B', title: 'Спина, корпус і мобільність', description: 'Силова робота ніг і плечей разом зі стабілізацією та координацією.', focus: 'Стабільність і координація', duration: '25–41 хв', tone: 'clay',
    exercises: [
      item('wide-squat', '12 повторень', 48),
      item('hip-hinge', '12 повторень', 48),
      item('dead-bug', '10 повторень на кожну сторону', 80),
      item('standing-side-crunch', '10 повторень на кожну сторону', 80),
      item('lateral-arm-raise', '12 повторень', 48),
      item('seated-leg-extension', '12 повторень на кожну ногу', 96),
      item('speed-skaters', '30 секунд', 30),
      item('squat-touches', '10 повторень на кожну сторону', 80),
      item('knee-cross-touch', '10 повторень на кожну сторону', 80),
      item('seated-straight-leg-raise', '10 повторень', 40),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenExercisesSeconds: 25, restBetweenRoundsSeconds: 75,
  },
  c: {
    id: 'c', letter: 'C', title: 'Кардіо та витривалість', description: 'Крокові кардіорухи, робота корпуса й верхньої частини тіла без стрибків.', focus: 'Ритм і витривалість', duration: '24–40 хв', tone: 'sky',
    exercises: [
      item('standing-side-leg-raise', '12 повторень на кожну ногу', 96),
      item('seated-knee-raise', '12 повторень', 48),
      item('jumping-jacks', '30 секунд, кроки без стрибків', 30),
      item('front-jacks', '30 секунд, кроки вперед без стрибків', 30),
      item('alternate-knee-raises', '10 повторень на кожну ногу', 80),
      item('seated-alternating-leg-extensions', '10 повторень на кожну ногу', 80),
      item('seated-alternating-leg-moves', '10 повторень', 40),
      item('side-knee-raise', '10 повторень на кожну сторону', 80),
      item('wall-push-up', '12 повторень', 48),
      item('wall-angels', '12 повторень', 48),
    ],
    warmup, cooldown, rounds: threeWeekStructure, restBetweenExercisesSeconds: 25, restBetweenRoundsSeconds: 75,
  },
}

export const programList = Object.values(programs)

export function roundsForPhase(program: Program, phase: ProgramPhase) {
  return program.rounds[phase]
}

export function estimateProgramSeconds(program: Program, phase: ProgramPhase) {
  const rounds = roundsForPhase(program, phase)
  const work = program.exercises.reduce((total, exercise) => total + exercise.secondsPerSet, 0) * rounds
  const betweenExercises = Math.max(0, program.exercises.length - 1) * program.restBetweenExercisesSeconds * rounds
  const betweenRounds = Math.max(0, rounds - 1) * program.restBetweenRoundsSeconds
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
