import { exercisesById } from '../../data/exercises'
import { estimateProgramSeconds, formatDuration, type Program } from '../../data/programs'
import { Icon } from '../../shared/components/Icon'
import { PageIntro } from '../../shared/components/PageIntro'
import './programs.css'

function ExerciseStep({ plan, index, earlyRounds, lateRounds }: {
  plan: Program['exercises'][number]
  index: number
  earlyRounds: number
  lateRounds: number
}) {
  const exercise = exercisesById[plan.exerciseId]

  return <article className="plan-exercise-card">
    <div className="plan-exercise-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} loading="lazy" /></div>
    <div className="plan-exercise-content">
      <div className="plan-exercise-heading"><span className="plan-step-number">{String(index + 1).padStart(2, '0')}</span><div><p className="eyebrow">{exercise.groups[0]}</p><h3>{exercise.name}</h3></div></div>
      <p className="plan-exercise-summary">{exercise.summary}</p>
      <div className="plan-dose-row"><span><strong>{earlyRounds} коло (тиж. 1–2) / {lateRounds} кола (тиж. 3–4)</strong><br />{plan.prescription}</span><span><strong>{plan.restAfterSeconds} с</strong> {plan.activeRecoveryAfter ? 'легкої ходи після вправи' : 'відпочинку після вправи'}</span></div>
      {!plan.fromCatalog && <p className="plan-dose-note">Таймер цієї програми; у каталозі наведено часовий еквівалент попереднього дозування.</p>}
      <details className="plan-technique"><summary>Техніка та дихання</summary><p><strong>Початок:</strong> {exercise.startingPosition}</p><ol>{exercise.steps.map((step) => <li key={step}>{step}</li>)}</ol><p><strong>Дихання:</strong> {exercise.breathing}</p><p><strong>Безпека:</strong> {exercise.safety}</p></details>
      <a className="plan-exercise-link" href={`#/exercises/${exercise.id}`}>Відкрити картку вправи <Icon name="arrow" size={14} /></a>
    </div>
  </article>
}

function PlanBlock({ block }: { block: Program['warmup'] }) {
  const isWarmup = block.title.toLocaleLowerCase('uk').includes('розминка')
  return <section className="plan-block"><div className="plan-block-heading"><div><p className="eyebrow">{block.duration}</p><h3>{block.title}</h3></div><span className="plan-block-mark" aria-hidden="true">✓</span></div><ol>{block.items.map((item, index) => <li key={item}>{block.illustrationPaths?.[index] && <img className="plan-warmup-image" src={block.illustrationPaths[index]} alt="" loading="lazy" />}<span>{item}</span></li>)}</ol>{isWarmup && <p className="plan-dose-note">Рухайся плавно, без ривків і болю, не збільшуй амплітуду до максимуму. Дихай рівномірно; якщо з’являється біль або запаморочення, припини рух.</p>}</section>
}

export function ProgramDetailPage({ program }: { program: Program }) {
  const earlyRounds = program.rounds.weeks1to2
  const lateRounds = program.rounds.weeks3to4
  const earlyDuration = estimateProgramSeconds(program, 'weeks1to2')
  const lateDuration = estimateProgramSeconds(program, 'weeks3to4')

  return <>
    <a className="back-link" href="#/programs">← Усі тренування</a>
    <PageIntro eyebrow={`ПРОГРАМА ${program.letter} · ${program.focus.toUpperCase()}`} title={program.title} description={program.description} />
    <section className={`program-overview tone-${program.tone}`}>
      <div className="overview-top"><span className="program-letter">{program.letter}</span><span className="program-time"><Icon name="clock" size={15} /> {formatDuration(earlyDuration)} – {formatDuration(lateDuration)}</span></div>
      <h2>Тренуємося удвох,<br />у комфортному темпі.</h2>
      <p>Перший місяць: кількість кіл зростає поступово, спільний план для обох учасників і рухи без обов’язкових стрибків.</p>
      <div className="overview-tags"><span><Icon name="people" size={16} /> Для двох</span><span><Icon name="leaf" size={16} /> Без обладнання</span><span><Icon name="spark" size={16} /> Перший місяць</span></div>
      <a className="button button-dark program-start-button" href={`#/workout/${program.id}`}>Почати тренування <Icon name="arrow" size={16} /></a>
    </section>

    <section className="plan-schedule" aria-label="Тижневий розклад">
      <div><p className="eyebrow">ТРИ ЗАНЯТТЯ НА ТИЖДЕНЬ</p><h2>Між тренуваннями — відновлення</h2></div>
      <div className="plan-week"><span><b>Пн</b> · A</span><i>відпочинок</i><span><b>Ср</b> · B</span><i>відпочинок</i><span><b>Пт</b> · C</span><i>відновлення</i></div>
    </section>

    <section className="plan-blocks"><PlanBlock block={program.warmup} /><PlanBlock block={program.cooldown} /></section>

    <section className="plan-exercises-section">
      <div className="section-title-row"><div><p className="eyebrow">ОСНОВНИЙ БЛОК · {program.exercises.length} ВПРАВ</p><h2>Послідовність заняття</h2></div><span className="status-badge"><i /> 1–2 кола</span></div>
      <p className="plan-rest-note">Виконуйте вправи послідовно. Після позначених легших вправ коротку паузу замінено спокійною ходою на місці; після інтенсивних вправ і між колами залишено звичайний відпочинок. Тривалість пауз після вправ — 15–30 секунд. У тижні 1–2 — одне коло, у тижні 3–4 — два.</p>
      <div className="plan-exercise-list">{program.exercises.map((plan, index) => <ExerciseStep key={plan.exerciseId} plan={plan} index={index} earlyRounds={earlyRounds} lateRounds={lateRounds} />)}</div>
    </section>

    <section className="plan-duration-panel">
      <div><p className="eyebrow">РОЗРАХУНОК ЧАСУ</p><h2>Тривалість одного заняття</h2></div>
      <div className="plan-duration-phases"><div><span>Тижні 1–2 · 1 коло</span><strong>{formatDuration(earlyDuration)}</strong><small>пауза 15–30 с після вправ</small></div><div><span>Тижні 3–4 · 2 кола</span><strong>{formatDuration(lateDuration)}</strong><small>{program.restBetweenRoundsSeconds} с між колами</small></div></div>
      <p>Розрахунок враховує 4 хвилини рухів універсальної розминки та сім переходів по 5 секунд (разом 4 хв 35 с), 4 хв заминки, час дозування, індивідуальні паузи 15–30 секунд після вправ і {program.restBetweenRoundsSeconds} секунд між колами. Часовий еквівалент попереднього дозування розраховано приблизно по 4 секунди на рух; фактичний темп обирай комфортний.</p>
    </section>
  </>
}
