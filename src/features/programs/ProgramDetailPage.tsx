import { exercisesById } from '../../data/exercises'
import { estimateProgramSeconds, formatDuration, type Program } from '../../data/programs'
import { Icon } from '../../shared/components/Icon'
import { PageIntro } from '../../shared/components/PageIntro'
import './programs.css'

function ExerciseStep({ plan, index, sets, restBetweenSetsSeconds }: {
  plan: Program['exercises'][number]
  index: number
  sets: number
  restBetweenSetsSeconds: number
}) {
  const exercise = exercisesById[plan.exerciseId]

  return <article className="plan-exercise-card">
    <div className="plan-exercise-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} loading="lazy" /></div>
    <div className="plan-exercise-content">
      <div className="plan-exercise-heading"><span className="plan-step-number">{String(index + 1).padStart(2, '0')}</span><div><p className="eyebrow">{exercise.groups[0]}</p><h3>{exercise.name}</h3></div></div>
      <p className="plan-exercise-summary">{exercise.summary}</p>
      <div className="plan-dose-row"><span><strong>{sets} ×</strong> {plan.prescription}</span><span><strong>{restBetweenSetsSeconds} с</strong> між підходами</span></div>
      {!plan.fromCatalog && <p className="plan-dose-note">Помірна доза лише для першого місяця; каталог вправ не змінено.</p>}
      <details className="plan-technique"><summary>Техніка та дихання</summary><p><strong>Початок:</strong> {exercise.startingPosition}</p><ol>{exercise.steps.map((step) => <li key={step}>{step}</li>)}</ol><p><strong>Дихання:</strong> {exercise.breathing}</p><p><strong>Безпека:</strong> {exercise.safety}</p></details>
      <a className="plan-exercise-link" href={`#/exercises/${exercise.id}`}>Відкрити картку вправи <Icon name="arrow" size={14} /></a>
    </div>
  </article>
}

function PlanBlock({ block }: { block: Program['warmup'] }) {
  return <section className="plan-block"><div className="plan-block-heading"><div><p className="eyebrow">{block.duration}</p><h3>{block.title}</h3></div><span className="plan-block-mark" aria-hidden="true">✓</span></div><ol>{block.items.map((item) => <li key={item}>{item}</li>)}</ol></section>
}

export function ProgramDetailPage({ program }: { program: Program }) {
  const sets = 2
  const earlyDuration = estimateProgramSeconds(program, 'weeks1to2')
  const lateDuration = estimateProgramSeconds(program, 'weeks3to4')

  return <>
    <a className="back-link" href="#/programs">← Усі тренування</a>
    <PageIntro eyebrow={`ПРОГРАМА ${program.letter} · ${program.focus.toUpperCase()}`} title={program.title} description={program.description} />
    <section className={`program-overview tone-${program.tone}`}>
      <div className="overview-top"><span className="program-letter">{program.letter}</span><span className="program-time"><Icon name="clock" size={15} /> {formatDuration(lateDuration)} – {formatDuration(earlyDuration)}</span></div>
      <h2>Тренуємося удвох,<br />у комфортному темпі.</h2>
      <p>Перший місяць: два підходи на вправу, спільний план для обох учасників і рухи без обов’язкових стрибків.</p>
      <div className="overview-tags"><span><Icon name="people" size={16} /> Для двох</span><span><Icon name="leaf" size={16} /> Без обладнання</span><span><Icon name="spark" size={16} /> Перший місяць</span></div>
      <a className="button button-dark program-start-button" href={`#/workout/${program.id}`}>Почати тренування <Icon name="arrow" size={16} /></a>
    </section>

    <section className="plan-schedule" aria-label="Тижневий розклад">
      <div><p className="eyebrow">ТРИ ЗАНЯТТЯ НА ТИЖДЕНЬ</p><h2>Між тренуваннями — відновлення</h2></div>
      <div className="plan-week"><span><b>Пн</b> · A</span><i>відпочинок</i><span><b>Ср</b> · B</span><i>відпочинок</i><span><b>Пт</b> · C</span><i>відновлення</i></div>
    </section>

    <section className="plan-blocks"><PlanBlock block={program.warmup} /><PlanBlock block={program.cooldown} /></section>

    <section className="plan-exercises-section">
      <div className="section-title-row"><div><p className="eyebrow">ОСНОВНИЙ БЛОК · {program.exercises.length} ВПРАВ</p><h2>Послідовність заняття</h2></div><span className="status-badge"><i /> {sets} підходи</span></div>
      <p className="plan-rest-note">Виконуйте обидва підходи вправи, перш ніж переходити до наступної. Відпочинок між вправами — {program.restBetweenExercisesSeconds} секунд; якщо дихання ще не відновилося, зробіть довшу паузу.</p>
      <div className="plan-exercise-list">{program.exercises.map((plan, index) => <ExerciseStep key={plan.exerciseId} plan={plan} index={index} sets={sets} restBetweenSetsSeconds={program.rests.weeks3to4} />)}</div>
    </section>

    <section className="plan-duration-panel">
      <div><p className="eyebrow">РОЗРАХУНОК ЧАСУ</p><h2>Тривалість одного заняття</h2></div>
      <div className="plan-duration-phases"><div><span>Тижні 1–2</span><strong>{formatDuration(earlyDuration)}</strong><small>відпочинок {program.rests.weeks1to2} с між підходами</small></div><div><span>Тижні 3–4</span><strong>{formatDuration(lateDuration)}</strong><small>відпочинок 45 с між підходами</small></div></div>
      <p>Розрахунок включає 7 хв розминки, 6 хв завершення, 2 хв на підготовку, два підходи кожної вправи, відпочинок між підходами й 30 секунд між вправами. Повторення оцінено в середньому по 3 секунди; фактичний час залежатиме від темпу й потреби у довшому відновленні.</p>
    </section>
  </>
}
