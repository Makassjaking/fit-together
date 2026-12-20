import { programs, type Program, type ProgramId, type ProgramExercise } from '../../data/programs'
import type { WorkoutSetResult } from '../history/workoutHistory'

export type WorkoutStage = 'intro' | 'warmup' | 'warmupTransition' | 'mainTransition' | 'exercise' | 'rest' | 'paused' | 'complete'
export type WorkoutRestMode = 'active' | 'passive'
export type WorkoutCounts = number | { left: number; right: number }

export type WorkoutSession = {
  version: 6
  sessionId: string
  programId: ProgramId
  stage: WorkoutStage
  exerciseIndex: number
  setNumber: number
  rounds: number
  intensityPercent: number
  counts: WorkoutCounts
  completedExerciseIds: string[]
  completedExerciseIndices: number[]
  partiallyCompletedExerciseIds: string[]
  skippedExerciseIds: string[]
  completedSets: WorkoutSetResult[]
  startedAt: number
  finishedAt: number | null
  activeElapsedMs: number
  activeSince: number | null
  timerEndsAt: number | null
  pausedRemainingMs: number | null
  pausedFrom: 'intro' | 'warmup' | 'warmupTransition' | 'mainTransition' | 'exercise' | 'rest' | null
  pauseReason: 'manual' | 'background' | null
  restTarget: { exerciseIndex: number; setNumber: number } | null
  restMode: WorkoutRestMode | null
  skippedStepKeys: string[]
  warmupIndex: number
}

