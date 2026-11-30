import { programList } from '../../data/programs'
import { PageIntro } from '../../shared/components/PageIntro'
import { activityInRecentDays, completedWeekStreak, formatTrainingDuration } from '../history/workoutHistory'
import { useWorkoutHistory } from '../history/useWorkoutHistory'
import '../history/history.css'

export function StatisticsPage() {
  const { records, error } = useWorkoutHistory()
  const completed = records.filter((record) => record.completion === 'complete')
  const totalSeconds = records.reduce((sum, record) => sum + record.durationSeconds, 0)
  const totalMinutes = Math.floor(totalSeconds / 60)

  return <>
    <PageIntro eyebrow="ТВІЙ ШЛЯХ · КРОК ЗА КРОКОМ" title="Статистика" description="Усі маленькі кроки складуться у велику звичку." />
    {error && <p className="history-storage-warning" role="status">{error}</p>}
    {records.length === 0 ? <section className="history-empty-page"><span className="history-empty-icon">↗</span><p className="eyebrow">ТУТ ПОЧИНАЄТЬСЯ ТВОЯ ІСТОРІЯ</p><h2>Поки що немає тренувань</h2><p>Після першого заняття тут з’являться час у русі, активність і твоя серія тренувальних тижнів.</p><a className="button button-dark" href="#/programs">Обрати перше тренування <span aria-hidden="true">→</span></a></section> : <>
      <section className="history-metric-grid" aria-label="Загальна статистика">
        <article className="history-metric"><span>Усього занять</span><strong>{records.length}</strong><small>включно з перерваними</small></article>
        <article className="history-metric"><span>Повністю завершено</span><strong>{completed.length}</strong><small>з усіх тренувань</small></article>
        <article className="history-metric"><span>Загальний час</span><strong>{totalMinutes}<small> хв</small></strong><small>{formatTrainingDuration(totalSeconds)} у русі</small></article>
      </section>
      <section className="history-panel stats-detail-panel">
        <div className="panel-heading"><div><p className="eyebrow">РЕГУЛЯРНІСТЬ</p><h2>Твій ритм</h2></div></div>
        <div className="stats-rhythm-grid"><div><span>За останні 7 днів</span><strong>{activityInRecentDays(records, 7)}</strong><small>занять</small></div><div><span>За останні 30 днів</span><strong>{activityInRecentDays(records, 30)}</strong><small>занять</small></div><div><span>Серія тренувальних тижнів</span><strong>{completedWeekStreak(records)}</strong><small>тижнів поспіль</small></div></div>
      </section>
      <section className="history-panel stats-detail-panel">
        <div className="panel-heading"><div><p className="eyebrow">ПРОГРАМИ</p><h2>Розподіл занять</h2></div></div>
        <div className="program-count-list">{programList.map((program) => <div key={program.id}><span className={`history-program-letter tone-${program.tone}`}>{program.letter}</span><span>{program.title}</span><strong>{records.filter((record) => record.programId === program.id).length}</strong></div>)}</div>
      </section>
      <a className="subtle-link history-all-link" href="#/history">Переглянути історію тренувань <span aria-hidden="true">→</span></a>
    </>}
  </>
}
