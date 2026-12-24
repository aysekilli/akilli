// Pure rules behind the demos, mirrored from the project repos. Checked by logic.test.mjs.

/** Cows on the wrong side of a temperature threshold. */
export const misses = (cows, cut) => cows.filter(([t, , sick]) => (t >= cut) !== (sick === 1));

/** config.py: 5 failures inside a 60 s window block the IP for an hour. */
export const WINDOW = 60_000, BAN = 3_600_000;
export function attempt(times, now) {
  const recent = [...times, now].filter((t) => t >= now - WINDOW);
  return { times: recent, blocked: recent.length >= 5 };
}

const quantile = (xs, q) => {
  const s = xs.filter((x) => x != null).sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
};

/** operations.py: same steps, same generated pandas code. Rows are [id, temperature, yield]. */
export const STEPS = {
  dup: {
    run: (rows) => rows.filter((r, i) => rows.findIndex((o) => o.join() === r.join()) === i),
    code: `df = df.drop_duplicates(keep='first').reset_index(drop=True)`,
  },
  fill: {
    run: (rows) => { const m = quantile(rows.map((r) => r[2]), 0.5); return rows.map((r) => [r[0], r[1], r[2] ?? m]); },
    code: `df['sut'] = df['sut'].fillna(df['sut'].median())`,
  },
  clip: {
    run: (rows) => {
      const xs = rows.map((r) => r[2]), q1 = quantile(xs, 0.25), q3 = quantile(xs, 0.75), k = 1.5 * (q3 - q1);
      return rows.map((r) => [r[0], r[1], r[2] == null ? null : Math.min(q3 + k, Math.max(q1 - k, r[2]))]);
    },
    code: `_q1 = df['sut'].quantile(0.25)
_q3 = df['sut'].quantile(0.75)
_iqr = _q3 - _q1
_lower, _upper = _q1 - 1.5 * _iqr, _q3 + 1.5 * _iqr
df['sut'] = df['sut'].clip(lower=_lower, upper=_upper)`,
  },
};

/** gameEngine.ts: passes only if yes > no. The US counts double, Switzerland scores by abstaining, Russia by a rejection. */
export function council(votes, me) {
  const sum = (c) => votes.filter((v) => v.vote === c).reduce((n, v) => n + (v.id === me && me === 'us' ? 2 : 1), 0);
  const yes = sum('yes'), no = sum('no'), passed = yes > no;
  const mine = votes.find((v) => v.id === me).vote;
  const points = (me === 'ch' && mine === 'abstain') || (me === 'ru' && !passed) ? 15 : 0;
  return { yes, no, passed, points };
}

/** linxiconGraph.js: direct undirected neighbors and shortest BFS bridge between two concepts. */
export function neighbors(edges, id) {
  const out = [];
  for (const [a, b] of edges) {
    if (a === id) out.push(b);
    else if (b === id) out.push(a);
  }
  return out;
}

export function bridge(edges, start, target) {
  if (start === target) return [start];
  const queue = [start];
  const parent = new Map([[start, null]]);
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const next of neighbors(edges, cur)) {
      if (parent.has(next)) continue;
      parent.set(next, cur);
      if (next === target) {
        const path = [];
        for (let p = target; p !== null; p = parent.get(p)) path.push(p);
        return path.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}
