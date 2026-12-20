export type AudioSettings = {
  soundsEnabled: boolean
  voiceEnabled: boolean
  volume: number
}

export type WorkoutCue = 'exerciseStart' | 'timerEnd' | 'restStart' | 'restEnd' | 'countdown' | 'workoutComplete' | 'test'

export const AUDIO_SETTINGS_KEY = 'fit-together.audio-settings.v1'
export const AUDIO_SETTINGS_EVENT = 'fit-together:audio-settings-change'

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  soundsEnabled: true,
  voiceEnabled: true,
  volume: 65,
}

let audioContext: AudioContext | null = null
let nextSoundAt = 0
const activeOscillators = new Set<OscillatorNode>()
const musicDuckReasons = new Set<string>()
const MUSIC_VOLUME = 0.32
const MUSIC_DUCK_VOLUME = 0.045
const MUSIC_COUNTDOWN_VOLUME = MUSIC_DUCK_VOLUME
let workoutMusic: HTMLAudioElement | null = null
let musicFadeTimer = 0
let speechGeneration = 0
let speechJobId = 0
let pendingSpeechCount = 0
let estimatedSpeechEndAt = 0
const speechFinishTimers = new Map<number, number>()

export function readAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(AUDIO_SETTINGS_KEY)
    if (!raw) return DEFAULT_AUDIO_SETTINGS
    const value = JSON.parse(raw) as Partial<AudioSettings>
    return {
      soundsEnabled: typeof value.soundsEnabled === 'boolean' ? value.soundsEnabled : DEFAULT_AUDIO_SETTINGS.soundsEnabled,
      voiceEnabled: typeof value.voiceEnabled === 'boolean' ? value.voiceEnabled : DEFAULT_AUDIO_SETTINGS.voiceEnabled,
      volume: typeof value.volume === 'number' && Number.isFinite(value.volume)
        ? Math.min(100, Math.max(0, Math.round(value.volume)))
        : DEFAULT_AUDIO_SETTINGS.volume,
    }
  } catch {
    return DEFAULT_AUDIO_SETTINGS
  }
}

export function writeAudioSettings(settings: AudioSettings) {
  const normalized = {
    ...settings,
    volume: Math.min(100, Math.max(0, Math.round(settings.volume))),
  }
  try {
    window.localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(normalized))
    window.dispatchEvent(new CustomEvent(AUDIO_SETTINGS_EVENT))
  } catch {
    // Audio settings stay usable for this page even when persistent storage is blocked.
  }
  return normalized
}

function getAudioContext() {
  if (audioContext) return audioContext
  const audioWindow = window as Window & { webkitAudioContext?: typeof AudioContext }
  const AudioContextConstructor = window.AudioContext ?? audioWindow.webkitAudioContext
  if (!AudioContextConstructor) return null
  try {
    audioContext = new AudioContextConstructor()
  } catch {
    return null
  }
  return audioContext
}

/** Call directly from a tap/click so mobile browsers can unlock audio playback. */
export function unlockAudio() {
  const context = getAudioContext()
  if (context) {
    // iOS Safari can report `interrupted` after audio focus changes. Treat every
    // non-running state as needing a fresh resume from this direct user action.
    if (context.state !== 'running') void context.resume().catch(() => undefined)
    // Starting a near-silent node in the tap handler primes Web Audio on iOS.
    try {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      gain.gain.value = 0.0001
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start()
      oscillator.stop(context.currentTime + 0.025)
    } catch {
      // The next tap can retry unlocking the context if iOS denied this attempt.
    }
  }
}

function refreshMusicVolume() {
  if (!workoutMusic) return
  if (musicFadeTimer) window.clearInterval(musicFadeTimer)
  const target = musicDuckReasons.has('countdown')
    ? MUSIC_COUNTDOWN_VOLUME
    : musicDuckReasons.size
      ? MUSIC_DUCK_VOLUME
      : MUSIC_VOLUME
  const start = workoutMusic.volume
  const steps = 6
  let step = 0
  musicFadeTimer = window.setInterval(() => {
    step += 1
    if (!workoutMusic) {
      window.clearInterval(musicFadeTimer)
      musicFadeTimer = 0
      return
    }
    workoutMusic.volume = Math.min(1, Math.max(0, start + ((target - start) * step) / steps))
    if (step >= steps) {
      window.clearInterval(musicFadeTimer)
      musicFadeTimer = 0
    }
  }, 35)
}

export function setWorkoutMusicDucked(reason: string, ducked: boolean) {
  if (musicDuckReasons.has(reason) === ducked) return
  if (ducked) musicDuckReasons.add(reason)
  else musicDuckReasons.delete(reason)
  refreshMusicVolume()
}

