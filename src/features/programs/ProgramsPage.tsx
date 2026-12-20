import { programList } from '../../data/programs'
import { PageIntro } from '../../shared/components/PageIntro'
import { ProgramCard } from '../../shared/components/ProgramCard'

export function ProgramsPage() {
  return <>
    <PageIntro eyebrow="ТВІЙ РИТМ · ТВОЯ КОМАНДА" title="Тренування" description="Обери картку A, B або C. Натисни велику кнопку «Почати тренування», щоб перейти до налаштування й запуску заняття." />
    <section className="program-section program-list-section">
      <div className="program-grid">{programList.map((program) => <ProgramCard key={program.id} program={program} />)}</div>
      <div className="notice-card"><span className="notice-mark">i</span><p>Рекомендований ритм: понеділок — A, середа — B, п’ятниця — C. Між заняттями — день без силового тренування для відновлення.</p></div>
      <div className="program-month-note"><strong>Адаптація першого місяця</strong><span>Перші два тижні — довший відпочинок. На третьому й четвертому тижнях паузи поступово скорочуються, кількість підходів лишається однаковою.</span></div>
    </section>
  </>
}
