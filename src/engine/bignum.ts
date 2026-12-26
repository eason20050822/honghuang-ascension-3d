/** Decimal floating point. A nonzero value is m × 10^(e-41), with 42 significant digits.
 * Save files use canonical decimal strings so JSON never converts a balance to a float.
 */
type Amount = BigNum | number | string
const P = 42
const LIMIT = 1_000_000_000
const ten = Array.from({ length: 2 * P + 5 }, (_, i) => 10n ** BigInt(i))
const units = [
  '',
  '万',
  '亿',
  '兆',
  '京',
  '垓',
  '秭',
  '穰',
  '沟',
  '涧',
  '正',
  '载',
  '极',
  '恒河沙',
  '阿僧祇',
  '那由他',
  '不可思议',
  '无量大数',
  '元会',
  '鸿蒙元',
]

function normalize(coefficient: bigint, scale: number): [bigint, number] {
  if (!coefficient || Number.isNaN(scale)) return [0n, 0]
  const sign = coefficient < 0n ? -1n : 1n
  let digits = sign * coefficient
  const length = digits.toString().length
  let exponent = length - 1 + scale
  if (length <= P) digits *= ten[P - length]
  else {
    const factor = ten[length - P]
    digits = (digits + factor / 2n) / factor
    if (digits === ten[P]) {
      digits /= 10n
      exponent++
    }
  }
  if (exponent < -LIMIT) return [0n, 0]
  if (exponent > LIMIT) return [sign * (ten[P] - 1n), LIMIT]
  return [sign * digits, exponent]
}

function parse(value: string): [bigint, number] {
  const match = /^([+-]?)(\d*)\.?([0-9]*)(?:[eE]([+-]?\d+))?$/.exec(value.trim())
  if (!match) return [0n, 0]
  const digits = (match[2] + match[3]).replace(/^0+/, '')
  if (!digits) return [0n, 0]
  const head = digits.slice(0, P + 1)
  const scale = Number(match[4] || '0') - match[3].length + digits.length - head.length
  return normalize(BigInt(head) * (match[1] === '-' ? -1n : 1n), scale)
}

function decimal(digits: string, point: number): string {
  if (point <= 0) return '0.' + '0'.repeat(-point) + digits
  if (point >= digits.length) return digits.padEnd(point, '0')
  return digits.slice(0, point) + '.' + digits.slice(point)
}

export class BigNum {
  private m: bigint
  private e: number
  constructor(value: Amount = 0) {
    if (value instanceof BigNum) {
      this.m = value.m
      this.e = value.e
    } else {
      ;[this.m, this.e] = parse(String(value))
    }
  }

  private static create(m: bigint, scale: number): BigNum {
    const n = Object.create(BigNum.prototype) as BigNum
    ;[n.m, n.e] = normalize(m, scale)
    return n
  }

  private static of(value: Amount) {
    return value instanceof BigNum ? value : new BigNum(value)
  }

  cmp(value: Amount): number {
    const b = BigNum.of(value)
    if (this.m && b.m && this.m > 0n === b.m > 0n && this.e !== b.e) return this.e > b.e === this.m > 0n ? 1 : -1
    return this.m < b.m ? -1 : this.m > b.m ? 1 : 0
  }

  add(value: Amount): BigNum {
    const b = BigNum.of(value)
    if (!this.m) return b
    if (!b.m) return this
    const [hi, lo] = this.e >= b.e ? [this, b] : [b, this]
    const d = hi.e - lo.e
    if (d > P + 1) return hi
    return BigNum.create(hi.m * ten[d] + lo.m, lo.e - P + 1)
  }

  sub(value: Amount): BigNum {
    const b = BigNum.of(value)
    return this.add(BigNum.create(-b.m, b.e - P + 1))
  }

  mul(value: Amount): BigNum {
    const b = BigNum.of(value)
    return BigNum.create(this.m * b.m, this.e + b.e - 2 * (P - 1))
  }

  div(value: Amount): BigNum {
    const b = BigNum.of(value)
    if (!b.m) return new BigNum()
    return BigNum.create((this.m * ten[P + 1]) / b.m, this.e - b.e - P - 1)
  }

  pow(power: number): BigNum {
    if (!Number.isFinite(power)) return new BigNum()
    if (power === 0) return new BigNum(1)
    if (!this.m || (this.m < 0n && !Number.isInteger(power))) return new BigNum()
    if (!Number.isSafeInteger(power)) {
      // Only fractional or out-of-range exponents use an approximate logarithm.
      const log = (this.e + Math.log10(Math.abs(Number(this.m)) / 1e41)) * power
      if (!Number.isFinite(log)) return log > 0 ? BigNum.create(1n, LIMIT + 1) : new BigNum()
      const e = Math.floor(log)
      const factor = new BigNum(10 ** (log - e))
      return BigNum.create(factor.m, e + factor.e - P + 1)
    }
    let result = new BigNum(1)
    let base: BigNum = power < 0 ? result.div(this) : this
    for (let i = Math.abs(power); i > 0; i = Math.floor(i / 2)) {
      if (i % 2) result = result.mul(base)
      if (i > 1) base = base.mul(base)
    }
    return result
  }

  toString(): string {
    if (!this.m) return '0'
    const sign = this.m < 0n ? '-' : ''
    const digits = this.m.toString().slice(sign.length).replace(/0+$/, '')
    return sign + (this.e < -6 || this.e > 20 ? decimal(digits, 1) + 'e' + this.e : decimal(digits, this.e + 1))
  }

  toJSON(): string {
    return this.toString()
  }

  format(precision = 2): string {
    if (!this.m) return '0'
    const sign = this.m < 0n ? '-' : ''
    const places = Math.min(12, Math.max(0, Math.floor(precision))) || 0
    let e = this.e
    const useScientific = (x: number) => x < -places || x >= units.length * 4
    const point = (x: number) => (useScientific(x) ? 1 : x < 0 ? x + 1 : (x % 4) + 1)
    const factor = ten[P - point(e) - places]
    const rounded = ((this.m < 0n ? -this.m : this.m) + factor / 2n) / factor
    let digits = rounded.toString()
    if (digits.length > point(e) + places) e++
    digits = digits.replace(/0+$/, '')
    const suffix = useScientific(e) ? 'e' + e : units[Math.max(0, Math.floor(e / 4))]
    return sign + decimal(digits, point(e)) + suffix
  }
}

export function fmt(value: Amount): string {
  return (value instanceof BigNum ? value : new BigNum(value)).format()
}
