import { useEffect, useState } from 'react'
import { Icon } from '../../shared/components/Icon'
import { PageIntro } from '../../shared/components/PageIntro'
import {
  canSpeak, playWorkoutCue, readAudioSettings, speakWorkoutText, unlockAudio, waitForSpeechLanguage,
  stopAudioForBackground, writeAudioSettings, type AudioSettings,
} from './audioSettings'
import './settings.css'

function SettingSwitch({ label, description, checked, onChange }: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return <div className="audio-setting-row">
    <span className="audio-setting-copy"><strong>{label}</strong><small>{description}</small></span>
    <button type="button" className={`audio-switch ${checked ? 'is-on' : ''}`} role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>
  </div>
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AudioSettings>(readAudioSettings)
  const [audioStatus, setAudioStatus] = useState('')

  useEffect(() => {
    const stopWhenHidden = () => {
      if (document.visibilityState === 'hidden') stopAudioForBackground()
    }
    document.addEventListener('visibilitychange', stopWhenHidden)
    window.addEventListener('pagehide', stopAudioForBackground)
    return () => {
      document.removeEventListener('visibilitychange', stopWhenHidden)
      window.removeEventListener('pagehide', stopAudioForBackground)
    }
  }, [])

  const update = (changes: Partial<AudioSettings>) => {
    setSettings(writeAudioSettings({ ...settings, ...changes }))
    setAudioStatus('Налаштування збережено на цьому пристрої.')
  }

  const testSound = () => {
    unlockAudio()
    if (settings.volume === 0) {
      setAudioStatus('Гучність встановлена на 0%. Підніми повзунок, щоб почути сигнал.')
      return
    }
    setAudioStatus(playWorkoutCue('test', { ...settings, soundsEnabled: true })
      ? 'Тестовий сигнал відтворюється.'
      : 'Браузер не надав доступ до аудіо. Торкнися кнопки ще раз або перевір гучність пристрою.')
  }

  const testVoice = async () => {
    unlockAudio()
    if (!canSpeak()) {
      setAudioStatus('У цьому браузері голосовий синтез недоступний. Звукові сигнали працюватимуть окремо.')
      return
    }
    if (settings.volume === 0) {
      setAudioStatus('Гучність встановлена на 0%. Підніми повзунок, щоб почути голос.')
      return
    }
    setAudioStatus('Перевіряю доступні голоси браузера…')
    const language = await waitForSpeechLanguage()
    if (!language) {
      setAudioStatus('Браузер не надав українського або англійського системного голосу. Перевір голоси мовлення у Windows; звукові сигнали працюватимуть окремо.')
      return
    }
    const played = speakWorkoutText('Наступна вправа: присідання. Тридцять секунд.', { ...settings, voiceEnabled: true }, 'Next exercise: squats. Thirty seconds.')
    setAudioStatus(played
      ? language === 'uk' ? 'Тестова підказка звучить українською.' : 'Український голос недоступний; тестова підказка звучить англійською.'
      : 'У браузері не знайдено українського або англійського голосу. Звукові сигнали працюватимуть окремо.')
  }

  return <>
    <PageIntro eyebrow="ТВОЇ НАЛАШТУВАННЯ" title="Просто і приватно" description="Керуй звуком тренувань. Налаштування зберігаються лише на цьому пристрої." />

    <section className="audio-settings-panel" aria-labelledby="audio-settings-title">
      <div className="audio-settings-heading"><span className="setting-icon"><Icon name="settings" /></span><div><p className="eyebrow">ПІД ЧАС ЗАНЯТТЯ</p><h2 id="audio-settings-title">Звук і голос</h2></div></div>
      <SettingSwitch label="Звукові сигнали" description="Початок вправи, відпочинок і завершення." checked={settings.soundsEnabled} onChange={(soundsEnabled) => update({ soundsEnabled })} />
      <SettingSwitch label="Голосові підказки" description="Український голос; якщо його немає — англійський." checked={settings.voiceEnabled} onChange={(voiceEnabled) => update({ voiceEnabled })} />

      <label className="audio-volume-row" htmlFor="audio-volume">
        <span><strong>Гучність</strong><small>Окремо для сигналів і голосу</small></span>
        <span className="audio-volume-value">{settings.volume}%</span>
        <input id="audio-volume" type="range" min="0" max="100" step="1" value={settings.volume} onChange={(event) => update({ volume: Number(event.target.value) })} aria-label="Гучність звуку та голосу" />
      </label>

      <div className="audio-test-actions"><button type="button" className="button button-outline" onClick={testSound}>Прослухати сигнал</button><button type="button" className="button button-dark" onClick={testVoice}>Перевірити голос</button></div>
      <p className="audio-settings-note" role="status" aria-live="polite">{audioStatus || (!canSpeak() ? 'Голосовий синтез залежить від можливостей браузера; сигнали працюють незалежно.' : 'Спочатку використовується український голос, а за його відсутності — англійський. Перевір звучання кнопкою нижче.')}</p>
    </section>

    <section className="settings-list" aria-label="Інші налаштування">
      <article className="setting-row"><span className="setting-icon"><Icon name="people" /></span><div><strong>Мова інтерфейсу</strong><p>Українська</p></div><span className="setting-value">UA</span></article>
      <article className="setting-row"><span className="setting-icon"><Icon name="settings" /></span><div><strong>Зберігання даних</strong><p>Налаштування й прогрес заняття зберігаються на цьому пристрої, без реєстрації.</p></div><span className="setting-value">Локально</span></article>
      <article className="setting-row"><span className="setting-icon"><Icon name="spark" /></span><div><strong>Резервна копія</strong><p>Експорт і відновлення даних будуть доступні в наступній версії.</p></div><span className="setting-value setting-pending">Згодом</span></article>
      <article className="setting-row"><span className="setting-icon"><Icon name="leaf" /></span><div><strong>Офлайн-доступ</strong><p>Підготовка до встановлення на головний екран і роботи без мережі.</p></div><span className="setting-value setting-pending">Готується</span></article>
    </section>
    <div className="settings-note"><span>✳</span><p>Жодні акаунти чи платні сервіси для першої версії не потрібні.</p></div>
  </>
}
