import { useCallback, useEffect, useRef, useState } from 'react'
import { exercisesById } from '../../data/exercises'
import { estimateProgramSeconds, formatDuration, programs, type ProgramId, type ProgramExercise, type ProgramPhase } from '../../data/programs'
import { Icon } from '../../shared/components/Icon'
import { playWorkoutCue, readAudioSettings, speakWorkoutText, stopAudioForBackground, unlockAudio } from '../settings/audioSettings'
import { createWorkoutHistoryRecord, readWorkoutHistory, saveWorkoutHistoryRecord } from '../history/workoutHistory'
import {
  changeRepetitionCount, completeWorkoutSet, continueAfterRest, createWorkoutSession, elapsedWorkoutMs,
  finishWorkoutEarly, formatWorkoutClock, isSetCountComplete, pauseWorkout, readWorkoutSession,
  resumeWorkout, saveWorkoutSession, skipWorkoutStep, workoutProgress, type WorkoutSession,
} from './workoutSession'
import './workout.css'

function RepCounter({ label, value, target, onChange, disabled }: {
  label?: string; value: number; target: number; onChange: (delta: number) => void; disabled: boolean
}) {
  return <div className="workout-counter">
    {label && <span className="workout-counter-label">{label}</span>}
    <div className="workout-counter-controls"><button type="button" className="counter-button" aria-label="Зменшити повторення" onClick={() => onChange(-1)} disabled={disabled || value <= 0}>−</button><strong>{value}<small> / {target}</small></strong><button type="button" className="counter-button counter-plus" aria-label="Додати повторення" onClick={() => onChange(1)} disabled={disabled || value >= target}>+</button></div>
  </div>
}

function WorkoutTopbar({ programId, active, onCollapse }: { programId: ProgramId; active: boolean; onCollapse?: () => void }) {
  return <header className="workout-topbar"><a href={`#/programs/${programId}`} onClick={onCollapse}><span aria-hidden="true">←</span> {active ? 'Згорнути заняття' : 'До програми'}</a><span className="workout-brand">FIT <b>TOGETHER</b></span></header>
}