export const WORKOUT_STORAGE_KEY = 'fit-together.active-workout.v1'
export const WORKOUT_SESSION_EVENT = 'fit-together:workout-session-change'
export function readWorkoutSession(): WorkoutSession | null {
  try {
    const raw = window.localStorage.getItem(WORKOUT_STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Record<string, unknown>
    const programId = value.programId
    if ((value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== 4 && value.version !== 5 && value.version !== 6) || typeof programId !== 'string' || !Object.prototype.hasOwnProperty.call(programs, programId) || typeof value.stage !== 'string' || !['intro', 'warmup', 'warmupTransition', 'mainTransition', 'exercise', 'rest', 'paused', 'complete'].includes(value.stage)) return null
    const parsed = value as unknown as Partial<WorkoutSession>
    const savedExerciseIds = Array.isArray(value.completedExerciseIds) ? value.completedExerciseIds.filter((id): id is string => typeof id === 'string') : []
    const migratedExerciseIndices = programs[programId as ProgramId].exercises.flatMap((exercise, index) => savedExerciseIds.includes(exercise.exerciseId) || (exercise.exerciseId === 'knee-push-up' && savedExerciseIds.includes('wall-push-up')) ? [index] : [])
    const exerciseIndex = typeof parsed.exerciseIndex === 'number' ? parsed.exerciseIndex : 0
    const currentPlan = programs[programId as ProgramId].exercises[exerciseIndex]
    let timerEndsAt = typeof parsed.timerEndsAt === 'number' ? parsed.timerEndsAt : null
    let pausedRemainingMs = typeof parsed.pausedRemainingMs === 'number' ? parsed.pausedRemainingMs : null
    if (currentPlan?.tracking.kind === 'timer') {
      const savedIntensity = typeof value.intensityPercent === 'number' ? Math.max(0, value.intensityPercent) : 0
      const exerciseMilliseconds = Math.round(currentPlan.tracking.seconds * (1 + savedIntensity / 100)) * 1000
      if (parsed.stage === 'exercise' && timerEndsAt === null && pausedRemainingMs === null) timerEndsAt = Date.now() + exerciseMilliseconds
      if (parsed.stage === 'paused' && parsed.pausedFrom === 'exercise' && pausedRemainingMs === null) pausedRemainingMs = exerciseMilliseconds
    }
    return {
      ...parsed,
      version: 6,
      timerEndsAt,
      pausedRemainingMs,
      programId: programId as ProgramId,
      sessionId: typeof value.sessionId === 'string' ? value.sessionId : `${programId}-${typeof value.startedAt === 'number' ? value.startedAt : Date.now()}`,
      partiallyCompletedExerciseIds: Array.isArray(value.partiallyCompletedExerciseIds) ? value.partiallyCompletedExerciseIds : [],
      completedSets: Array.isArray(value.completedSets) ? value.completedSets : [],
      rounds: value.rounds === 1 || value.rounds === 2 ? value.rounds : 2,
      intensityPercent: typeof value.intensityPercent === 'number' && Number.isFinite(value.intensityPercent) ? Math.max(0, Math.min(75, Math.round(value.intensityPercent / 15) * 15)) : 0,
      restMode: value.restMode === 'active' || value.restMode === 'passive' ? value.restMode : null,
      skippedStepKeys: Array.isArray(value.skippedStepKeys) ? value.skippedStepKeys : [],
      completedExerciseIndices: Array.isArray(value.completedExerciseIndices) ? value.completedExerciseIndices : migratedExerciseIndices,
      warmupIndex: typeof value.warmupIndex === 'number' ? Math.max(0, Math.min(programs[programId as ProgramId].warmup.items.length - 1, value.warmupIndex)) : 0,
    } as WorkoutSession
  } catch {
    return null
  }
}

export function saveWorkoutSession(session: WorkoutSession | null) {
  try {
    if (session) window.localStorage.setItem(WORKOUT_STORAGE_KEY, JSON.stringify(session))
    else window.localStorage.removeItem(WORKOUT_STORAGE_KEY)
    window.dispatchEvent(new CustomEvent(WORKOUT_SESSION_EVENT))
  } catch {
    // The in-memory workout remains usable when browser storage is unavailable.
  }
}

function emptyCounts(plan: ProgramExercise): WorkoutCounts {
  return plan.tracking.kind === 'repetitions' && plan.tracking.perSide ? { left: 0, right: 0 } : 0
}

function scaledSeconds(seconds: number, intensityPercent: number) {
  return Math.round(seconds * (1 + intensityPercent / 100))
}

function timerDeadline(plan: ProgramExercise, now: number, intensityPercent: number) {
  return plan.tracking.kind === 'timer' ? now + scaledSeconds(plan.tracking.seconds, intensityPercent) * 1000 : null
}

export function createWorkoutSession(programId: ProgramId, rounds = 2, now = Date.now(), intensityPercent = 0): WorkoutSession {
  const first = programs[programId].exercises[0]
  const sessionId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `${programId}-${crypto.randomUUID()}`
    : `${programId}-${now}-${Math.random().toString(36).slice(2)}`
  return {
    version: 6, sessionId, programId, stage: 'intro', exerciseIndex: 0, setNumber: 1, rounds, intensityPercent: Math.max(0, Math.min(75, Math.round(intensityPercent / 15) * 15)), counts: emptyCounts(first), warmupIndex: 0,
    completedExerciseIds: [], completedExerciseIndices: [], partiallyCompletedExerciseIds: [], skippedExerciseIds: [], completedSets: [], startedAt: now, finishedAt: null,
    activeElapsedMs: 0, activeSince: now, timerEndsAt: now + 10_000, pausedRemainingMs: null,
    pausedFrom: null, pauseReason: null, restTarget: null, restMode: null, skippedStepKeys: [],
  }
}

export function elapsedWorkoutMs(session: WorkoutSession, now = Date.now()) {
  return session.activeElapsedMs + (session.activeSince === null ? 0 : Math.max(0, now - session.activeSince))
}

function finalize(session: WorkoutSession, now: number, skippedExerciseIds = session.skippedExerciseIds): WorkoutSession {
  return {
    ...session, stage: 'complete', finishedAt: now, activeElapsedMs: elapsedWorkoutMs(session, now), activeSince: null,
    timerEndsAt: null, pausedRemainingMs: null, pausedFrom: null, pauseReason: null, restTarget: null, restMode: null,
    skippedExerciseIds: [...new Set(skippedExerciseIds)],
  }
}

export function pauseWorkout(session: WorkoutSession, now = Date.now(), reason: 'manual' | 'background' = 'manual'): WorkoutSession {
  if (session.stage !== 'intro' && session.stage !== 'warmup' && session.stage !== 'warmupTransition' && session.stage !== 'mainTransition' && session.stage !== 'exercise' && session.stage !== 'rest') return session
  return {
    ...session, stage: 'paused', pausedFrom: session.stage, pauseReason: reason,
    pausedRemainingMs: session.timerEndsAt === null ? null : Math.max(0, session.timerEndsAt - now),
    activeElapsedMs: elapsedWorkoutMs(session, now), activeSince: null, timerEndsAt: null,
  }
}

export function beginWorkoutExercise(session: WorkoutSession, now = Date.now()): WorkoutSession {
  if (session.stage !== 'intro' && session.stage !== 'warmupTransition' && session.stage !== 'mainTransition') return session
  const plan = programs[session.programId].exercises[session.exerciseIndex]
  return { ...session, stage: 'exercise', activeSince: session.activeSince ?? now, timerEndsAt: timerDeadline(plan, now, session.intensityPercent), pausedRemainingMs: null, pausedFrom: null, pauseReason: null }
}

export function beginWorkoutWarmup(session: WorkoutSession, now = Date.now()): WorkoutSession {
  if (session.stage !== 'intro') return session
  return { ...session, stage: 'warmup', warmupIndex: 0, timerEndsAt: now + 30_000, pausedRemainingMs: null, pausedFrom: null, pauseReason: null }
}

export function advanceWorkoutWarmup(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage === 'warmup') {
    if (session.warmupIndex >= program.warmup.items.length - 1) return { ...session, stage: 'mainTransition', timerEndsAt: now + 10_000, pausedRemainingMs: null }
    return { ...session, stage: 'warmupTransition', timerEndsAt: now + 5_000, pausedRemainingMs: null }
  }
  if (session.stage === 'warmupTransition') return { ...session, stage: 'warmup', warmupIndex: session.warmupIndex + 1, timerEndsAt: now + 30_000, pausedRemainingMs: null }
  return session
}

