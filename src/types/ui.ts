import type { Game, Battle, Command, Stage, Panel } from './index'
export type Point = [number, number, number]
export type Act = (type: Command, id?: number, second?: number) => void
export interface EventFx {
  name: string
  stamp: number
}
export interface UI {
  s: Game
  act: Act
  stage: Stage
  go: (stage: Stage) => void
  panel: Panel
  open: (panel: Panel) => void
  selected: number
  pick: (id: number) => void
  notify: (message: string) => void
  replace: (s: Game) => void
  battle?: Battle
  round: number
  fx: EventFx
  hidden: boolean
}
export interface SceneProps extends UI {
  focus: (point: Point, distance: number) => void
}
