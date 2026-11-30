import { programs, type Program, type ProgramId, type ProgramExercise } from '../../data/programs'
import type { WorkoutSetResult } from '../history/workoutHistory'

export type WorkoutStage = 'exercise' | 'rest' | 'paused' | 'complete'
export type WorkoutCounts = number | { left: number; right: number }

export type WorkoutSession = {
  version: 2
  sessionId: string
  programId: ProgramId
  stage: WorkoutStage
  exerciseIndex: number
  setNumber: number
  counts: WorkoutCounts
  completedExerciseIds: string[]
  partiallyCompletedExerciseIds: string[]
  skippedExerciseIds: string[]
  completedSets: WorkoutSetResult[]
  startedAt: number
  finishedAt: number | null
  activeElapsedMs: number
  activeSince: number | null
  timerEndsAt: number | null
  pausedRemainingMs: number | null
  pausedFrom: 'exercise' | 'rest' | null
  pauseReason: 'manual' | 'background' | null
  restTarget: { exerciseIndex: number; setNumber: number } | null
}

export const WORKOUT_STORAGE_KEY = 'fit-together.active-workout.v1'
export const WORKOUT_SESSION_EVENT = 'fit-together:workout-session-change'
const SETS_PER_EXERCISE = 2

export function readWorkoutSession(): WorkoutSession | null {
  try {
    const raw = window.localStorage.getItem(WORKOUT_STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Record<string, unknown>
    const programId = value.programId
    if ((value.version !== 1 && value.version !== 2) || typeof programId !== 'string' || !Object.prototype.hasOwnProperty.call(programs, programId) || typeof value.stage !== 'string' || !['exercise', 'rest', 'paused', 'complete'].includes(value.stage)) return null
    const parsed = value as unknown as Partial<WorkoutSession>
    return {
      ...parsed,
      version: 2,
      programId: programId as ProgramId,
      sessionId: typeof value.sessionId === 'string' ? value.sessionId : `${programId}-${typeof value.startedAt === 'number' ? value.startedAt : Date.now()}`,
      partiallyCompletedExerciseIds: Array.isArray(value.partiallyCompletedExerciseIds) ? value.partiallyCompletedExerciseIds : [],
      completedSets: Array.isArray(value.completedSets) ? value.completedSets : [],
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

function timerDeadline(plan: ProgramExercise, now: number) {
  return plan.tracking.kind === 'timer' ? now + plan.tracking.seconds * 1000 : null
}

export function createWorkoutSession(programId: ProgramId, now = Date.now()): WorkoutSession {
  const first = programs[programId].exercises[0]
  const sessionId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `${programId}-${crypto.randomUUID()}`
    : `${programId}-${now}-${Math.random().toString(36).slice(2)}`
  return {
    version: 2, sessionId, programId, stage: 'exercise', exerciseIndex: 0, setNumber: 1, counts: emptyCounts(first),
    completedExerciseIds: [], partiallyCompletedExerciseIds: [], skippedExerciseIds: [], completedSets: [], startedAt: now, finishedAt: null,
    activeElapsedMs: 0, activeSince: now, timerEndsAt: timerDeadline(first, now), pausedRemainingMs: null,
    pausedFrom: null, pauseReason: null, restTarget: null,
  }
}

export function elapsedWorkoutMs(session: WorkoutSession, now = Date.now()) {
  return session.activeElapsedMs + (session.activeSince === null ? 0 : Math.max(0, now - session.activeSince))
}

function finalize(session: WorkoutSession, now: number, skippedExerciseIds = session.skippedExerciseIds): WorkoutSession {
  return {
    ...session, stage: 'complete', finishedAt: now, activeElapsedMs: elapsedWorkoutMs(session, now), activeSince: null,
    timerEndsAt: null, pausedRemainingMs: null, pausedFrom: null, pauseReason: null, restTarget: null,
    skippedExerciseIds: [...new Set(skippedExerciseIds)],
  }
}

export function pauseWorkout(session: WorkoutSession, now = Date.now(), reason: 'manual' | 'background' = 'manual'): WorkoutSession {
  if (session.stage !== 'exercise' && session.stage !== 'rest') return session
  return {
    ...session, stage: 'paused', pausedFrom: session.stage, pauseReason: reason,
    pausedRemainingMs: session.timerEndsAt === null ? null : Math.max(0, session.timerEndsAt - now),
    activeElapsedMs: elapsedWorkoutMs(session, now), activeSince: null, timerEndsAt: null,
  }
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

  const lastSet = session.setNumber >= SETS_PER_EXERCISE
  const completedSet: WorkoutSetResult = {
    exerciseId: current.exerciseId,
    setNumber: session.setNumber,
    repetitions: current.tracking.kind === 'repetitions' ? session.counts : null,
    durationSeconds: current.tracking.kind === 'timer' ? current.tracking.seconds : null,
  }
  const completedSets = [...(session.completedSets ?? []), completedSet]
  const completedExerciseIds = lastSet && !session.completedExerciseIds.includes(current.exerciseId)
    ? [...session.completedExerciseIds, current.exerciseId]
    : session.completedExerciseIds
  if (lastSet && session.exerciseIndex === program.exercises.length - 1) return finalize({ ...session, completedExerciseIds, completedSets }, now)

  const next = lastSet
    ? { exerciseIndex: session.exerciseIndex + 1, setNumber: 1 }
    : { exerciseIndex: session.exerciseIndex, setNumber: session.setNumber + 1 }
  return {
    ...session, stage: 'rest', completedExerciseIds, completedSets, restTarget: next,
    timerEndsAt: now + program.rests.weeks1to2 * 1000, pausedRemainingMs: null,
    counts: emptyCounts(program.exercises[next.exerciseIndex]),
  }
}

export function continueAfterRest(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage !== 'rest' || !session.restTarget) return session
  const { exerciseIndex, setNumber } = session.restTarget
  const plan = program.exercises[exerciseIndex]
  return {
    ...session, stage: 'exercise', exerciseIndex, setNumber, counts: emptyCounts(plan),
    timerEndsAt: timerDeadline(plan, now), pausedRemainingMs: null, restTarget: null,
  }
}

export function skipWorkoutStep(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  if (session.stage === 'paused') {
    const resumed = resumeWorkout(session, now)
    const skipped = skipWorkoutStep(resumed, program, now)
    return skipped.stage === 'complete' ? skipped : pauseWorkout(skipped, now, session.pauseReason ?? 'manual')
  }
  if (session.stage === 'rest') return continueAfterRest(session, program, now)
  if (session.stage !== 'exercise') return session

  const currentId = program.exercises[session.exerciseIndex].exerciseId
  const hasCompletedSet = (session.completedSets ?? []).some((set) => set.exerciseId === currentId)
  const partial = hasCompletedSet && !session.completedExerciseIds.includes(currentId)
    ? [...new Set([...(session.partiallyCompletedExerciseIds ?? []), currentId])]
    : session.partiallyCompletedExerciseIds ?? []
  const skipped = session.completedExerciseIds.includes(currentId) || hasCompletedSet
    ? session.skippedExerciseIds
    : [...session.skippedExerciseIds, currentId]
  const nextIndex = session.exerciseIndex + 1
  if (nextIndex >= program.exercises.length) return finalize({ ...session, partiallyCompletedExerciseIds: partial }, now, skipped)
  const nextPlan = program.exercises[nextIndex]
  return {
    ...session, stage: 'exercise', exerciseIndex: nextIndex, setNumber: 1, counts: emptyCounts(nextPlan),
    completedExerciseIds: session.completedExerciseIds, partiallyCompletedExerciseIds: partial, skippedExerciseIds: skipped,
    timerEndsAt: timerDeadline(nextPlan, now), pausedRemainingMs: null, pausedFrom: null, pauseReason: null, restTarget: null,
  }
}

export function finishWorkoutEarly(session: WorkoutSession, program: Program, now = Date.now()): WorkoutSession {
  const firstUnfinishedIndex = session.stage === 'rest' || (session.stage === 'paused' && session.pausedFrom === 'rest')
    ? session.restTarget?.exerciseIndex ?? session.exerciseIndex
    : session.exerciseIndex
  const remaining = program.exercises.slice(firstUnfinishedIndex).map((exercise) => exercise.exerciseId)
  const incomplete = remaining.filter((id) => !session.completedExerciseIds.includes(id))
  const hasCompletedSet = (id: string) => (session.completedSets ?? []).some((set) => set.exerciseId === id)
  const partial = [...new Set([...(session.partiallyCompletedExerciseIds ?? []), ...incomplete.filter(hasCompletedSet)])]
  const skipped = [...new Set([...session.skippedExerciseIds, ...incomplete.filter((id) => !hasCompletedSet(id))])]
  return finalize({ ...session, partiallyCompletedExerciseIds: partial }, now, skipped)
}

export function workoutProgress(session: WorkoutSession, program: Program, now = Date.now()) {
  const totalSteps = program.exercises.length * SETS_PER_EXERCISE
  const skippedSteps = session.skippedExerciseIds.length * SETS_PER_EXERCISE
  let doneSteps = session.completedExerciseIds.length * SETS_PER_EXERCISE + skippedSteps
  if (session.stage === 'exercise' || session.stage === 'paused') {
    const pausedDuringExercise = session.stage === 'paused' && session.pausedFrom === 'exercise'
    const pausedDuringRest = session.stage === 'paused' && session.pausedFrom === 'rest'
    const activeIndex = pausedDuringRest ? session.restTarget?.exerciseIndex ?? session.exerciseIndex : session.exerciseIndex
    const activeSet = pausedDuringRest ? session.restTarget?.setNumber ?? session.setNumber : session.setNumber
    if (!session.completedExerciseIds.includes(program.exercises[activeIndex].exerciseId)) {
      doneSteps += Math.max(0, (activeSet - 1))
      if (session.stage === 'exercise' || pausedDuringExercise) {
        const plan = program.exercises[activeIndex]
        if (plan.tracking.kind === 'timer') {
          const remaining = session.stage === 'paused' ? session.pausedRemainingMs ?? 0 : Math.max(0, (session.timerEndsAt ?? now) - now)
          doneSteps += Math.min(1, Math.max(0, 1 - remaining / (plan.tracking.seconds * 1000)))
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
