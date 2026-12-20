import { useCallback, useEffect, useRef, useState } from 'react'
import { exercisesById } from '../../data/exercises'
import { estimateProgramSeconds, formatDuration, programs, type ProgramId, type ProgramExercise, type ProgramPhase } from '../../data/programs'
import { Icon } from '../../shared/components/Icon'
import { fadeOutWorkoutMusic, pauseWorkoutMusic, playWorkoutCue, resumeWorkoutMusic, setWorkoutMusicDucked, speakWorkoutText, startWorkoutMusic, stopAudioForBackground, stopWorkoutMusic, unlockAudio } from '../settings/audioSettings'
import { createWorkoutHistoryRecord, readWorkoutHistory, saveWorkoutHistoryRecord } from '../history/workoutHistory'
import {
  advanceWorkoutWarmup, beginWorkoutExercise, beginWorkoutWarmup, completeWorkoutSet, continueAfterRest, createWorkoutSession, elapsedWorkoutMs,
  finishWorkoutEarly, formatWorkoutClock, pauseWorkout, readWorkoutSession,
  resumeWorkout, saveWorkoutSession, skipWorkoutStep, workoutProgress, type WorkoutSession,
} from './workoutSession'
import './workout.css'

const spokenExerciseNames: Record<string, string> = {
  squat: 'Squats', 'knee-push-up': 'Knee push-ups', 'glute-bridge': 'Glute bridges', 'bird-dog': 'Bird dog',
  'knee-cross-touch': 'Cross-body knee raises', 'calf-raise': 'Calf raises', 'hip-hinge': 'Hip hinge', 'wall-angels': 'Wall angels',
  'standing-side-leg-raise': 'Standing side leg raises', 'dead-bug': 'Dead bug', 'standing-side-crunch': 'Standing side bends',
  'biceps-isometric': 'Biceps hold', 'seated-leg-extension': 'Seated leg extensions', 'seated-knee-raise': 'Seated bent-knee raises',
  'wide-squat': 'Wide squats', 'lateral-arm-raise': 'Side arm raises', 'jumping-jacks': 'Low-impact jumping jacks',
  'front-jacks': 'Front jacks', 'squat-touches': 'Squat touches', 'high-knees': 'High knees march',
  'alternate-knee-raises': 'Alternating knee raises', 'speed-skaters': 'Low-impact speed skaters',
  'seated-bent-knee-tucks': 'Seated bent-knee tucks', 'seated-alternating-leg-extensions': 'Alternating seated leg extensions',
  'seated-straight-leg-raise': 'Seated straight-leg raises', 'seated-alternating-leg-moves': 'Seated leg open and close',
  'side-knee-raise': 'Standing side knee-to-elbow crunches',
}
const spokenProgramTitles: Record<ProgramId, string> = {
  a: 'Full body',
  b: 'Back, core and mobility',
  c: 'Cardio and endurance',
}

const loadOptions = [0, 15, 30, 45, 60, 75]

function warmupLabel(programId: ProgramId, index: number) {
  return programs[programId].warmup.items[index]?.replace(/^30 с · /, '').split(' — ')[0] ?? 'Розминка'
}

function warmupEnglishLabel(programId: ProgramId, index: number) {
  return programs[programId].warmup.englishNames?.[index] ?? 'Warmup movement'
}

function warmupInstruction(programId: ProgramId, index: number) {
  return programs[programId].warmup.items[index]?.split(' — ').slice(1).join(' — ') ?? ''
}

