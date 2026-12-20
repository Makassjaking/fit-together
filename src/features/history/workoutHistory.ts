import { programs, type ProgramId } from '../../data/programs'
import type { WorkoutSession } from '../workout/workoutSession'

export type WorkoutRepetitionCount = number | { left: number; right: number }

export type WorkoutSetResult = {
  exerciseId: string
  exerciseIndex?: number
  setNumber: number
  repetitions: WorkoutRepetitionCount | null
  durationSeconds: number | null
}

export type WorkoutHistoryRecord = {
  id: string
  startedAt: number
  finishedAt: number
  programId: ProgramId
  durationSeconds: number
  completedExerciseIds: string[]
  partiallyCompletedExerciseIds: string[]
  skippedExerciseIds: string[]
  completedSets: WorkoutSetResult[]
  rounds?: number
  intensityPercent?: number
  completedExerciseIndices?: number[]
  completion: 'complete' | 'interrupted'
}

export type WorkoutHistoryState = { records: WorkoutHistoryRecord[]; error: string | null }

export const WORKOUT_HISTORY_KEY = 'fit-together.workout-history.v1'
export const WORKOUT_HISTORY_EVENT = 'fit-together:workout-history-change'

export function createWorkoutHistoryRecord(session: WorkoutSession): WorkoutHistoryRecord | null {
  if (session.stage !== 'complete' || session.finishedAt === null) return null
  const fullyCompleted = session.skippedExerciseIds.length === 0 && (session.partiallyCompletedExerciseIds?.length ?? 0) === 0 && programs[session.programId].exercises.every((_, index) =>
    session.completedExerciseIndices?.includes(index) ?? session.completedExerciseIds.length === programs[session.programId].exercises.length)
  return {
    id: session.sessionId,
    startedAt: session.startedAt,
    finishedAt: session.finishedAt,
    programId: session.programId,
    durationSeconds: Math.floor(session.activeElapsedMs / 1000),
    completedExerciseIds: [...session.completedExerciseIds],
    partiallyCompletedExerciseIds: [...(session.partiallyCompletedExerciseIds ?? [])],
    skippedExerciseIds: [...session.skippedExerciseIds],
    completedSets: [...session.completedSets],
    rounds: session.rounds,
    intensityPercent: session.intensityPercent,
    completedExerciseIndices: [...(session.completedExerciseIndices ?? [])],
    completion: fullyCompleted ? 'complete' : 'interrupted',
  }
}

function isCount(value: unknown): value is WorkoutRepetitionCount {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0
  if (!value || typeof value !== 'object') return false
  const sides = value as { left?: unknown; right?: unknown }
  return typeof sides.left === 'number' && Number.isFinite(sides.left) && sides.left >= 0
    && typeof sides.right === 'number' && Number.isFinite(sides.right) && sides.right >= 0
}

function isRecord(value: unknown): value is WorkoutHistoryRecord {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<WorkoutHistoryRecord>
  return typeof item.id === 'string' && item.id.length > 0
    && typeof item.startedAt === 'number' && Number.isFinite(item.startedAt)
    && typeof item.finishedAt === 'number' && Number.isFinite(item.finishedAt)
    && typeof item.programId === 'string' && Object.prototype.hasOwnProperty.call(programs, item.programId)
    && typeof item.durationSeconds === 'number' && Number.isFinite(item.durationSeconds) && item.durationSeconds >= 0
    && Array.isArray(item.completedExerciseIds) && item.completedExerciseIds.every((id) => typeof id === 'string')
    && (item.partiallyCompletedExerciseIds === undefined || (Array.isArray(item.partiallyCompletedExerciseIds) && item.partiallyCompletedExerciseIds.every((id) => typeof id === 'string')))
    && Array.isArray(item.skippedExerciseIds) && item.skippedExerciseIds.every((id) => typeof id === 'string')
    && Array.isArray(item.completedSets) && item.completedSets.every((set) => set && typeof set.exerciseId === 'string'
      && (set.exerciseIndex === undefined || (typeof set.exerciseIndex === 'number' && Number.isInteger(set.exerciseIndex) && set.exerciseIndex >= 0))
      && typeof set.setNumber === 'number' && (set.repetitions === null || isCount(set.repetitions))
      && (set.durationSeconds === null || (typeof set.durationSeconds === 'number' && Number.isFinite(set.durationSeconds) && set.durationSeconds >= 0)))
    && (item.rounds === undefined || item.rounds === 1 || item.rounds === 2)
    && (item.completedExerciseIndices === undefined || (Array.isArray(item.completedExerciseIndices) && item.completedExerciseIndices.every((index) => Number.isInteger(index) && index >= 0)))
    && (item.completion === 'complete' || item.completion === 'interrupted')
}

