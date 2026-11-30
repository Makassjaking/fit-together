import { useEffect, useState } from 'react'
import { programs, type ProgramId } from './data/programs'
import { exercisesById } from './data/exercises'
import { ExercisesPage } from './features/exercises/ExercisesPage'
import { ExerciseDetailPage } from './features/exercises/ExerciseDetailPage'
import { HomePage } from './features/home/HomePage'
import { ProgramDetailPage } from './features/programs/ProgramDetailPage'
import { ProgramsPage } from './features/programs/ProgramsPage'
import { SettingsPage } from './features/settings/SettingsPage'
import { StatisticsPage } from './features/statistics/StatisticsPage'
import { AppShell, type AppSection } from './shared/components/AppShell'
import { WorkoutPage } from './features/workout/WorkoutPage'
import { readWorkoutSession, WORKOUT_SESSION_EVENT } from './features/workout/workoutSession'
import { HistoryPage } from './features/history/HistoryPage'

type Route = { section: AppSection | 'workout'; programId?: ProgramId; exerciseId?: string }

function readRoute(): Route {
  const path = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (path[0] === 'workout') return { section: 'workout', ...(path[1] && Object.prototype.hasOwnProperty.call(programs, path[1]) ? { programId: path[1] as ProgramId } : {}) }
  if (path[0] === 'programs' && path[1] && Object.prototype.hasOwnProperty.call(programs, path[1])) return { section: 'programs', programId: path[1] as ProgramId }
  if (path[0] === 'programs' || path[0] === 'trainings') return { section: 'programs' }
  if (path[0] === 'exercises' && path[1] && Object.prototype.hasOwnProperty.call(exercisesById, path[1])) return { section: 'exercises', exerciseId: path[1] }
  if (path[0] === 'exercises') return { section: 'exercises' }
  if (path[0] === 'statistics') return { section: 'statistics' }
  if (path[0] === 'history') return { section: 'history' }
  if (path[0] === 'settings') return { section: 'settings' }
  return { section: 'home' }
}

function App() {
  const [route, setRoute] = useState<Route>(readRoute)
  const [activeWorkout, setActiveWorkout] = useState(() => readWorkoutSession())
  useEffect(() => {
    const onHashChange = () => setRoute(readRoute())
    const syncWorkout = () => setActiveWorkout(readWorkoutSession())
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener(WORKOUT_SESSION_EVENT, syncWorkout)
    window.addEventListener('storage', syncWorkout)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener(WORKOUT_SESSION_EVENT, syncWorkout)
      window.removeEventListener('storage', syncWorkout)
    }
  }, [])

  if (route.section === 'workout') return <WorkoutPage requestedProgramId={route.programId} />

  let page
  if (route.section === 'home') page = <HomePage />
  else if (route.section === 'programs' && route.programId) page = <ProgramDetailPage program={programs[route.programId]} />
  else if (route.section === 'programs') page = <ProgramsPage />
  else if (route.section === 'exercises' && route.exerciseId) page = <ExerciseDetailPage exercise={exercisesById[route.exerciseId]} />
  else if (route.section === 'exercises') page = <ExercisesPage />
  else if (route.section === 'statistics') page = <StatisticsPage />
  else if (route.section === 'history') page = <HistoryPage />
  else page = <SettingsPage />

  const resumableWorkout = activeWorkout && activeWorkout.stage !== 'complete' ? activeWorkout : null
  const resumableProgram = resumableWorkout ? programs[resumableWorkout.programId] : null
  return <AppShell activeSection={route.section}>{page}{resumableWorkout && resumableProgram && <a className="workout-resume-banner" href={`#/workout/${resumableProgram.id}`}><span><b>Тренування {resumableProgram.letter} призупинене</b><small>Прогрес збережено на цьому пристрої</small></span><span className="workout-resume-action">Продовжити <b aria-hidden="true">→</b></span></a>}</AppShell>
}

export default App