function prescriptionAtLoad(plan: ProgramExercise, loadPercent: number) {
  const seconds = Math.round(plan.secondsPerSet * (1 + loadPercent / 100))
  return plan.prescription.replace(`${plan.secondsPerSet} секунд`, `${seconds} секунд`)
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
  const [loadPercent, setLoadPercent] = useState(0)
  const sessionRef = useRef(session)
  const introStartPendingRef = useRef<string | null>(null)
  sessionRef.current = session

  const commit = useCallback((next: WorkoutSession | null) => {
    const previous = sessionRef.current
    const resumedIntro = previous?.stage === 'paused' && previous.pausedFrom === 'intro' && next?.stage === 'intro'
    const enteredIntro = next?.stage === 'intro' && previous?.stage !== 'intro' && !resumedIntro
    const enteredExercise = next?.stage === 'exercise' && (!previous || previous.stage !== 'exercise'
      || previous.programId !== next.programId || previous.exerciseIndex !== next.exerciseIndex || previous.setNumber !== next.setNumber)
    const enteredWarmup = next?.stage === 'warmup' && (previous?.stage !== 'warmup' || previous.warmupIndex !== next.warmupIndex)
    if (enteredIntro && next) {
      const introProgram = programs[next.programId]
      startWorkoutMusic(next.programId)
      speakWorkoutText(`Тренування ${introProgram.letter}: ${introProgram.title}. Стартуємо. Спершу універсальна розминка.`, undefined, `Workout ${introProgram.letter}: ${spokenProgramTitles[next.programId]}. Let's start. First, the warmup.`)
    }
    if (next?.stage === 'intro' && resumedIntro) resumeWorkoutMusic(next.programId)
    if (next && previous?.stage === 'paused' && next.stage !== 'intro' && next.stage !== 'paused') resumeWorkoutMusic(next.programId)
    if (enteredExercise && next) {
      const resumedFromRest = previous?.stage === 'rest' || (previous?.stage === 'paused' && previous.pausedFrom === 'rest')
      const plan = programs[next.programId].exercises[next.exerciseIndex]
      const exercise = exercisesById[plan.exerciseId]
      const exerciseSeconds = Math.round(plan.secondsPerSet * (1 + next.intensityPercent / 100))
      playWorkoutCue(resumedFromRest ? 'restEnd' : 'exerciseStart')
      if (previous?.stage === 'mainTransition') {
        speakWorkoutText(`Старт! ${exercise.name}. ${prescriptionAtLoad(plan, next.intensityPercent)}`, undefined, `Start! ${spokenExerciseNames[plan.exerciseId] ?? 'exercise'}. ${exerciseSeconds} seconds.`)
      } else if (previous?.stage === 'warmupTransition' || (previous?.stage === 'warmup' && previous.warmupIndex === programs[next.programId].warmup.items.length - 1)) {
        speakWorkoutText(`Основний блок. Починай: ${exercise.name}. ${prescriptionAtLoad(plan, next.intensityPercent)}`, undefined, `Main workout. Start now: ${spokenExerciseNames[plan.exerciseId] ?? 'exercise'}. ${exerciseSeconds} seconds.`)
      } else if (previous?.stage !== 'intro') {
        speakWorkoutText(`Починай: ${exercise.name}. ${prescriptionAtLoad(plan, next.intensityPercent)}`, undefined, `Start now: ${spokenExerciseNames[plan.exerciseId] ?? 'exercise'}. ${exerciseSeconds} seconds.`)
      }
    }
    if (enteredWarmup && next) {
      playWorkoutCue(previous?.stage === 'warmupTransition' ? 'restEnd' : 'exerciseStart')
      if (previous?.stage === 'intro') speakWorkoutText(`${warmupLabel(next.programId, next.warmupIndex)}. Тридцять секунд. Починай.`, undefined, `${warmupEnglishLabel(next.programId, next.warmupIndex)}. Thirty seconds. Begin.`)
    }
    if (next?.stage === 'warmupTransition' && previous?.stage === 'warmup') {
      playWorkoutCue('timerEnd')
      speakWorkoutText(`Далі: ${warmupLabel(next.programId, next.warmupIndex + 1)}. Приготуйся.`, undefined, `Next: ${warmupEnglishLabel(next.programId, next.warmupIndex + 1)}. Get ready.`)
    }
    if (next?.stage === 'mainTransition' && previous?.stage === 'warmup') {
      playWorkoutCue('timerEnd')
      const firstPlan = programs[next.programId].exercises[0]
      const firstExercise = exercisesById[firstPlan.exerciseId]
      const firstExerciseSeconds = Math.round(firstPlan.secondsPerSet * (1 + next.intensityPercent / 100))
      speakWorkoutText(`Розминку завершено. Переходимо до основного блоку. Перша вправа — ${firstExercise.name}. ${prescriptionAtLoad(firstPlan, next.intensityPercent)}. Приготуйся.`, undefined, `Warmup complete. Moving to the main workout. First exercise: ${spokenExerciseNames[firstPlan.exerciseId] ?? 'exercise'}. ${firstExerciseSeconds} seconds. Get ready.`)
    }
    if (next?.stage === 'rest' && previous?.stage === 'exercise') {
      playWorkoutCue('restStart')
      speakWorkoutText(next.restMode === 'active' ? 'Легка хода на місці.' : 'Відпочинок.', undefined, next.restMode === 'active' ? 'Easy march in place.' : 'Rest.')
    }
    if (next?.stage === 'complete' && previous && previous.stage !== 'complete') {
      playWorkoutCue('workoutComplete')
      speakWorkoutText('Тренування завершено. Чудова робота!', undefined, 'Workout complete. Great work!', () => fadeOutWorkoutMusic())
      const record = createWorkoutHistoryRecord(next)
      if (record) {
        const result = saveWorkoutHistoryRecord(record)
        setHistorySaveError(result.ok ? null : result.error)
      }
    }
    if (next?.stage === 'paused' && previous && previous.stage !== 'paused') pauseWorkoutMusic()
    if (next?.stage !== 'intro') introStartPendingRef.current = null
    sessionRef.current = next
    setSession(next)
    saveWorkoutSession(next)
  }, [])

  const activeSession = session && session.stage !== 'complete' ? session : null
  const effectiveProgramId = activeSession?.programId ?? session?.programId ?? requestedProgramId
  const program = effectiveProgramId ? programs[effectiveProgramId] : undefined

  useEffect(() => {
    if (!activeSession || activeSession.stage === 'paused' || document.visibilityState !== 'visible') return
    const wakeLockApi = (navigator as Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
    if (!wakeLockApi) return
    let lock: { release: () => Promise<void> } | null = null
    let disposed = false
    const requestLock = async () => {
      if (disposed || document.visibilityState !== 'visible' || lock) return
      try { lock = await wakeLockApi.request('screen'); if (disposed) { await lock.release(); lock = null } } catch { /* Screen Wake Lock can be unavailable or denied by the browser. */ }
    }
    const releaseLock = () => { const current = lock; lock = null; if (current) void current.release().catch(() => undefined) }
    const onVisibility = () => { if (document.visibilityState === 'visible') void requestLock(); else releaseLock() }
    void requestLock()
    document.addEventListener('visibilitychange', onVisibility)
    return () => { disposed = true; document.removeEventListener('visibilitychange', onVisibility); releaseLock() }
  }, [activeSession?.sessionId, activeSession?.stage])
  const beginFirstExercise = useCallback((introSession: WorkoutSession) => {
    if (introStartPendingRef.current === introSession.sessionId) return
    introStartPendingRef.current = introSession.sessionId
    speakWorkoutText('Починаємо розминку.', undefined, 'Warmup starts.', () => {
      const latest = sessionRef.current
      if (latest?.sessionId === introSession.sessionId && latest.stage === 'intro') commit(beginWorkoutWarmup(latest))
    })
  }, [commit])

  // Reopening a saved session restores it paused so stale timer deadlines do not
  // complete an exercise while the app was closed.
  useEffect(() => {
    const latest = sessionRef.current
    if (latest && latest.stage !== 'paused' && latest.stage !== 'complete') {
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
    if (latest && latest.stage !== 'paused' && latest.stage !== 'complete') {
      saveWorkoutSession(pauseWorkout(latest, Date.now(), 'background'))
    }
  }, [])

  useEffect(() => {
    if (!activeSession || !program || activeSession.stage === 'paused' || activeSession.stage === 'complete') return
    const interval = window.setInterval(() => setNow(Date.now()), activeSession.stage !== 'exercise' || (program.exercises[activeSession.exerciseIndex]?.tracking.kind === 'timer') ? 200 : 1000)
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
    if (session.stage === 'intro' && introStartPendingRef.current !== session.sessionId) beginFirstExercise(session)
    else if (session.stage === 'warmup' || session.stage === 'warmupTransition') commit(advanceWorkoutWarmup(session, program, session.timerEndsAt))
    else if (session.stage === 'mainTransition') commit(beginWorkoutExercise(session, session.timerEndsAt))
    else if (session.stage === 'rest') commit(continueAfterRest(session, program, session.timerEndsAt))
    else if (session.stage === 'exercise' && program.exercises[session.exerciseIndex]?.tracking.kind === 'timer') {
      playWorkoutCue('timerEnd')
      commit(completeWorkoutSet(session, program, session.timerEndsAt))
    }
  }, [now, session, program, commit, beginFirstExercise])

  const countdownCueRef = useRef<string | null>(null)
  useEffect(() => {
    if (!session || !['exercise', 'rest', 'warmup'].includes(session.stage) || session.timerEndsAt === null || document.visibilityState === 'hidden') {
      setWorkoutMusicDucked('countdown', false)
      return
    }
    const secondsRemaining = Math.ceil((session.timerEndsAt - now) / 1000)
    setWorkoutMusicDucked('countdown', secondsRemaining >= 1 && secondsRemaining <= 5)
    if (secondsRemaining < 1 || secondsRemaining > 5) return
    const key = `${session.sessionId}:${session.stage}:${session.exerciseIndex}:${session.setNumber}:${session.warmupIndex}:${session.timerEndsAt}:${secondsRemaining}`
    if (countdownCueRef.current === key) return
    countdownCueRef.current = key
    playWorkoutCue('countdown')
  }, [session, now])

  const restPreviewRef = useRef<string | null>(null)
  useEffect(() => {
    if (session?.stage !== 'rest' || !session.restTarget || session.timerEndsAt === null || document.visibilityState === 'hidden') return
    const remaining = session.timerEndsAt - now
    if (remaining > 10_000 || remaining <= 5_000) return
    const previewKey = `${session.sessionId}:${session.restTarget.exerciseIndex}:${session.restTarget.setNumber}:${session.timerEndsAt}`
    if (restPreviewRef.current === previewKey) return
    restPreviewRef.current = previewKey
    const nextPlan = program?.exercises[session.restTarget.exerciseIndex]
    if (!nextPlan) return
    const nextExercise = exercisesById[nextPlan.exerciseId]
    speakWorkoutText(`Наступна вправа: ${nextExercise.name}. Приготуйся.`, undefined, `Next exercise: ${spokenExerciseNames[nextPlan.exerciseId] ?? 'exercise'}. Get ready.`)
  }, [session, now, program])

  useEffect(() => {
    const pauseForBackground = () => {
      if (document.visibilityState !== 'hidden') return
      const latest = sessionRef.current
      stopAudioForBackground()
      if (latest && latest.stage !== 'paused' && latest.stage !== 'complete') commit(pauseWorkout(latest, Date.now(), 'background'))
    }
    const pauseOnPageHide = () => {
      const latest = sessionRef.current
      stopAudioForBackground()
      if (latest && latest.stage !== 'paused' && latest.stage !== 'complete') commit(pauseWorkout(latest, Date.now(), 'background'))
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
    const estimate = estimateProgramSeconds(previewProgram, phase, loadPercent)
    return <main className="workout-shell"><WorkoutTopbar programId={previewProgram.id} active={false} /><div className="workout-start-layout">
      <section className={`workout-start-hero tone-${previewProgram.tone}`}><p className="eyebrow">ПЕРЕД СТАРТОМ · ПРОГРАМА {previewProgram.letter}</p><span className="program-letter">{previewProgram.letter}</span><h1>{previewProgram.title}</h1><p>{previewProgram.description}</p><label className="workout-phase-picker">Кількість кіл<select value={phase} onChange={(event) => setPhase(event.target.value as ProgramPhase)}><option value="weeks1to2">1 коло</option><option value="weeks3to4">2 кола</option></select></label><label className="workout-phase-picker">Збільшення часу вправ і відпочинку<select value={loadPercent} onChange={(event) => setLoadPercent(Number(event.target.value))}>{loadOptions.map((percent) => <option value={percent} key={percent}>{percent}%{percent === 0 ? ' · без збільшення' : ''}</option>)}</select></label><div className="workout-start-stats"><div><strong>{previewProgram.exercises.length}</strong><span>вправ</span></div><div><strong>{rounds}</strong><span>{rounds === 1 ? 'коло' : 'кола'}</span></div><div><strong>{formatDuration(estimate)}</strong><span>орієнтовно</span></div></div><button className="button button-dark workout-start-button" type="button" onClick={() => { unlockAudio(); commit(createWorkoutSession(previewProgram.id, rounds, Date.now(), loadPercent)) }}>Почати зараз <Icon name="arrow" size={16} /></button><p className="workout-start-note">Відсоток незалежно змінює час кожної вправи та паузи, а кількість кіл задається окремо. Спочатку буде короткий вступ, потім запуск таймера.</p></section>
      <section className="workout-preview-list"><p className="eyebrow">ПЛАН ЗАНЯТТЯ</p><h2>Порядок вправ</h2><ol>{previewProgram.exercises.map((item, index) => <li key={item.exerciseId}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{exercisesById[item.exerciseId].name}</strong><small>{prescriptionAtLoad(item, loadPercent)} · {item.activeRecoveryAfter ? 'хода' : 'відпочинок'} {Math.round(item.restAfterSeconds * (1 + loadPercent / 100))} с</small></div></li>)}</ol><a className="workout-secondary-link" href={`#/programs/${previewProgram.id}`}>Повернутися до опису програми</a></section>
    </div></main>
  }

  if (session?.stage === 'complete') {
    const completedIndexes = session.completedExerciseIndices ?? []
    const completed = completedIndexes.length
      ? completedIndexes.map((index) => exercisesById[program.exercises[index]?.exerciseId]?.name).filter(Boolean)
      : session.completedExerciseIds.map((id) => exercisesById[id]?.name).filter(Boolean)
    const skipped = session.skippedExerciseIds.length
    return <main className="workout-shell"><WorkoutTopbar programId={session.programId} active={false} /><section className="workout-finish-card"><span className="workout-finish-mark"><Icon name="check" size={28} /></span><p className="eyebrow">{skipped ? 'ЗАНЯТТЯ ЗАВЕРШЕНО' : 'ЧУДОВА РОБОТА'}</p><h1>Тренування {program.letter}<br />{program.title}</h1><div className="workout-finish-stats"><div><strong>{completed.length} / {program.exercises.length}</strong><span>вправ завершено</span></div><div><strong>{formatDuration(Math.floor(elapsedWorkoutMs(session, now) / 1000))}</strong><span>фактична тривалість</span></div></div><h2>Виконані вправи</h2>{completed.length ? <ul className="workout-finished-list">{completed.map((name, index) => <li key={`${name}-${index}`}><span aria-hidden="true">✓</span>{name}</li>)}</ul> : <p className="workout-empty-copy">Цього разу жодна вправа не була завершена повністю.</p>}{skipped > 0 && <p className="workout-skipped-note">Пропущено вправ: {skipped}.</p>}<section className="workout-cooldown-summary"><p className="eyebrow">ПІСЛЯ ОСНОВНОГО БЛОКУ · {program.cooldown.duration}</p><h2>{program.cooldown.title}</h2><ol>{program.cooldown.items.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol></section>{historySaveError && <p className="workout-save-warning" role="status">{historySaveError} Підсумок цього заняття лишається доступним до початку наступного.</p>}<a className="button button-dark workout-start-button" href={`#/programs/${program.id}`} onClick={() => commit(null)}>Повернутися до програми</a></section></main>
  }

  if (!session || !activeSession) return null
  const isPaused = session.stage === 'paused'
  const pausedFrom = session.stage === 'paused' ? session.pausedFrom : null
  const showingRest = session.stage === 'rest' || (isPaused && pausedFrom === 'rest')
  const showingWarmup = session.stage === 'warmup' || (isPaused && pausedFrom === 'warmup')
  const showingWarmupTransition = session.stage === 'warmupTransition' || (isPaused && pausedFrom === 'warmupTransition')
  const showingMainTransition = session.stage === 'mainTransition' || (isPaused && pausedFrom === 'mainTransition')
  const activeRecovery = showingRest && session.restMode === 'active'
  const showingIntro = session.stage === 'intro' || (isPaused && pausedFrom === 'intro')
  const currentIndex = showingRest && session.restTarget ? session.restTarget.exerciseIndex : session.exerciseIndex
  const nextSet = showingRest && session.restTarget ? session.restTarget.setNumber : session.setNumber
  const plan: ProgramExercise = program.exercises[currentIndex]
  const exercise = exercisesById[plan.exerciseId]
  const timerIsRunning = (session.stage === 'exercise' && plan.tracking.kind === 'timer') || session.stage === 'rest' || session.stage === 'intro' || session.stage === 'warmup' || session.stage === 'warmupTransition' || session.stage === 'mainTransition'
  const timerRemaining = session.stage === 'paused' ? session.pausedRemainingMs ?? 0 : session.timerEndsAt === null ? 0 : Math.max(0, session.timerEndsAt - now)
  const progress = workoutProgress(session, program, now)

  const skip = () => showingIntro ? beginFirstExercise(session) : commit(skipWorkoutStep(session, program))
  const finishEarly = () => {
    // An early exit must stop the track immediately. Normal completion keeps its
    // agreed gradual fade during the cooldown summary.
    stopWorkoutMusic()
    commit(finishWorkoutEarly(session, program))
  }

  return <main className="workout-shell workout-active-shell">
    <header className="workout-active-topbar"><a href={`#/programs/${program.id}`} onClick={() => { if (session.stage !== 'paused' && session.stage !== 'complete') commit(pauseWorkout(session)) }}>FIT <b>TOGETHER · ЗГОРНУТИ</b></a><span>ТРЕНУВАННЯ {program.letter}</span><span className="workout-elapsed">{formatDuration(Math.floor(elapsedWorkoutMs(session, now) / 1000))}</span></header>
    <div className="workout-active-content">
      <div className="workout-progress-meta"><span>{showingRest ? 'Відпочинок перед наступним етапом' : showingIntro ? 'Підготовка до розминки' : showingMainTransition ? 'Перехід до основного блоку' : showingWarmup || showingWarmupTransition ? `Розминка ${session.warmupIndex + 1} з ${program.warmup.items.length}` : `Вправа ${currentIndex + 1} з ${program.exercises.length}`}</span><span>{showingRest ? `Коло ${nextSet} з ${session.rounds}` : showingMainTransition ? 'Готуйся до першої вправи' : showingWarmup || showingWarmupTransition ? (showingWarmupTransition ? 'Підготуйся до наступного руху' : '30 секунд · без відпочинку') : `Коло ${session.setNumber} з ${session.rounds}`}</span></div>
      <div className="workout-progress-track" role="progressbar" aria-label="Прогрес тренування" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>

      {showingWarmup || showingWarmupTransition ? <section className="workout-stage-card workout-warmup-stage">
        <p className="eyebrow">{showingWarmupTransition ? 'ПЕРЕХІД · 5 СЕКУНД' : `УНІВЕРСАЛЬНА РОЗМИНКА · РУХ ${session.warmupIndex + 1}`}</p>
        <h1>{warmupLabel(session.programId, showingWarmupTransition ? Math.min(session.warmupIndex + 1, program.warmup.items.length - 1) : session.warmupIndex)}</h1>
        <div className="workout-current-image"><img src={program.warmup.illustrationPaths?.[showingWarmupTransition ? Math.min(session.warmupIndex + 1, program.warmup.items.length - 1) : session.warmupIndex]} alt="" /></div>
        <p className="workout-instruction">{warmupInstruction(session.programId, showingWarmupTransition ? Math.min(session.warmupIndex + 1, program.warmup.items.length - 1) : session.warmupIndex)}</p>
        <div className="workout-timer-panel"><span>{showingWarmupTransition ? 'Наступний рух скоро почнеться' : 'Рухайся плавно, без ривків і болю'}</span><strong className="workout-big-timer" role="timer" aria-live="off">{isPaused ? 'ПАУЗА' : formatWorkoutClock(timerRemaining)}</strong></div>
      </section> : showingRest ? <section className="workout-stage-card workout-rest-stage">
        <p className="eyebrow">{activeRecovery ? 'АКТИВНЕ ВІДНОВЛЕННЯ' : 'ЧАС ВІДНОВИТИ ДИХАННЯ'}</p><h1>{activeRecovery ? 'Хода на місці' : 'Відпочинок'}</h1><div className="workout-big-timer" role="timer" aria-live="off">{formatWorkoutClock(timerRemaining)}</div>
        {timerRemaining <= 10_000 ? <div className="workout-rest-preview"><img src={exercise.illustration} alt="" /><div><span>НАСТУПНА ВПРАВА</span><strong>{exercise.name}</strong><small>{prescriptionAtLoad(plan, session.intensityPercent)}</small></div></div> : <p className="workout-rest-next">Далі: <strong>{exercise.name}</strong></p>}
        <p className="workout-rest-hint">{activeRecovery ? 'Крокуй спокійно, не піднімай коліна високо. Якщо дихання не встигає заспокоїтися — зупинись і відпочинь.' : 'Розслаб плечі, віднови дихання та підготуйся до наступного етапу.'}</p>
      </section> : showingMainTransition ? <section className="workout-stage-card workout-intro-stage">
        <p className="eyebrow">РОЗМИНКУ ЗАВЕРШЕНО · ОСНОВНИЙ БЛОК</p><h1>{exercise.name}</h1>
        <div className="workout-current-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} /></div>
        <p className="workout-instruction"><strong>Техніка:</strong> {exercise.steps[0]}</p>
        <div className="workout-timer-panel"><span>{prescriptionAtLoad(plan, session.intensityPercent)} · після відліку почнеться вправа</span><strong className="workout-big-timer" role="timer" aria-live="off">{isPaused ? 'ПАУЗА' : formatWorkoutClock(timerRemaining)}</strong></div>
      </section> : showingIntro ? <section className="workout-stage-card workout-intro-stage">
        <p className="eyebrow">РОЗМИНКА · ПРИГОТУЙСЯ</p><h1>{warmupLabel(session.programId, 0)}</h1>
        <div className="workout-current-image"><img src={program.warmup.illustrationPaths?.[0]} alt="" /></div>
        <p className="workout-instruction"><strong>Техніка:</strong> {warmupInstruction(session.programId, 0)}</p>
        <div className="workout-timer-panel"><span>{isPaused ? 'Підготовку призупинено' : introStartPendingRef.current === session.sessionId ? 'Слухай стартову команду' : 'Тренування почнеться за'}</span><strong className="workout-big-timer" role="timer" aria-live="off">{isPaused ? 'ПАУЗА' : introStartPendingRef.current === session.sessionId ? 'СТАРТ' : formatWorkoutClock(timerRemaining)}</strong></div>
      </section> : <section className="workout-stage-card">
        <div className="workout-current-title"><div><p className="eyebrow">{exercise.groups[0]}</p><h1>{exercise.name}</h1></div><span className="workout-current-dose">{prescriptionAtLoad(plan, session.intensityPercent)}</span></div>
        <div className="workout-current-image"><img src={exercise.illustration} alt={exercise.illustrationAlt} /></div>
        <p className="workout-instruction"><strong>Техніка:</strong> {exercise.steps[0]}</p>
        <div className="workout-timer-panel"><span>{plan.tracking.kind === 'timer' && plan.tracking.sideSeconds ? <>Зміни руку після {plan.tracking.sideSeconds} секунд</> : plan.tracking.kind === 'timer' && plan.tracking.alternateSides ? 'Рівномірно чергуй сторони до завершення таймера' : 'Виконуй рух у комфортному рівному темпі'}</span><strong className="workout-big-timer" role="timer" aria-live="off">{formatWorkoutClock(timerRemaining)}</strong></div>
        {isPaused && <p className="workout-paused-note">{session.pauseReason === 'background' ? 'Заняття автоматично призупинене, поки вкладка була у фоні.' : 'Заняття на паузі. Залишок часу збережений.'}</p>}
      </section>}

      <div className="workout-actions">
        {isPaused ? <button type="button" className="button button-dark workout-primary-action" onClick={() => { unlockAudio(); commit(resumeWorkout(session)) }}>Продовжити <Icon name="play" size={17} /></button>
          : <button type="button" className="button button-dark workout-primary-action" onClick={() => commit(pauseWorkout(session))}>Пауза <Icon name="pause" size={17} /></button>}
        <button type="button" className="button button-outline workout-secondary-action" onClick={skip}>{showingRest ? 'Пропустити відпочинок' : showingIntro ? 'Почати зараз' : showingMainTransition ? 'Почати основний блок' : showingWarmup ? 'Пропустити рух' : showingWarmupTransition ? 'Пропустити перехід' : 'Пропустити вправу'}</button>
        <button type="button" className="workout-end-button" onClick={() => setShowExitConfirm(true)}>Завершити тренування</button>
      </div>
    </div>
    {showExitConfirm && <div className="workout-modal-backdrop"><section className="workout-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="workout-confirm-title"><p className="eyebrow">ПІДТВЕРДЖЕННЯ</p><h2 id="workout-confirm-title">Завершити тренування зараз?</h2><p>Поточний прогрес збережеться у підсумку. Незавершені вправи буде позначено як пропущені.</p><div><button type="button" className="button button-outline" onClick={() => setShowExitConfirm(false)}>Продовжити заняття</button><button type="button" className="button button-dark" onClick={finishEarly}>Завершити</button></div></section></div>}
    {timerIsRunning && <span className="sr-only" aria-live="polite">{showingRest ? `Відпочинок. Наступна вправа: ${exercise.name}` : showingIntro ? `Підготовка: ${warmupLabel(session.programId, 0)}. Старт за ${formatWorkoutClock(timerRemaining)}` : showingMainTransition ? `Перехід до основного блоку. Перша вправа: ${exercise.name}. Старт за ${formatWorkoutClock(timerRemaining)}` : showingWarmup || showingWarmupTransition ? `${warmupLabel(session.programId, session.warmupIndex)}: ${formatWorkoutClock(timerRemaining)}` : `Таймер вправи: ${formatWorkoutClock(timerRemaining)}`}</span>}
  </main>
}