export function readWorkoutHistory(): WorkoutHistoryState {
  try {
    const raw = window.localStorage.getItem(WORKOUT_HISTORY_KEY)
    if (!raw) return { records: [], error: null }
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return { records: [], error: 'Збережена історія пошкоджена. Нові заняття зберігатимуться окремо.' }
    const valid = value.filter(isRecord).map((record) => {
      const completedIds = new Set(record.completedExerciseIds)
      const setExerciseIds = new Set(record.completedSets.map((set) => set.exerciseId))
      const partialIds = new Set((record.partiallyCompletedExerciseIds ?? record.skippedExerciseIds.filter((id) => setExerciseIds.has(id)))
        .filter((id) => !completedIds.has(id)))
      return {
        ...record,
        partiallyCompletedExerciseIds: [...partialIds],
        skippedExerciseIds: record.skippedExerciseIds.filter((id) => !completedIds.has(id) && !partialIds.has(id)),
      }
    })
    const records = Array.from(new Map(valid.map((record) => [record.id, record])).values())
      .sort((a, b) => b.finishedAt - a.finishedAt)
    return { records, error: valid.length === value.length ? null : 'Частина пошкоджених записів історії пропущена.' }
  } catch {
    return { records: [], error: 'Не вдалося прочитати історію з цього браузера.' }
  }
}

export function saveWorkoutHistoryRecord(record: WorkoutHistoryRecord): { ok: boolean; error: string | null } {
  const existing = readWorkoutHistory()
  if (existing.error) return { ok: false, error: existing.error }
  try {
    const records = [record, ...existing.records.filter((item) => item.id !== record.id)]
      .sort((a, b) => b.finishedAt - a.finishedAt)
    window.localStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(records))
    window.dispatchEvent(new CustomEvent(WORKOUT_HISTORY_EVENT))
    return { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Браузер не зміг зберегти результат. Перевір вільне місце та налаштування сховища.' }
  }
}

export function deleteWorkoutHistoryRecord(id: string): { ok: boolean; error: string | null } {
  const existing = readWorkoutHistory()
  if (existing.error) return { ok: false, error: existing.error }
  try {
    window.localStorage.setItem(WORKOUT_HISTORY_KEY, JSON.stringify(existing.records.filter((record) => record.id !== id)))
    window.dispatchEvent(new CustomEvent(WORKOUT_HISTORY_EVENT))
    return { ok: true, error: null }
  } catch {
    return { ok: false, error: 'Не вдалося видалити запис. Спробуй ще раз.' }
  }
}

export function completedWeekStreak(records: WorkoutHistoryRecord[], now = new Date()) {
  const completedWeeks = new Set(records.filter((record) => record.completion === 'complete').map((record) => {
    const date = new Date(record.finishedAt)
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    return date.getTime()
  }))

  const currentWeek = new Date(now)
  currentWeek.setHours(0, 0, 0, 0)
  currentWeek.setDate(currentWeek.getDate() - ((currentWeek.getDay() + 6) % 7))
  if (!completedWeeks.has(currentWeek.getTime())) currentWeek.setDate(currentWeek.getDate() - 7)

  let streak = 0
  while (completedWeeks.has(currentWeek.getTime())) {
    streak += 1
    currentWeek.setDate(currentWeek.getDate() - 7)
  }
  return streak
}

export function activityInRecentDays(records: WorkoutHistoryRecord[], days: 7 | 30, now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  return records.filter((record) => record.finishedAt >= start.getTime() && record.finishedAt <= now.getTime()).length
}

export function formatTrainingDuration(seconds: number) {
  const minutes = Math.floor(Math.max(0, seconds) / 60)
  const remainingSeconds = Math.max(0, seconds) % 60
  return minutes ? `${minutes} хв${remainingSeconds ? ` ${remainingSeconds} с` : ''}` : `${remainingSeconds} с`
}
