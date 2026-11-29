export type ProgramId = 'a' | 'b' | 'c'

export type Program = {
  id: ProgramId
  letter: string
  title: string
  description: string
  focus: string
  duration: string
  tone: 'moss' | 'clay' | 'sky'
}

export const programs: Record<ProgramId, Program> = {
  a: { id: 'a', letter: 'A', title: 'Все тіло', description: 'Збалансований рух для всього тіла — у комфортному темпі.', focus: 'Загальна активність', duration: '35–40 хв', tone: 'moss' },
  b: { id: 'b', letter: 'B', title: 'Спина, корпус і мобільність', description: 'Увага до стабільності корпусу, спини та свободи руху.', focus: 'Контроль і мобільність', duration: '35–40 хв', tone: 'clay' },
  c: { id: 'c', letter: 'C', title: 'Кардіо та витривалість', description: 'Рух для витривалості, координації та загального тонусу.', focus: 'Ритм і витривалість', duration: '35–40 хв', tone: 'sky' },
}

export const programList = Object.values(programs)
