import type { Program } from '../../data/programs'
import { Icon } from './Icon'

export function ProgramCard({ program }: { program: Program }) {
  return <article className={`program-card tone-${program.tone}`} aria-labelledby={`program-card-title-${program.id}`}>
    <div className="program-card-top"><span className="program-letter">{program.letter}</span><span className="program-time"><Icon name="clock" size={15} />{program.duration}</span></div>
    <div className="program-card-copy"><span className="program-focus">{program.focus}</span><h3 id={`program-card-title-${program.id}`}>{program.title}</h3><p>{program.description}</p></div>
    <div className="program-card-actions">
      <a className="program-start-link" href={`#/workout/${program.id}`} aria-label={`Почати тренування ${program.letter}: ${program.title}`}>Почати тренування <Icon name="play" size={17} /></a>
      <a className="program-link" href={`#/programs/${program.id}`} aria-label={`Деталі програми ${program.letter}: ${program.title}`}>Деталі <Icon name="arrow" size={16} /></a>
    </div>
  </article>
}
