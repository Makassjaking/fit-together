import { programList } from '../../data/programs'
import { PageIntro } from '../../shared/components/PageIntro'
import { ProgramCard } from '../../shared/components/ProgramCard'

export function ProgramsPage() {
  return <><PageIntro eyebrow="ТВІЙ РИТМ · ТВОЯ КОМАНДА" title="Тренування" description="Обери напрям, який пасує твоєму настрою. Кожна програма розрахована приблизно на 35–40 хвилин." /><section className="program-section program-list-section"><div className="program-grid">{programList.map((program) => <ProgramCard key={program.id} program={program} />)}</div><div className="notice-card"><span className="notice-mark">i</span><p>Детальний склад вправ і навантаження з’являться після погодження плану першого місяця.</p></div></section></>
}