export function resumeWorkout(session: WorkoutSession, now = Date.now()): WorkoutSession {
  if (session.stage !== 'paused' || session.pausedFrom === null) return session
  const stage = session.pausedFrom
  return {
    ...session, stage, activeSince: now, timerEndsAt: session.pausedRemainingMs === null ? null : now + session.pausedRemainingMs,
    pausedRemainingMs: null, pausedFrom: null, pauseReason: null,
  }
}

export function changeRepetitionCount(session: WorkoutSession, side: 'left' | 'right' | null, delta: number): WorkoutSession {
  if (session.stage !== 'exercise') return session
  const plan = programs[session.programId].exercises[session.exerciseIndex]
  if (plan.tracking.kind !== 'repetitions') return session
  const cap = plan.tracking.target
  if (plan.tracking.perSide && typeof session.counts !== 'number') {
    const key = side ?? 'left'
    return { ...session, counts: { ...session.counts, [key]: Math.min(cap, Math.max(0, session.counts[key] + delta)) } }
  }
  if (typeof session.counts === 'number') return { ...session, counts: Math.min(cap, Math.max(0, session.counts + delta)) }
  return session
}

export function isSetCountComplete(session: WorkoutSession) {
  const plan = programs[session.programId].exercises[session.exerciseIndex]
  if (plan.tracking.kind !== 'repetitions') return false
  if (plan.tracking.perSide && typeof session.counts !== 'number') return session.counts.left >= plan.tracking.target && session.counts.right >= plan.tracking.target
  return typeof session.counts === 'number' && session.counts >= plan.tracking.target
}

