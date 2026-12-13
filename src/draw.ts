// Indexed draws keep task outcomes independent of changes to the scoring policy.
export function draw(seed: number, round: number, stream: number) {
  let x = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(round, 0x7f4a7c15) ^ Math.imul(stream, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
