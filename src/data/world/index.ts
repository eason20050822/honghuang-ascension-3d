import p from './places'
import w from './worldTypes'
import a from './pills'
import c from './caves'
import s from './sects'
import m from './materials'
import d from './disciples'
import g1 from './terms1'
import g2 from './terms2'
import g3 from './terms3'
import g4 from './terms4'
export const places: readonly (readonly [
  string,
  number,
  number,
  'peak' | 'palace' | 'tree' | 'sea' | 'void',
  string,
  number,
])[] = p
export const pills: readonly (readonly [string, number, number, string])[] = a
type Pair = readonly [string, string]
export const caves: readonly Pair[] = c,
  sects: readonly Pair[] = s,
  materials: readonly Pair[] = m,
  disciples: readonly Pair[] = d
export const worldTypes: readonly (readonly [string, string, string])[] = w
export const glossary: readonly Pair[] = [...g1, ...g2, ...g3, ...g4]
