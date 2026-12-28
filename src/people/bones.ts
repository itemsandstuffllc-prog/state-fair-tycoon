// How a person's bones follow a clip. Everybody shares the clips, but each has bones of their own length, so the pose is put together for each. Plain numbers only.

/** The proportions of one person: where each bone rests, three numbers in metres, how it is turned there, four numbers, the bone each hangs from, and how long the leg is. */
export interface Frame { places: ArrayLike<number>; turns: ArrayLike<number>; from: readonly number[]; leg: number }
/** One moment of a clip: where the hips are, and how every bone is turned, four numbers for each. Leg is the leg of whoever the clip was made on. */
export interface Moment { hips: ArrayLike<number>; turns: ArrayLike<number>; leg: number }

/** Works out a pose: for each bone where it is, and how far it has turned from its rest. Out gets eight numbers for each bone: place, nothing, turn. The hips are as high and swing as wide as the leg is long. Lift is added to the height. */
export function pose({ places, turns, from, leg }: Frame, m: Moment, lift: number, out: { [i: number]: number }, at = 0): void {
  const k = leg / m.leg;
  for (let b = 0; b < from.length; b++) {
    const q = b * 4, o = at + b * 8, ax = m.turns[q]!, ay = m.turns[q + 1]!, az = m.turns[q + 2]!, aw = m.turns[q + 3]!, bx = -turns[q]!, by = -turns[q + 1]!, bz = -turns[q + 2]!, bw = turns[q + 3]!;
    // The clip's turn after undoing the turn at rest.
    let x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, w = aw * bw - ax * bx - ay * by - az * bz;
    const long = Math.hypot(x, y, z, w) || 1;
    x /= long; y /= long; z /= long; w /= long;
    out[o + 4] = x; out[o + 5] = y; out[o + 6] = z; out[o + 7] = w; out[o + 3] = 0;
    const up = from[b]!;
    if (up < 0) { out[o] = m.hips[0]! * k; out[o + 1] = m.hips[1]! * k + lift; out[o + 2] = m.hips[2]! * k; continue; }
    // Where it hangs from the bone above, which has turned.
    const p = at + up * 8, r = turned(out, p + 4, places[b * 3]! - places[up * 3]!, places[b * 3 + 1]! - places[up * 3 + 1]!, places[b * 3 + 2]! - places[up * 3 + 2]!);
    for (let i = 0; i < 3; i++) out[o + i] = out[p + i]! + r[i]!;
  }
}

/** A way turned by a turn: four numbers of a list, from a place in it. */
export function turned(q: { [i: number]: number }, i: number, x: number, y: number, z: number): [number, number, number] {
  const a = q[i]!, b = q[i + 1]!, c = q[i + 2]!, w = q[i + 3]!, p = b * z - c * y + w * x, r = c * x - a * z + w * y, s = a * y - b * x + w * z;
  return [x + 2 * (b * s - c * r), y + 2 * (c * p - a * s), z + 2 * (a * r - b * p)];
}

/** Where a corner is in a pose. It follows its two bones, the first by its weight. Point is where it rests. It is what the graphics card works out, done here for the bake and the tests. */
export function cornerAt(frame: Frame, now: { [i: number]: number }, at: number, point: readonly number[], bones: readonly [number, number], first: number): [number, number, number] {
  const one = (b: number): number[] => { const o = at + b * 8, r = turned(now, o + 4, point[0]! - frame.places[b * 3]!, point[1]! - frame.places[b * 3 + 1]!, point[2]! - frame.places[b * 3 + 2]!); return [0, 1, 2].map((i) => now[o + i]! + r[i]!); }, a = one(bones[0]), b = one(bones[1]);
  return a.map((v, i) => v * first + b[i]! * (1 - first)) as [number, number, number];
}