export function completeWorkoutSet(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage !== 'exercise') return session
  const current = program.exercises[session.exerciseIndex]
  if (current.tracking.kind === 'repetitions' && !isSetCountComplete(session)) return session

  const lastRound = session.setNumber >= session.rounds
  const completedSet: WorkoutSetResult = {
    exerciseId: current.exerciseId,
    exerciseIndex: session.exerciseIndex,
    setNumber: session.setNumber,
    repetitions: current.tracking.kind === 'repetitions' ? session.counts : null,
    durationSeconds: current.tracking.kind === 'timer' ? scaledSeconds(current.tracking.seconds, session.intensityPercent) : null,
  }
  const completedSets = [...(session.completedSets ?? []), completedSet]
  const skippedStepKeys = (session.skippedStepKeys ?? []).filter((key) => key !== `${session.setNumber}:${session.exerciseIndex}`)
  const skippedOtherRound = skippedStepKeys.some((key) => Number(key.split(':')[1]) === session.exerciseIndex)
  const exerciseFinished = lastRound && !skippedOtherRound
  const completedExerciseIds = exerciseFinished && !session.completedExerciseIds.includes(current.exerciseId)
    ? [...session.completedExerciseIds, current.exerciseId]
    : session.completedExerciseIds
  const completedExerciseIndices = exerciseFinished && !session.completedExerciseIndices.includes(session.exerciseIndex)
    ? [...session.completedExerciseIndices, session.exerciseIndex]
    : session.completedExerciseIndices
  const hasAnySetForCurrent = completedSets.some((set) => set.exerciseIndex === session.exerciseIndex)
  const partialIds = lastRound && skippedOtherRound && hasAnySetForCurrent
    ? [...new Set([...(session.partiallyCompletedExerciseIds ?? []), current.exerciseId])]
    : session.partiallyCompletedExerciseIds ?? []
  const skippedExerciseIds = exerciseFinished ? session.skippedExerciseIds.filter((id) => id !== current.exerciseId) : session.skippedExerciseIds
  const atLastExercise = session.exerciseIndex === program.exercises.length - 1
  if (lastRound && atLastExercise) {
    const indexHasSet = (index: number) => completedSets.some((set) => set.exerciseIndex === index)
    const skippedIndices = skippedStepKeys.map((key) => Number(key.split(':')[1])).filter(Number.isInteger)
    const allSkippedIds = [...new Set(skippedIndices.filter((index) => !indexHasSet(index) && !completedExerciseIndices.includes(index)).map((index) => program.exercises[index]?.exerciseId).filter(Boolean))]
    const allPartialIds = [...new Set(program.exercises.flatMap((entry, index) => indexHasSet(index) && !completedExerciseIndices.includes(index) ? [entry.exerciseId] : []))]
    const allCompletedIds = [...new Set(completedExerciseIndices.map((index) => program.exercises[index]?.exerciseId).filter(Boolean))]
    return finalize({ ...session, completedExerciseIds: allCompletedIds, completedExerciseIndices, completedSets, skippedExerciseIds: allSkippedIds, partiallyCompletedExerciseIds: allPartialIds, skippedStepKeys }, now)
  }

  const next = atLastExercise
    ? { exerciseIndex: 0, setNumber: session.setNumber + 1 }
    : { exerciseIndex: session.exerciseIndex + 1, setNumber: session.setNumber }
  const isNextRound = next.setNumber !== session.setNumber
  const baseRestSeconds = isNextRound ? program.restBetweenRoundsSeconds : program.exercises[session.exerciseIndex].restAfterSeconds
  const restSeconds = scaledSeconds(baseRestSeconds, session.intensityPercent)
  const restMode = !isNextRound && program.exercises[session.exerciseIndex].activeRecoveryAfter ? 'active' : 'passive'
  return {
    ...session, stage: 'rest', completedExerciseIds, completedExerciseIndices, completedSets, skippedExerciseIds, partiallyCompletedExerciseIds: partialIds, skippedStepKeys, restTarget: next, restMode,
    timerEndsAt: now + restSeconds * 1000, pausedRemainingMs: null,
    counts: emptyCounts(program.exercises[next.exerciseIndex]),
  }
}

export function continueAfterRest(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage !== 'rest' || !session.restTarget) return session
  const { exerciseIndex, setNumber } = session.restTarget
  const plan = program.exercises[exerciseIndex]
  return {
    ...session, stage: 'exercise', exerciseIndex, setNumber, counts: emptyCounts(plan),
    timerEndsAt: timerDeadline(plan, now, session.intensityPercent), pausedRemainingMs: null, restTarget: null, restMode: null,
  }
}

