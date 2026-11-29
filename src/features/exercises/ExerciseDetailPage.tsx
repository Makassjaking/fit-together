import type { Exercise } from '../../data/exercises'
import { PageIntro } from '../../shared/components/PageIntro'

export function ExerciseDetailPage({ exercise }: { exercise: Exercise }) {
  return <>
    <a className="back-link" href="#/exercises">← Усі вправи</a>
    <PageIntro eyebrow="КАТАЛОГ ВПРАВ" title={exercise.name} description={exercise.summary} />
    <article className="exercise-detail">
      <section className="exercise-detail-hero"><div className="exercise-detail-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} /></div><div className="exercise-prescription"><span className="eyebrow">{exercise.dosageApproved === false ? 'ДОЗУВАННЯ УЗГОДИМО ОКРЕМО' : 'ПОГОДЖЕНЕ ДОЗУВАННЯ'}</span><strong>{exercise.dosageApproved === false ? 'Не погоджено' : exercise.dosage}</strong><div className="exercise-detail-groups">{exercise.groups.map((group) => <span key={group}>{group}</span>)}</div></div></section>
      <section className="exercise-detail-section"><h2>Початкове положення</h2><p>{exercise.startingPosition}</p></section>
      <section className="exercise-detail-section"><h2>Техніка виконання</h2><ol>{exercise.steps.map((step) => <li key={step}>{step}</li>)}</ol></section>
      <section className="exercise-detail-columns"><div className="exercise-detail-section"><h2>Дихання</h2><p>{exercise.breathing}</p></div><div className="exercise-detail-section"><h2>Типові помилки</h2><ul>{exercise.commonMistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul></div></section>
      <section className="exercise-safety"><span aria-hidden="true">✓</span><div><h2>Безпечне виконання</h2><p>{exercise.safety}</p></div></section>
    </article>
  </>
}
