export type AudioSettings = {
  soundsEnabled: boolean
  voiceEnabled: boolean
  volume: number
  restWarningEnabled: boolean
}

export type WorkoutCue = 'exerciseStart' | 'timerEnd' | 'restStart' | 'restEnd' | 'restWarning' | 'countdown' | 'workoutComplete' | 'test'

export const AUDIO_SETTINGS_KEY = 'fit-together.audio-settings.v1'
export const AUDIO_SETTINGS_EVENT = 'fit-together:audio-settings-change'

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  soundsEnabled: true,
  voiceEnabled: true,
  volume: 65,
  restWarningEnabled: true,
}

let audioContext: AudioContext | null = null
let nextSoundAt = 0
const activeOscillators = new Set<OscillatorNode>()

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
      restWarningEnabled: typeof value.restWarningEnabled === 'boolean' ? value.restWarningEnabled : DEFAULT_AUDIO_SETTINGS.restWarningEnabled,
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
  if (context?.state === 'suspended') void context.resume().catch(() => undefined)
}

const cueNotes: Record<WorkoutCue, number[]> = {
  exerciseStart: [740],
  timerEnd: [587, 784],
  restStart: [494],
  restEnd: [523, 659, 784],
  restWarning: [659, 587],
  countdown: [880],
  workoutComplete: [523, 659, 784, 1047],
  test: [659, 784],
}

export function playWorkoutCue(cue: WorkoutCue, settings = readAudioSettings()) {
  if (!settings.soundsEnabled || settings.volume <= 0 || document.visibilityState === 'hidden') return false
  const context = getAudioContext()
  if (!context) return false
  if (context.state === 'suspended') void context.resume().catch(() => undefined)

  const now = context.currentTime
  let startAt = Math.max(now + 0.01, nextSoundAt)
  for (const frequency of cueNotes[cue]) {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const duration = cue === 'restWarning' ? 0.075 : 0.09
    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, startAt)
    gain.gain.setValueAtTime(0.0001, startAt)
    gain.gain.linearRampToValueAtTime((settings.volume / 100) * 0.12, startAt + 0.012)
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
  return voices.find((voice) => /^uk(?:-|$)/i.test(voice.lang))
    ?? voices.find((voice) => /^en(?:-|$)/i.test(voice.lang))
    ?? null
}

export function speechLanguage() {
  const voice = preferredVoice()
  return voice?.lang.toLowerCase().startsWith('uk') ? 'uk' : voice?.lang.toLowerCase().startsWith('en') ? 'en' : null
}

export function speakWorkoutText(text: string, settings = readAudioSettings(), englishText = text) {
  if (!settings.voiceEnabled || settings.volume <= 0 || document.visibilityState === 'hidden' || !canSpeak()) return false
  try {
    const voice = preferredVoice()
    if (!voice) return false
    const isUkrainian = /^uk(?:-|$)/i.test(voice.lang)
    const utterance = new SpeechSynthesisUtterance(isUkrainian ? text : englishText)
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = 0.96
    utterance.pitch = 1
    utterance.volume = Math.min(1, Math.max(0, settings.volume / 100))
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    return true
  } catch {
    return false
  }
}

export function stopAudioForBackground() {
  if (canSpeak()) window.speechSynthesis.cancel()
  if (audioContext) {
    for (const oscillator of activeOscillators) {
      try { oscillator.stop() } catch { /* It may already have stopped. */ }
    }
    activeOscillators.clear()
    nextSoundAt = audioContext.currentTime
  }
}