export function skipWorkoutStep(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage === 'paused') {
    const resumed = resumeWorkout(session, now)
    const skipped = skipWorkoutStep(resumed, program, now)
    return skipped.stage === 'complete' ? skipped : pauseWorkout(skipped, now, session.pauseReason ?? 'manual')
  }
  if (session.stage === 'rest') return continueAfterRest(session, program, now)
  if (session.stage === 'intro') return beginWorkoutWarmup(session, now)
  if (session.stage === 'warmup' || session.stage === 'warmupTransition') return advanceWorkoutWarmup(session, program, now)
  if (session.stage === 'mainTransition') return beginWorkoutExercise(session, now)
  if (session.stage !== 'exercise') return session

  const currentId = program.exercises[session.exerciseIndex].exerciseId
  const hasCompletedSet = (session.completedSets ?? []).some((set) => set.exerciseIndex === session.exerciseIndex || (set.exerciseIndex === undefined && set.exerciseId === currentId))
  const alreadyCompletedIndex = session.completedExerciseIndices?.includes(session.exerciseIndex) ?? false
  const partial = hasCompletedSet && !alreadyCompletedIndex
    ? [...new Set([...(session.partiallyCompletedExerciseIds ?? []), currentId])]
    : session.partiallyCompletedExerciseIds ?? []
  const skipped = alreadyCompletedIndex || hasCompletedSet
    ? session.skippedExerciseIds
    : [...session.skippedExerciseIds, currentId]
  const skippedStepKeys = [...new Set([...(session.skippedStepKeys ?? []), `${session.setNumber}:${session.exerciseIndex}`])]
  const isLastExercise = session.exerciseIndex >= program.exercises.length - 1
  const isLastRound = session.setNumber >= session.rounds
  if (isLastExercise && isLastRound) {
    const completedExerciseIndices = session.completedExerciseIndices ?? []
    const completeIds = [...new Set(completedExerciseIndices.map((index) => program.exercises[index]?.exerciseId).filter(Boolean))]
    const indexHasSet = (index: number) => (session.completedSets ?? []).some((set) => set.exerciseIndex === index)
    const skippedIndices = skippedStepKeys.map((key) => Number(key.split(':')[1])).filter(Number.isInteger)
    const partialIds = [...new Set([...partial, ...program.exercises.flatMap((exercise, index) => indexHasSet(index) && !completedExerciseIndices.includes(index) ? [exercise.exerciseId] : [])])]
    const skippedIds = [...new Set(skippedIndices.filter((index) => !indexHasSet(index) && !completedExerciseIndices.includes(index)).map((index) => program.exercises[index]?.exerciseId).filter(Boolean))]
    return finalize({ ...session, completedExerciseIds: completeIds, partiallyCompletedExerciseIds: partialIds, skippedStepKeys }, now, skippedIds)
  }
  const nextIndex = isLastExercise ? 0 : session.exerciseIndex + 1
  const nextRound = isLastExercise ? session.setNumber + 1 : session.setNumber
  const nextPlan = program.exercises[nextIndex]
  return {
    ...session, stage: 'exercise', exerciseIndex: nextIndex, setNumber: nextRound, counts: emptyCounts(nextPlan),
    completedExerciseIds: session.completedExerciseIds, partiallyCompletedExerciseIds: partial, skippedExerciseIds: skipped, skippedStepKeys,
    timerEndsAt: timerDeadline(nextPlan, now, session.intensityPercent), pausedRemainingMs: null, pausedFrom: null, pauseReason: null, restTarget: null,
  }
}

export function finishWorkoutEarly(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  const firstUnfinishedIndex = session.stage === 'rest' || (session.stage === 'paused' && session.pausedFrom === 'rest')
    ? session.restTarget?.exerciseIndex ?? session.exerciseIndex
    : session.exerciseIndex
  const remainingSteps = [] as Array<{ exerciseId: string; round: number; exerciseIndex: number }>
  for (let round = session.stage === 'rest' || (session.stage === 'paused' && session.pausedFrom === 'rest') ? session.restTarget?.setNumber ?? session.setNumber : session.setNumber; round <= session.rounds; round += 1) {
    const startIndex = round === (session.stage === 'rest' || (session.stage === 'paused' && session.pausedFrom === 'rest') ? session.restTarget?.setNumber ?? session.setNumber : session.setNumber) ? firstUnfinishedIndex : 0
    for (let index = startIndex; index < program.exercises.length; index += 1) remainingSteps.push({ exerciseId: program.exercises[index].exerciseId, round, exerciseIndex: index })
  }
  const incompleteIndices = [...new Set(remainingSteps.map((step) => step.exerciseIndex))].filter((index) => !session.completedExerciseIndices?.includes(index))
  const hasCompletedSet = (index: number) => (session.completedSets ?? []).some((set) => set.exerciseIndex === index || (set.exerciseIndex === undefined && set.exerciseId === program.exercises[index].exerciseId))
  const partial = [...new Set([...(session.partiallyCompletedExerciseIds ?? []), ...incompleteIndices.filter(hasCompletedSet).map((index) => program.exercises[index].exerciseId)])]
  const skipped = [...new Set([...session.skippedExerciseIds, ...incompleteIndices.filter((index) => !hasCompletedSet(index)).map((index) => program.exercises[index].exerciseId)])]
  const skippedStepKeys = [...new Set([...(session.skippedStepKeys ?? []), ...remainingSteps.map((step) => `${step.round}:${step.exerciseIndex}`)])]
  return finalize({ ...session, partiallyCompletedExerciseIds: partial, skippedStepKeys }, now, skipped)
}

