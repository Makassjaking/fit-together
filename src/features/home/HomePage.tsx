import { programList } from '../../data/programs'
import { Icon } from '../../shared/components/Icon'
import { PageIntro } from '../../shared/components/PageIntro'
import { ProgramCard } from '../../shared/components/ProgramCard'

export function HomePage() {
  return <>
    <PageIntro eyebrow="FIT TOGETHER · ТВОЯ ПРОГРАМА РУХУ" title={<>Привіт!<br className="desktop-break" /> Рухаймося <span className="accent-text">разом.</span></>} description="Три тренування на тиждень, які допоможуть зробити рух частиною твого життя." action={<a className="button button-dark" href="#/programs">Обрати тренування <Icon name="arrow" size={17} /></a>} />
    <section className="program-section" aria-labelledby="programs-title"><div className="section-title-row"><div><p className="eyebrow">ТРИ НАПРЯМИ · ОДНА КОМАНДА</p><h2 id="programs-title">Твій план руху</h2></div><a className="subtle-link" href="#/programs">Усі тренування <Icon name="arrow" size={15} /></a></div><div className="program-grid">{programList.map((program) => <ProgramCard key={program.id} program={program} />)}</div></section>
    <section className="dashboard-grid" aria-label="Твоя статистика та останнє тренування"><div className="panel stats-panel"><div className="panel-heading"><div><p className="eyebrow">ТВІЙ ПРОГРЕС</p><h2>Рух у цифрах</h2></div><a className="round-link" href="#/statistics" aria-label="Перейти до статистики"><Icon name="arrow" size={17} /></a></div><div className="stat-list"><div className="stat-item"><strong>0</strong><span>тренувань</span></div><div className="stat-item"><strong>0 <small>хв</small></strong><span>у русі</span></div><div className="stat-item"><strong>—</strong><span>останнє заняття</span></div></div><p className="panel-footnote">Твоя історія почнеться після першого заняття.</p></div><div className="panel latest-panel"><div className="panel-heading"><div><p className="eyebrow">НЕЩОДАВНО</p><h2>Останнє тренування</h2></div><span className="latest-icon"><Icon name="spark" size={18} /></span></div><div className="empty-latest"><span className="empty-orbit"><Icon name="leaf" size={25} /></span><div><strong>Тут буде твій рух</strong><p>Завершене тренування з’явиться тут разом із датою та тривалістю.</p></div></div></div></section>
    <section className="catalog-banner"><div className="catalog-symbol"><Icon name="exercises" size={23} /></div><div><p className="eyebrow">ВИВЧАЙ РУХ</p><h2>Кожна вправа — зрозуміло</h2><p>Каталог із технікою, диханням і порадами з безпечного виконання.</p></div><a className="button button-outline" href="#/exercises">До каталогу вправ <Icon name="arrow" size={16} /></a></section>
    <footer className="page-footer"><span>FIT TOGETHER</span><span>РАЗОМ — КРОК ЗА КРОКОМ <b>✳</b></span></footer>
  </>
}