export function WorkoutPage({ requestedProgramId }: { requestedProgramId?: ProgramId }) {
  const [session, setSession] = useState<WorkoutSession | null>(readWorkoutSession)
  const [now, setNow] = useState(Date.now())
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [historySaveError, setHistorySaveError] = useState<string | null>(null)
  const [phase, setPhase] = useState<ProgramPhase>('weeks1to2')
  const sessionRef = useRef(session)
  sessionRef.current = session

  const commit = useCallback((next: WorkoutSession | null) => {
    const previous = sessionRef.current
    const enteredExercise = next?.stage === 'exercise' && (!previous || previous.stage !== 'exercise'
      || previous.programId !== next.programId || previous.exerciseIndex !== next.exerciseIndex || previous.setNumber !== next.setNumber)
    if (enteredExercise && next) {
      const resumedFromRest = previous?.stage === 'rest' || (previous?.stage === 'paused' && previous.pausedFrom === 'rest')
      const plan = programs[next.programId].exercises[next.exerciseIndex]
      const exercise = exercisesById[plan.exerciseId]
      playWorkoutCue(resumedFromRest ? 'restEnd' : 'exerciseStart')
      speakWorkoutText(`Наступна вправа: ${exercise.name}. ${plan.prescription}`)
    }
    if (next?.stage === 'rest' && previous?.stage === 'exercise') playWorkoutCue('restStart')
    if (next?.stage === 'complete' && previous && previous.stage !== 'complete') {
      playWorkoutCue('workoutComplete')
      speakWorkoutText('Тренування завершено. Чудова робота!')
      const record = createWorkoutHistoryRecord(next)
      if (record) {
        const result = saveWorkoutHistoryRecord(record)
        setHistorySaveError(result.ok ? null : result.error)
      }
    }
    sessionRef.current = next
    setSession(next)
    saveWorkoutSession(next)
  }, [])

  const activeSession = session && session.stage !== 'complete' ? session : null
  const effectiveProgramId = activeSession?.programId ?? session?.programId ?? requestedProgramId
  const program = effectiveProgramId ? programs[effectiveProgramId] : undefined

  // Reopening a saved session restores it paused so stale timer deadlines do not
  // complete an exercise while the app was closed.
  useEffect(() => {
    const latest = sessionRef.current
    if (latest && (latest.stage === 'exercise' || latest.stage === 'rest')) {
      commit(pauseWorkout(latest, Date.now(), 'background'))
    }
  }, [commit])

  useEffect(() => {
    if (session?.stage !== 'complete') return
    const record = createWorkoutHistoryRecord(session)
    if (!record) return
    const saved = readWorkoutHistory()
    if (saved.error) {
      setHistorySaveError(saved.error)
      return
    }
    if (saved.records.some((item) => item.id === record.id)) return
    const result = saveWorkoutHistoryRecord(record)
    setHistorySaveError(result.ok ? null : result.error)
  }, [session])

  useEffect(() => () => {
    const latest = sessionRef.current
    if (latest && (latest.stage === 'exercise' || latest.stage === 'rest')) {
      saveWorkoutSession(pauseWorkout(latest, Date.now(), 'background'))
    }
  }, [])

  useEffect(() => {
    if (!activeSession || !program || activeSession.stage === 'paused' || activeSession.stage === 'complete') return
    const interval = window.setInterval(() => setNow(Date.now()), activeSession.stage === 'rest' || (program.exercises[activeSession.exerciseIndex]?.tracking.kind === 'timer') ? 200 : 1000)
    return () => window.clearInterval(interval)
  }, [activeSession?.stage, activeSession?.timerEndsAt, activeSession?.exerciseIndex, program])

  useEffect(() => {
    if (sessionRef.current !== session) return
    if (!session || !program || session.timerEndsAt === null || now < session.timerEndsAt) return
    if (document.visibilityState === 'hidden') {
      stopAudioForBackground()
      commit(pauseWorkout(session, Date.now(), 'background'))
      return
    }
    if (session.stage === 'rest') commit(continueAfterRest(session, program, session.timerEndsAt))
    else if (session.stage === 'exercise' && program.exercises[session.exerciseIndex]?.tracking.kind === 'timer') {
      playWorkoutCue('timerEnd')
      commit(completeWorkoutSet(session, program, session.timerEndsAt))
    }
  }, [now, session, program, commit])

  const warnedRestRef = useRef<string | null>(null)
  useEffect(() => {
    if (session?.stage !== 'rest' || !session.restTarget || document.visibilityState === 'hidden') return
    const remaining = (session.timerEndsAt ?? now) - now
    if (remaining > 3000 || remaining <= 0) return
    const warningKey = `${session.startedAt}:${session.restTarget.exerciseIndex}:${session.restTarget.setNumber}`
    if (warnedRestRef.current === warningKey) return
    const settings = readAudioSettings()
    if (!settings.restWarningEnabled) return
    warnedRestRef.current = warningKey
    const nextPlan = program?.exercises[session.restTarget.exerciseIndex]
    const nextName = nextPlan ? exercisesById[nextPlan.exerciseId].name : ''
    playWorkoutCue('restWarning', settings)
    speakWorkoutText(`За три секунди відпочинок завершиться. Наступна вправа: ${nextName}.`, settings)
  }, [session, now, program])

  useEffect(() => {
    const pauseForBackground = () => {
      if (document.visibilityState !== 'hidden') return
      const latest = sessionRef.current
      stopAudioForBackground()
      if (latest && (latest.stage === 'exercise' || latest.stage === 'rest')) commit(pauseWorkout(latest, Date.now(), 'background'))
    }
    const pauseOnPageHide = () => {
      const latest = sessionRef.current
      stopAudioForBackground()
      if (latest && (latest.stage === 'exercise' || latest.stage === 'rest')) commit(pauseWorkout(latest, Date.now(), 'background'))
    }
    document.addEventListener('visibilitychange', pauseForBackground)
    window.addEventListener('pagehide', pauseOnPageHide)
    if (document.visibilityState === 'hidden') pauseForBackground()
    return () => {
      document.removeEventListener('visibilitychange', pauseForBackground)
      window.removeEventListener('pagehide', pauseOnPageHide)
    }
  }, [commit])

  if (!program || !effectiveProgramId) {
    return <main className="workout-shell"><div className="workout-narrow"><p className="eyebrow">FIT TOGETHER</p><h1>Спочатку обери тренування</h1><a className="button button-dark" href="#/programs">До списку тренувань <Icon name="arrow" size={16} /></a></div></main>
  }

  if (activeSession && requestedProgramId && activeSession.programId !== requestedProgramId) {
    const savedProgram = programs[activeSession.programId]
    return <main className="workout-shell"><WorkoutTopbar programId={requestedProgramId} active={false} /><section className="workout-narrow workout-conflict"><p className="eyebrow">Є НЕЗАВЕРШЕНЕ ЗАНЯТТЯ</p><h1>Тренування {savedProgram.letter} ще триває</h1><p>Його прогрес збережений на цьому пристрої. Продовж його або заверши, перш ніж запускати іншу програму.</p><a className="button button-dark" href={`#/workout/${savedProgram.id}`}>Продовжити {savedProgram.letter} <Icon name="arrow" size={16} /></a><a className="workout-secondary-link" href={`#/programs/${requestedProgramId}`}>Повернутися до програми {requestedProgramId.toUpperCase()}</a></section></main>
  }

  if (!session || (session.stage === 'complete' && requestedProgramId && session.programId !== requestedProgramId)) {
    const previewProgram = requestedProgramId ? programs[requestedProgramId] : undefined
    if (!previewProgram) return <main className="workout-shell"><div className="workout-narrow"><h1>Немає активного заняття</h1><a className="button button-dark" href="#/programs">Обрати тренування <Icon name="arrow" size={16} /></a></div></main>
    const rounds = previewProgram.rounds[phase]
    const estimate = estimateProgramSeconds(previewProgram, phase)
    return <main className="workout-shell"><WorkoutTopbar programId={previewProgram.id} active={false} /><div className="workout-start-layout">
      <section className={`workout-start-hero tone-${previewProgram.tone}`}><p className="eyebrow">ПЕРЕД СТАРТОМ · ПРОГРАМА {previewProgram.letter}</p><span className="program-letter">{previewProgram.letter}</span><h1>{previewProgram.title}</h1><p>{previewProgram.description}</p><label className="workout-phase-picker">Період програми<select value={phase} onChange={(event) => setPhase(event.target.value as ProgramPhase)}><option value="weeks1to2">Тижні 1–2 · 1 коло</option><option value="weeks3to4">Тижні 3–4 · 2 кола</option></select></label><div className="workout-start-stats"><div><strong>{previewProgram.exercises.length}</strong><span>вправ</span></div><div><strong>{rounds}</strong><span>{rounds === 1 ? 'коло' : 'кола'}</span></div><div><strong>{formatDuration(estimate)}</strong><span>орієнтовно</span></div></div><button className="button button-dark workout-start-button" type="button" onClick={() => { unlockAudio(); commit(createWorkoutSession(previewProgram.id, rounds)) }}>Почати зараз <Icon name="arrow" size={16} /></button><p className="workout-start-note">Лічильники керуються вручну. Для вправ на час таймер стартує автоматично; прогрес зберігається на цьому пристрої.</p></section>
      <section className="workout-preview-list"><p className="eyebrow">ПЛАН ЗАНЯТТЯ</p><h2>Порядок вправ</h2><ol>{previewProgram.exercises.map((item, index) => <li key={item.exerciseId}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{exercisesById[item.exerciseId].name}</strong><small>{item.prescription}</small></div></li>)}</ol><a className="workout-secondary-link" href={`#/programs/${previewProgram.id}`}>Повернутися до опису програми</a></section>
    </div></main>
  }

  if (session?.stage === 'complete') {
    const completedIndexes = session.completedExerciseIndices ?? []
    const completed = completedIndexes.length
      ? completedIndexes.map((index) => exercisesById[program.exercises[index]?.exerciseId]?.name).filter(Boolean)
      : session.completedExerciseIds.map((id) => exercisesById[id]?.name).filter(Boolean)
    const skipped = session.skippedExerciseIds.length
    return <main className="workout-shell"><WorkoutTopbar programId={session.programId} active={false} /><section className="workout-finish-card"><span className="workout-finish-mark"><Icon name="check" size={28} /></span><p className="eyebrow">{skipped ? 'ЗАНЯТТЯ ЗАВЕРШЕНО' : 'ЧУДОВА РОБОТА'}</p><h1>Тренування {program.letter}<br />{program.title}</h1><div className="workout-finish-stats"><div><strong>{completed.length} / {program.exercises.length}</strong><span>вправ завершено</span></div><div><strong>{formatDuration(Math.floor(elapsedWorkoutMs(session, now) / 1000))}</strong><span>фактична тривалість</span></div></div><h2>Виконані вправи</h2>{completed.length ? <ul className="workout-finished-list">{completed.map((name, index) => <li key={`${name}-${index}`}><span aria-hidden="true">✓</span>{name}</li>)}</ul> : <p className="workout-empty-copy">Цього разу жодна вправа не була завершена повністю.</p>}{skipped > 0 && <p className="workout-skipped-note">Пропущено вправ: {skipped}.</p>}{historySaveError && <p className="workout-save-warning" role="status">{historySaveError} Підсумок цього заняття лишається доступним до початку наступного.</p>}<a className="button button-dark workout-start-button" href={`#/programs/${program.id}`} onClick={() => commit(null)}>Повернутися до програми</a></section></main>
  }

  if (!session || !activeSession) return null
  const isPaused = session.stage === 'paused'
  const pausedFrom = session.stage === 'paused' ? session.pausedFrom : null
  const showingRest = session.stage === 'rest' || (isPaused && pausedFrom === 'rest')
  const currentIndex = showingRest && session.restTarget ? session.restTarget.exerciseIndex : session.exerciseIndex
  const nextSet = showingRest && session.restTarget ? session.restTarget.setNumber : session.setNumber
  const plan: ProgramExercise = program.exercises[currentIndex]
  const exercise = exercisesById[plan.exerciseId]
  const timerIsRunning = (session.stage === 'exercise' && plan.tracking.kind === 'timer') || session.stage === 'rest'
  const timerRemaining = session.stage === 'paused' ? session.pausedRemainingMs ?? 0 : session.timerEndsAt === null ? 0 : Math.max(0, session.timerEndsAt - now)
  const progress = workoutProgress(session, program, now)
  const setComplete = plan.tracking.kind === 'repetitions' && isSetCountComplete(session)

  const finishSet = () => commit(completeWorkoutSet(session, program))
  const skip = () => commit(skipWorkoutStep(session, program))
  const finishEarly = () => commit(finishWorkoutEarly(session, program))
  const startCounter = typeof session.counts === 'number' ? session.counts : undefined
  const sideCounter = typeof session.counts === 'number' ? undefined : session.counts

  return <main className="workout-shell workout-active-shell">
    <header className="workout-active-topbar"><a href={`#/programs/${program.id}`} onClick={() => { if (session.stage === 'exercise' || session.stage === 'rest') commit(pauseWorkout(session)) }}>FIT <b>TOGETHER · ЗГОРНУТИ</b></a><span>ТРЕНУВАННЯ {program.letter}</span><span className="workout-elapsed">{formatDuration(Math.floor(elapsedWorkoutMs(session, now) / 1000))}</span></header>
    <div className="workout-active-content">
      <div className="workout-progress-meta"><span>{showingRest ? 'Відпочинок перед наступним етапом' : `Вправа ${currentIndex + 1} з ${program.exercises.length}`}</span><span>{showingRest ? `Коло ${nextSet} з ${session.rounds}` : `Коло ${session.setNumber} з ${session.rounds}`}</span></div>
      <div className="workout-progress-track" role="progressbar" aria-label="Прогрес тренування" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>

      {showingRest ? <section className="workout-stage-card workout-rest-stage">
        <p className="eyebrow">ЧАС ВІДНОВИТИ ДИХАННЯ</p><h1>Відпочинок</h1><div className="workout-big-timer" role="timer" aria-live="off">{formatWorkoutClock(timerRemaining)}</div><p className="workout-rest-next">Далі: <strong>{exercise.name}</strong></p><p className="workout-rest-hint">Можеш розслабити плечі та підготувати місце для наступного підходу.</p>
      </section> : <section className="workout-stage-card">
        <div className="workout-current-title"><div><p className="eyebrow">{exercise.groups[0]}</p><h1>{exercise.name}</h1></div><span className="workout-current-dose">{plan.prescription}</span></div>
        <div className="workout-current-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} /></div>
        <p className="workout-instruction"><strong>Техніка:</strong> {exercise.steps[0]}</p>
        {plan.tracking.kind === 'timer' ? <div className="workout-timer-panel"><span>{/на (кожну )?руку/i.test(plan.prescription) ? 'По 15 секунд на кожну руку' : 'Виконуй рух у комфортному рівному темпі'}</span><strong className="workout-big-timer" role="timer" aria-live="off">{formatWorkoutClock(timerRemaining)}</strong></div> : <div className={`workout-counters ${plan.tracking.perSide ? 'has-sides' : ''}`}>
          {plan.tracking.perSide && sideCounter ? <><RepCounter label="Ліва сторона" value={sideCounter.left} target={plan.tracking.target} onChange={(delta) => commit(changeRepetitionCount(session, 'left', delta))} disabled={isPaused} /><RepCounter label="Права сторона" value={sideCounter.right} target={plan.tracking.target} onChange={(delta) => commit(changeRepetitionCount(session, 'right', delta))} disabled={isPaused} /></> : <RepCounter value={startCounter ?? 0} target={plan.tracking.target} onChange={(delta) => commit(changeRepetitionCount(session, null, delta))} disabled={isPaused} />}
        </div>}
        {plan.tracking.kind === 'repetitions' && !setComplete && !isPaused && <p className="workout-counter-hint">Відмічай кожне повторення кнопкою «+».</p>}
        {isPaused && <p className="workout-paused-note">{session.pauseReason === 'background' ? 'Заняття автоматично призупинене, поки вкладка була у фоні.' : 'Заняття на паузі. Лічильник і залишок часу збережені.'}</p>}
      </section>}

      <div className="workout-actions">
        {isPaused ? <button type="button" className="button button-dark workout-primary-action" onClick={() => { unlockAudio(); commit(resumeWorkout(session)) }}>Продовжити <Icon name="play" size={17} /></button>
          : session.stage === 'exercise' && plan.tracking.kind === 'repetitions' ? <button type="button" className="button button-dark workout-primary-action" onClick={finishSet} disabled={!setComplete}>Завершити підхід <Icon name="check" size={17} /></button>
            : <button type="button" className="button button-dark workout-primary-action" onClick={() => commit(pauseWorkout(session))}>Пауза <Icon name="pause" size={17} /></button>}
        {!isPaused && session.stage === 'exercise' && plan.tracking.kind === 'repetitions' && <button type="button" className="button button-outline workout-secondary-action" onClick={() => commit(pauseWorkout(session))}>Пауза</button>}
        <button type="button" className="button button-outline workout-secondary-action" onClick={skip}>{showingRest ? 'Пропустити відпочинок' : 'Пропустити вправу'}</button>
        <button type="button" className="workout-end-button" onClick={() => setShowExitConfirm(true)}>Завершити тренування</button>
      </div>
    </div>
    {showExitConfirm && <div className="workout-modal-backdrop"><section className="workout-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="workout-confirm-title"><p className="eyebrow">ПІДТВЕРДЖЕННЯ</p><h2 id="workout-confirm-title">Завершити тренування зараз?</h2><p>Поточний прогрес збережеться у підсумку. Незавершені вправи буде позначено як пропущені.</p><div><button type="button" className="button button-outline" onClick={() => setShowExitConfirm(false)}>Продовжити заняття</button><button type="button" className="button button-dark" onClick={finishEarly}>Завершити</button></div></section></div>}
    {timerIsRunning && <span className="sr-only" aria-live="polite">{showingRest ? `Відпочинок. Наступна вправа: ${exercise.name}` : `Таймер вправи: ${formatWorkoutClock(timerRemaining)}`}</span>}
  </main>
}