export function workoutProgress(session: WorkoutSession, program: Program, now = Date.now()) {
  const warmupSteps = program.warmup.items.length * 2 - 1
  const transitionSteps = 1
  const totalSteps = program.exercises.length * session.rounds + warmupSteps + transitionSteps
  let doneSteps = (session.completedSets?.length ?? 0) + (session.skippedStepKeys?.length ?? 0)
  if (session.stage === 'warmup') {
    const remaining = Math.max(0, (session.timerEndsAt ?? now) - now)
    doneSteps += session.warmupIndex + Math.min(1, Math.max(0, 1 - remaining / 30_000))
  } else if (session.stage === 'warmupTransition') {
    const remaining = Math.max(0, (session.timerEndsAt ?? now) - now)
    doneSteps += session.warmupIndex + 1 + Math.min(1, Math.max(0, 1 - remaining / 5_000))
  } else if (session.stage === 'mainTransition') {
    const remaining = Math.max(0, (session.timerEndsAt ?? now) - now)
    doneSteps += warmupSteps + Math.min(1, Math.max(0, 1 - remaining / 10_000))
  } else if (session.stage === 'exercise' || session.stage === 'rest' || session.stage === 'complete') {
    doneSteps += warmupSteps + transitionSteps
  } else if (session.stage === 'paused' && (session.pausedFrom === 'exercise' || session.pausedFrom === 'rest')) {
    doneSteps += warmupSteps + transitionSteps
  } else if (session.stage === 'paused' && session.pausedFrom === 'warmup') {
    doneSteps += session.warmupIndex + Math.min(1, Math.max(0, 1 - (session.pausedRemainingMs ?? 30_000) / 30_000))
  } else if (session.stage === 'paused' && session.pausedFrom === 'warmupTransition') {
    doneSteps += session.warmupIndex + 1 + Math.min(1, Math.max(0, 1 - (session.pausedRemainingMs ?? 5_000) / 5_000))
  } else if (session.stage === 'paused' && session.pausedFrom === 'mainTransition') {
    doneSteps += warmupSteps + Math.min(1, Math.max(0, 1 - (session.pausedRemainingMs ?? 10_000) / 10_000))
  }
  if (session.stage === 'exercise' || session.stage === 'paused') {
    const pausedDuringExercise = session.stage === 'paused' && session.pausedFrom === 'exercise'
    const pausedDuringRest = session.stage === 'paused' && session.pausedFrom === 'rest'
    const activeIndex = pausedDuringRest ? session.restTarget?.exerciseIndex ?? session.exerciseIndex : session.exerciseIndex
    const activeRound = pausedDuringRest ? session.restTarget?.setNumber ?? session.setNumber : session.setNumber
    const activeStepDone = (session.completedSets ?? []).some((set) => set.exerciseIndex === activeIndex && set.setNumber === activeRound)
      || (session.skippedStepKeys ?? []).includes(`${activeRound}:${activeIndex}`)
    if (!activeStepDone) {
      if (session.stage === 'exercise' || pausedDuringExercise) {
        const plan = program.exercises[activeIndex]
        if (plan.tracking.kind === 'timer') {
          const remaining = session.stage === 'paused' ? session.pausedRemainingMs ?? 0 : Math.max(0, (session.timerEndsAt ?? now) - now)
          const duration = scaledSeconds(plan.tracking.seconds, session.intensityPercent) * 1000
          doneSteps += Math.min(1, Math.max(0, 1 - remaining / duration))
        } else if (plan.tracking.perSide && typeof session.counts !== 'number') {
          doneSteps += ((session.counts.left + session.counts.right) / (plan.tracking.target * 2))
        } else if (typeof session.counts === 'number') {
          doneSteps += session.counts / plan.tracking.target
        }
      }
    }
  }
  return Math.min(100, Math.round((doneSteps / totalSteps) * 100))
}

export function formatWorkoutClock(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0')
  const seconds = (totalSeconds % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}
