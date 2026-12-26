import assert from 'node:assert/strict'
import { BigNum, fmt } from '../../src/engine/bignum'

const ordered = [
  '-1e1000000000',
  '-2e12000',
  '-1',
  '-1e-1000000000',
  '0',
  '1e-1000000000',
  '1',
  '2e12000',
  '1e1000000000',
].map((x) => new BigNum(x))
for (const [i, a] of ordered.entries()) {
  for (const [j, b] of ordered.entries()) assert.equal(a.cmp(b), Math.sign(i - j))
  assert.equal(a.sub(a).toString(), '0')
  assert.equal(a.mul(0).toString(), '0')
  if (a.cmp(0)) assert.equal(a.div(a).toString(), '1')
}

for (const e of [-999999999, -12000, 12000, 999999999]) {
  const a = new BigNum(`-7.5e${e}`)
  const b = new BigNum(`2.5e${e}`)
  assert.equal(a.add(b).toString(), `-5e${e}`)
  assert.equal(b.sub(a).toString(), `1e${e + 1}`)
  assert.equal(a.div(b).toString(), '-3')
  assert.equal(a.mul(`-4e${-e}`).toString(), '30')
  assert.equal(a.div(-3).cmp(b), 0)
}
const huge = new BigNum('1e1000000000')
const tiny = new BigNum('1e-1000000000')
assert.equal(huge.add(tiny).cmp(huge), 0)
assert.equal(tiny.div(huge).toString(), '0')
assert.equal(huge.div(tiny).toString(), '9.' + '9'.repeat(41) + 'e1000000000')
assert.equal(new BigNum(-2).pow(-3).toString(), '-0.125')
const base = new BigNum('1e12000')
assert.equal(base.add('1e11959').sub(base).toString(), '1e11959')
assert.equal(base.add('4e11958').cmp(base), 0)
assert.equal(base.add('5e11958').sub(base).toString(), '1e11959')

// Every 10⁴ step must promote the suffix when rounding carries.
const suffixes = [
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
  'e80',
]
for (let i = 1; i < suffixes.length; i++) {
  const e = 4 * (i - 1)
  assert.equal(fmt(`9999.994e${e}`), '9999.99' + suffixes[i - 1])
  assert.equal(fmt(`9999.995e${e}`), '1' + suffixes[i])
  assert.equal(fmt(`-1e${e + 4}`), '-1' + suffixes[i])
}

// Exercise both string representations and the full 42-digit mantissa.
for (const e of [-1000000000, -12000, -7, -6, 0, 20, 21, 12000, 1000000000]) {
  for (const sign of ['', '-']) {
    const value = new BigNum(`${sign}1.${'1234567890'.repeat(4)}7e${e}`)
    const saved = JSON.parse(JSON.stringify(value))
    assert.equal(typeof saved, 'string')
    assert.equal(new BigNum(saved).cmp(value), 0)
    assert.equal(new BigNum(saved).toString(), saved)
  }
}
assert.equal(new BigNum('-0.000').toJSON(), '0')
console.log('BigNum OK · signed arithmetic, exponent limits, unit rounding, JSON')
