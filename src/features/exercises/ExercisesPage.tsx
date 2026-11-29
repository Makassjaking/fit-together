import { useMemo, useState } from 'react'
import { exercises, exerciseCategories, type ExerciseCategory } from '../../data/exercises'
import { PageIntro } from '../../shared/components/PageIntro'

export function ExercisesPage() {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<ExerciseCategory | 'Усі вправи'>('Усі вправи')
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('uk')
    return exercises.filter((exercise) => (group === 'Усі вправи' || exercise.groups.includes(group)) && (!normalized || [exercise.name, exercise.translation ?? '', ...exercise.searchTerms].some((term) => term.toLocaleLowerCase('uk').includes(normalized))))
  }, [query, group])

  return <>
    <PageIntro eyebrow="РУХ І ТЕХНІКА" title="Каталог вправ" description={`${exercises.length} рухів із технікою, диханням і порадами для безпечного виконання.`} />
    <section className="exercise-catalog" aria-label="Каталог вправ">
      <label className="exercise-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Знайти вправу за назвою" aria-label="Пошук вправ за назвою" /></label>
      <div className="exercise-filters" aria-label="Фільтр за категорією та групою м’язів">
        {(['Усі вправи', ...exerciseCategories] as const).map((item) => <button key={item} type="button" className={`filter-chip ${group === item ? 'is-selected' : ''}`} aria-pressed={group === item} onClick={() => setGroup(item)}>{item}</button>)}
      </div>
      <p className="exercise-count" aria-live="polite">Показано {filtered.length} з {exercises.length} вправ</p>
      {filtered.length ? <div className="exercise-grid">{filtered.map((exercise) => <a className="exercise-card" href={`#/exercises/${exercise.id}`} key={exercise.id}>
        <div className="exercise-card-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} loading="lazy" /></div>
        <div className="exercise-card-body"><div className="exercise-card-groups">{exercise.groups.map((item) => <span key={item}>{item}</span>)}</div><h2>{exercise.name}</h2><p>{exercise.summary}</p><div className="exercise-card-bottom"><span>{exercise.dosageApproved === false ? 'Дозування на погодження' : exercise.dosage}</span><span className="exercise-open">Детальніше <b aria-hidden="true">↗</b></span></div></div>
      </a>)}</div> : <div className="exercise-no-results"><strong>Не знайшли вправ</strong><p>Змініть запит або очистьте фільтри.</p><button type="button" className="button button-outline" onClick={() => { setQuery(''); setGroup('Усі вправи') }}>Очистити пошук</button></div>}
    </section>
  </>
}
