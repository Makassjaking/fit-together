import { useState } from 'react'
import { exercisesById } from '../../data/exercises'
import { programs } from '../../data/programs'
import { PageIntro } from '../../shared/components/PageIntro'
import { deleteWorkoutHistoryRecord, formatTrainingDuration } from './workoutHistory'
import { useWorkoutHistory } from './useWorkoutHistory'
import './history.css'

const dateTime = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const historicalExerciseName = (id: string) => id === 'wall-push-up' ? 'Віджимання від стіни' : exercisesById[id]?.name ?? 'Невідома вправа'

export function HistoryPage() {
  const { records, error } = useWorkoutHistory()
  const [actionError, setActionError] = useState<string | null>(null)

  const removeRecord = (id: string) => {
    if (!window.confirm('Видалити цей запис тренування? Цю дію не можна скасувати.')) return
    const result = deleteWorkoutHistoryRecord(id)
    setActionError(result.ok ? null : result.error)
  }

  return <>
    <PageIntro eyebrow="ТВОЇ КРОКИ · ТВОЯ ІСТОРІЯ" title="Історія" description="Переглядай заняття, відзначай регулярність і повертайся до своїх результатів." />
    {(error || actionError) && <p className="history-storage-warning" role="status">{actionError ?? error}</p>}
    {records.length === 0 ? <section className="history-empty-page"><span className="history-empty-icon">◷</span><p className="eyebrow">ТУТ ПОЧИНАЄТЬСЯ ТВОЯ ІСТОРІЯ</p><h2>Поки що немає тренувань</h2><p>Коли завершиш перше заняття, воно з’явиться тут разом із деталями виконання.</p><a className="button button-dark" href="#/programs">Обрати перше тренування <span aria-hidden="true">→</span></a></section> : <section className="history-record-list" aria-label="Список тренувань">
      {records.map((record) => {
        const program = programs[record.programId]
        const completedExerciseCount = record.completedExerciseIndices?.length ?? record.completedExerciseIds.length
        return <details className="history-record" key={record.id}>
          <summary>
            <span className={`history-program-letter tone-${program.tone}`}>{program.letter}</span>
            <span className="history-record-main"><strong>{program.title}</strong><time dateTime={new Date(record.finishedAt).toISOString()}>{dateTime.format(record.finishedAt)}</time></span>
            <span className="history-record-meta"><b>{formatTrainingDuration(record.durationSeconds)}</b><small className={record.completion === 'complete' ? 'history-status-complete' : 'history-status-interrupted'}>{record.completion === 'complete' ? 'Завершено' : 'Перервано'}</small></span>
            <span className="history-record-chevron" aria-hidden="true">⌄</span>
          </summary>
          <div className="history-record-details">
            <div className="history-record-summary"><span>Завершено вправ <b>{completedExerciseCount} / {program.exercises.length}</b></span><span>Кола <b>{record.rounds ?? '—'}</b></span><span>Збільшення часу <b>+{record.intensityPercent ?? 0}%</b></span><span>Частково виконано <b>{record.partiallyCompletedExerciseIds?.length ?? 0}</b></span><span>Пропущено <b>{record.skippedExerciseIds.length}</b></span><span>Завершено етапів <b>{record.completedSets.length}</b></span></div>
            <h3>Виконані етапи</h3>
            {record.completedSets.length ? <ul>{record.completedSets.map((set, index) => {
              const exerciseName = historicalExerciseName(set.exerciseId)
              const dose = set.repetitions === null ? `${set.durationSeconds ?? 0} с` : typeof set.repetitions === 'number' ? `${set.repetitions} повторень` : `${set.repetitions.left} + ${set.repetitions.right} повторень на сторони`
              return <li key={`${set.exerciseIndex ?? set.exerciseId}-${set.setNumber}-${index}`}><span>{exerciseName}</span><small>Коло {set.setNumber} · {dose}</small></li>
            })}</ul> : <p className="history-no-sets">Підходи ще не були завершені.</p>}
            {(record.partiallyCompletedExerciseIds?.length ?? 0) > 0 && <p className="history-skipped-detail"><strong>Частково виконано:</strong> {record.partiallyCompletedExerciseIds.map(historicalExerciseName).join(', ')}</p>}
            {record.skippedExerciseIds.length > 0 && <p className="history-skipped-detail"><strong>Пропущені вправи:</strong> {record.skippedExerciseIds.map(historicalExerciseName).join(', ')}</p>}
            <button className="history-delete-button" type="button" onClick={() => removeRecord(record.id)}>Видалити запис</button>
          </div>
        </details>
      })}
    </section>}
  </>
}