export function startWorkoutMusic(programId: 'a' | 'b' | 'c') {
  try {
    const source = `${import.meta.env.BASE_URL}music/program-${programId}.mp3`
    if (!workoutMusic) {
      workoutMusic = new Audio(source)
      workoutMusic.preload = 'none'
      workoutMusic.loop = true
    } else if (!workoutMusic.src.endsWith(`/music/program-${programId}.mp3`)) {
      workoutMusic.pause()
      workoutMusic.src = source
      workoutMusic.load()
    }
    workoutMusic.currentTime = 0
    musicDuckReasons.clear()
    refreshMusicVolume()
    void workoutMusic.play().catch(() => undefined)
    return true
  } catch {
    return false
  }
}

export function pauseWorkoutMusic() {
  workoutMusic?.pause()
}

export function resumeWorkoutMusic(programId?: 'a' | 'b' | 'c') {
  if (!workoutMusic && programId) {
    startWorkoutMusic(programId)
    return
  }
  if (workoutMusic) void workoutMusic.play().catch(() => undefined)
}

export function stopWorkoutMusic() {
  if (musicFadeTimer) window.clearInterval(musicFadeTimer)
  musicFadeTimer = 0
  workoutMusic?.pause()
  if (workoutMusic) workoutMusic.currentTime = 0
  musicDuckReasons.clear()
  refreshMusicVolume()
}

export function fadeOutWorkoutMusic(durationMs = 4 * 60_000) {
  if (!workoutMusic) return
  if (musicFadeTimer) window.clearInterval(musicFadeTimer)
  const startVolume = workoutMusic.volume
  const startedAt = Date.now()
  const audio = workoutMusic
  musicFadeTimer = window.setInterval(() => {
    if (workoutMusic !== audio) {
      window.clearInterval(musicFadeTimer)
      musicFadeTimer = 0
      return
    }
    const progress = Math.min(1, Math.max(0, (Date.now() - startedAt) / durationMs))
    audio.volume = startVolume * (1 - progress)
    if (progress >= 1) {
      window.clearInterval(musicFadeTimer)
      musicFadeTimer = 0
      audio.pause()
      audio.currentTime = 0
      musicDuckReasons.clear()
    }
  }, 1000)
}

const cueNotes: Record<WorkoutCue, number[]> = {
  exerciseStart: [740],
  timerEnd: [587, 784],
  restStart: [494],
  restEnd: [523, 659, 784],
  countdown: [880],
  workoutComplete: [523, 659, 784, 1047],
  test: [659, 784],
}

export function playWorkoutCue(cue: WorkoutCue, settings = readAudioSettings()) {
  if (!settings.soundsEnabled || settings.volume <= 0 || document.visibilityState === 'hidden') return false
  const context = getAudioContext()
  if (!context) return false
  if (context.state !== 'running') {
    // Safari may suspend or interrupt the context between cues. Resume and retry
    // this cue once the browser confirms audio can render; never queue it while
    // the page is hidden, so background cues cannot play late.
    void context.resume().then(() => {
      if (context.state === 'running' && document.visibilityState !== 'hidden') playWorkoutCue(cue, settings)
    }).catch(() => undefined)
    return true
  }

  const now = context.currentTime
  let startAt = Math.max(now + 0.01, nextSoundAt)
  for (const frequency of cueNotes[cue]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const duration = 0.09
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, startAt)
    gain.gain.setValueAtTime(0.0001, startAt)
    const cueVolume = cue === 'countdown' ? 0.36 : 0.12
    gain.gain.linearRampToValueAtTime((settings.volume / 100) * cueVolume, startAt + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    activeOscillators.add(oscillator)
    oscillator.onended = () => activeOscillators.delete(oscillator)
    oscillator.start(startAt)
    oscillator.stop(startAt + duration + 0.005)
    startAt += duration + 0.045
  }
  nextSoundAt = startAt
  return true
}

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
}

function preferredVoice() {
  if (!canSpeak()) return null
  const voices = window.speechSynthesis.getVoices()
  const normalizedLanguage = (voice: SpeechSynthesisVoice) => voice.lang.replace(/_/g, '-').toLowerCase()
  return voices.find((voice) => /^uk(?:-|$)/i.test(normalizedLanguage(voice)))
    ?? voices.find((voice) => /^en(?:-|$)/i.test(normalizedLanguage(voice)))
    ?? null
}

export function speechLanguage() {
  const voice = preferredVoice()
  if (!voice) return null
  const language = voice?.lang.replace(/_/g, '-').toLowerCase()
  if (language?.startsWith('uk')) return 'uk'
  if (language?.startsWith('en')) return 'en'
  return null
}

