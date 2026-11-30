import { useEffect, useState } from 'react'
import { WORKOUT_HISTORY_EVENT, readWorkoutHistory } from './workoutHistory'

export function useWorkoutHistory() {
  const [state, setState] = useState(readWorkoutHistory)
  useEffect(() => {
    const refresh = () => setState(readWorkoutHistory())
    window.addEventListener(WORKOUT_HISTORY_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(WORKOUT_HISTORY_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  return state
}
