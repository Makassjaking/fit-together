import type { Program } from '../../data/programs'
import { Icon } from './Icon'

export function ProgramCard({ program }: { program: Program }) {
  return <article className={`program-card tone-${program.tone}`}><div className="program-card-top"><span className="program-letter">{program.letter}</span><span className="program-time"><Icon name="clock" size={15} />{program.duration}</span></div><div className="program-card-copy"><span className="program-focus">{program.focus}</span><h3>{program.title}</h3><p>{program.description}</p></div><a className="program-link" href={`#/programs/${program.id}`}>Переглянути програму <Icon name="arrow" size={16} /></a></article>
}