function waitForSpeechVoices(timeoutMs = 1800) {
  const synth = window.speechSynthesis
  if (synth.getVoices().length) return Promise.resolve()
  return new Promise<void>((resolve) => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      synth.removeEventListener('voiceschanged', onVoicesChanged)
      resolve()
    }
    const onVoicesChanged = () => { if (synth.getVoices().length) finish() }
    const timer = window.setTimeout(finish, timeoutMs)
    synth.addEventListener('voiceschanged', onVoicesChanged)
    void synth.getVoices()
  })
}

export async function waitForSpeechLanguage() {
  if (!canSpeak()) return null
  const initial = speechLanguage()
  if (initial) return initial
  await waitForSpeechVoices()
  return speechLanguage()
}

export function speakWorkoutText(text: string, settings = readAudioSettings(), englishText = text, onComplete?: () => void, waitForVoices = true) {
  if (!settings.voiceEnabled || settings.volume <= 0 || document.visibilityState === 'hidden' || !canSpeak()) {
    onComplete?.()
    return false
  }
  if (waitForVoices && /Windows/i.test(navigator.userAgent) && window.speechSynthesis.getVoices().length === 0) {
    const generation = speechGeneration
    void waitForSpeechVoices().then(() => {
      if (generation !== speechGeneration) {
        onComplete?.()
        return
      }
      speakWorkoutText(text, settings, englishText, onComplete, false)
    })
    return true
  }
  let finishCurrent: (() => void) | null = null
  try {
    const voice = preferredVoice()
    const voiceLanguage = voice?.lang.replace(/_/g, '-').toLowerCase()
    const isUkrainian = Boolean(voiceLanguage && /^uk(?:-|$)/i.test(voiceLanguage))
    const utterance = new SpeechSynthesisUtterance(isUkrainian ? text : englishText)
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang ?? 'en-US'
    utterance.rate = 0.96
    utterance.pitch = 1
    utterance.volume = Math.min(1, Math.max(0, settings.volume / 100))
    const generation = speechGeneration
    const jobId = ++speechJobId
    let speechFinished = false
    const finishSpeech = () => {
      if (generation !== speechGeneration || speechFinished) return
      speechFinished = true
      const timer = speechFinishTimers.get(jobId)
      if (timer !== undefined) window.clearTimeout(timer)
      speechFinishTimers.delete(jobId)
      pendingSpeechCount = Math.max(0, pendingSpeechCount - 1)
      try {
        onComplete?.()
      } finally {
        if (pendingSpeechCount === 0) {
          musicDuckReasons.delete('speech')
          refreshMusicVolume()
        }
      }
    }
    finishCurrent = finishSpeech
    const scheduleFallback = (delay: number) => {
      const previousTimer = speechFinishTimers.get(jobId)
      if (previousTimer !== undefined) window.clearTimeout(previousTimer)
      speechFinishTimers.set(jobId, window.setTimeout(finishSpeech, delay))
    }
    const now = Date.now()
    const estimatedDuration = Math.max(7_000, utterance.text.length * 140)
    const delayUntilFallback = Math.max(0, estimatedSpeechEndAt - now) + estimatedDuration + 2_000
    estimatedSpeechEndAt = Math.max(now, estimatedSpeechEndAt) + estimatedDuration
    utterance.onstart = () => {
      setWorkoutMusicDucked('speech', true)
      scheduleFallback(estimatedDuration + 2_000)
    }
    utterance.onend = finishSpeech
    utterance.onerror = finishSpeech
    pendingSpeechCount += 1
    scheduleFallback(delayUntilFallback)
    window.speechSynthesis.speak(utterance)
    // WebKit can leave a newly queued utterance paused after an audio-session
    // interruption; resume is safe when it is already active.
    window.speechSynthesis.resume()
    return true
  } catch {
    if (finishCurrent) finishCurrent()
    else onComplete?.()
    return false
  }
}

export function stopAudioForBackground() {
  speechGeneration += 1
  for (const timer of speechFinishTimers.values()) window.clearTimeout(timer)
  speechFinishTimers.clear()
  pendingSpeechCount = 0
  estimatedSpeechEndAt = 0
  musicDuckReasons.clear()
  refreshMusicVolume()
  pauseWorkoutMusic()
  if (canSpeak()) window.speechSynthesis.cancel()
  if (audioContext) {
    for (const oscillator of activeOscillators) {
      try { oscillator.stop() } catch { /* It may already have stopped. */ }
    }
    activeOscillators.clear()
    nextSoundAt = audioContext.currentTime
  }
}
