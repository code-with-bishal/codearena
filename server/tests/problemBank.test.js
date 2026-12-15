import { EXTRA_PROBLEMS_PART_1 } from '../dist/server/src/seeds/extraProblemsPart1.js';
import { EXTRA_PROBLEMS_PART_2 } from '../dist/server/src/seeds/extraProblemsPart2.js';
import { ORIGINAL_PROBLEMS } from '../dist/server/src/seeds/seed.js';

const tok = (input) => input.trim().split(/\s+/).filter(Boolean);

const SOLVERS = {
  'duplicate-presence-check': (input) => {
    const t = tok(input).map(Number);
    const nums = t.slice(1, 1 + t[0]);
    return new Set(nums).size < nums.length ? 'YES' : 'NO';
  },
  'character-frequency-anagram': (input) => {
    const [a, b] = input.trim().split(/\r?\n/).map((s) => s.trim());
    if (a.length !== b.length) return 'NO';
    return [...a].sort().join('') === [...b].sort().join('') ? 'YES' : 'NO';
  },
  'maximum-subarray-sum-kadane': (input) => {
    const t = tok(input).map(Number);
    const nums = t.slice(1, 1 + t[0]);
    let cur = nums[0], best = nums[0];
    for (let i = 1; i < nums.length; i++) {
      cur = Math.max(nums[i], cur + nums[i]);
      best = Math.max(best, cur);
    }
    return String(best);
  },
  'majority-consensus-element': (input) => {
    const t = tok(input).map(Number);
    let cand = 0, count = 0;
    for (const x of t.slice(1, 1 + t[0])) {
      if (count === 0) cand = x;
      count += x === cand ? 1 : -1;
    }
    return String(cand);
  },
  'product-except-self': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], nums = t.slice(1, 1 + n);
    const res = Array(n).fill(1);
    let p = 1;
    for (let i = 0; i < n; i++) { res[i] = p; p *= nums[i]; }
    p = 1;
    for (let i = n - 1; i >= 0; i--) { res[i] *= p; p *= nums[i]; }
    return res.map((v) => (Object.is(v, -0) ? 0 : v)).join(' ');
  },
  'subarray-sum-equals-target': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], k = t[1], nums = t.slice(2, 2 + n);
    const map = new Map([[0, 1]]);
    let sum = 0, ans = 0;
    for (const x of nums) {
      sum += x;
      ans += map.get(sum - k) || 0;
      map.set(sum, (map.get(sum) || 0) + 1);
    }
    return String(ans);
  },
  'longest-consecutive-run': (input) => {
    const t = tok(input).map(Number);
    const n = t[0];
    const set = new Set(t.slice(1, 1 + n));
    let best = 0;
    for (const x of set) {
      if (!set.has(x - 1)) {
        let len = 1;
        while (set.has(x + len)) len++;
        best = Math.max(best, len);
      }
    }
    return String(best);
  },
  'cyclic-array-shift': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], k = t[1] % n, nums = t.slice(2, 2 + n);
    if (k === 0) return nums.join(' ');
    return [...nums.slice(n - k), ...nums.slice(0, n - k)].join(' ');
  },
  'container-max-water': (input) => {
    const t = tok(input).map(Number);
    const h = t.slice(1, 1 + t[0]);
    let l = 0, r = h.length - 1, best = 0;
    while (l < r) {
      best = Math.max(best, (r - l) * Math.min(h[l], h[r]));
      if (h[l] < h[r]) l++;
      else r--;
    }
    return String(best);
  },
  'sorted-pair-target': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], target = t[1], nums = t.slice(2, 2 + n);
    let l = 0, r = n - 1;
    while (l < r) {
      const s = nums[l] + nums[r];
      if (s === target) return `${l + 1} ${r + 1}`;
      if (s < target) l++;
      else r--;
    }
    return '-1';
  },
  'zero-sum-triplets-count': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], a = t.slice(1, 1 + n).sort((x, y) => x - y);
    let count = 0;
    for (let i = 0; i < n - 2; i++) {
      if (i > 0 && a[i] === a[i - 1]) continue;
      let l = i + 1, r = n - 1;
      while (l < r) {
        const s = a[i] + a[l] + a[r];
        if (s === 0) {
          count++;
          while (l < r && a[l] === a[l + 1]) l++;
          while (l < r && a[r] === a[r - 1]) r--;
          l++; r--;
        } else if (s < 0) l++;
        else r--;
      }
    }
    return String(count);
  },
  'trap-rainwater-volume': (input) => {
    const t = tok(input).map(Number);
    const h = t.slice(1, 1 + t[0]);
    let l = 0, r = h.length - 1, lm = 0, rm = 0, ans = 0;
    while (l < r) {
      if (h[l] < h[r]) {
        lm = Math.max(lm, h[l]);
        ans += lm - h[l++];
      } else {
        rm = Math.max(rm, h[r]);
        ans += rm - h[r--];
      }
    }
    return String(ans);
  },
  'fixed-window-max-sum': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], k = t[1], nums = t.slice(2, 2 + n);
    let sum = 0;
    for (let i = 0; i < k; i++) sum += nums[i];
    let best = sum;
    for (let i = k; i < n; i++) {
      sum += nums[i] - nums[i - k];
      best = Math.max(best, sum);
    }
    return String(best);
  },
  'next-warmer-forecast': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], temps = t.slice(1, 1 + n);
    const ans = Array(n).fill(0), st = [];
    for (let i = 0; i < n; i++) {
      while (st.length && temps[i] > temps[st[st.length - 1]]) {
        const idx = st.pop();
        ans[idx] = i - idx;
      }
      st.push(i);
    }
    return ans.join(' ');
  },
  'postfix-expression-evaluator': (input) => {
    const t = tok(input);
    const n = Number(t[0]);
    const st = [];
    for (const c of t.slice(1, 1 + n)) {
      if ('+-*/'.includes(c) && c.length === 1) {
        const b = st.pop(), a = st.pop();
        if (c === '+') st.push(a + b);
        else if (c === '-') st.push(a - b);
        else if (c === '*') st.push(a * b);
        else st.push(Math.trunc(a / b) || 0);
      } else st.push(Number(c));
    }
    return String(st[0]);
  },
  'histogram-max-rectangle': (input) => {
    const t = tok(input).map(Number);
    const h = [...t.slice(1, 1 + t[0]), 0];
    const st = [];
    let best = 0;
    for (let i = 0; i < h.length; i++) {
      while (st.length && h[i] < h[st[st.length - 1]]) {
        const height = h[st.pop()];
        const width = st.length ? i - st[st.length - 1] - 1 : i;
        best = Math.max(best, height * width);
      }
      st.push(i);
    }
    return String(best);
  },
  'binary-search-locator': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], target = t[1], nums = t.slice(2, 2 + n);
    let l = 0, r = n - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (nums[m] === target) return String(m);
      if (nums[m] < target) l = m + 1;
      else r = m - 1;
    }
    return '-1';
  },
  'rotated-array-pivot-lookup': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], target = t[1], nums = t.slice(2, 2 + n);
    let l = 0, r = n - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (nums[m] === target) return String(m);
      if (nums[l] <= nums[m]) {
        if (nums[l] <= target && target < nums[m]) r = m - 1;
        else l = m + 1;
      } else {
        if (nums[m] < target && target <= nums[r]) l = m + 1;
        else r = m - 1;
      }
    }
    return '-1';
  },
  'rotated-minimum-finder': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], nums = t.slice(1, 1 + n);
    let l = 0, r = n - 1;
    while (l < r) {
      const m = (l + r) >> 1;
      if (nums[m] > nums[r]) l = m + 1;
      else r = m;
    }
    return String(nums[l]);
  },
  'jump-reachability-check': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], nums = t.slice(1, 1 + n);
    let reach = 0;
    for (let i = 0; i < n; i++) {
      if (i > reach) return 'NO';
      reach = Math.max(reach, i + nums[i]);
    }
    return 'YES';
  },
  'koko-banana-rate': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], h = t[1], piles = t.slice(2, 2 + n);
    let l = 1, r = Math.max(...piles);
    while (l < r) {
      const m = Math.floor((l + r) / 2);
      const hrs = piles.reduce((s, p) => s + Math.ceil(p / m), 0);
      if (hrs <= h) r = m;
      else l = m + 1;
    }
    return String(l);
  },
  'non-overlapping-interval-pruner': (input) => {
    const t = tok(input).map(Number);
    const n = t[0];
    const ivs = [];
    for (let i = 0; i < n; i++) ivs.push([t[1 + 2 * i], t[2 + 2 * i]]);
    ivs.sort((a, b) => a[1] - b[1]);
    let keep = 0, end = -Infinity;
    for (const [s, e] of ivs) {
      if (s >= end) { keep++; end = e; }
    }
    return String(n - keep);
  },
  'kth-largest-order-statistic': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], k = t[1], nums = t.slice(2, 2 + n).sort((a, b) => b - a);
    return String(nums[k - 1]);
  },
  'stone-collision-arena': (input) => {
    const t = tok(input).map(Number);
    const a = t.slice(1, 1 + t[0]);
    while (a.length > 1) {
      a.sort((x, y) => x - y);
      const y = a.pop(), x = a.pop();
      if (y !== x) a.push(y - x);
    }
    return String(a[0] || 0);
  },
  'binary-tree-max-depth': (input) => {
    const t = tok(input);
    const n = Number(t[0]);
    if (n === 0) return '0';
    const arr = t.slice(1, 1 + n).map((x) => (x === 'null' ? null : Number(x)));
    if (arr[0] === null) return '0';
    const root = { val: arr[0], l: null, r: null };
    const q = [root];
    let idx = 1;
    while (q.length && idx < n) {
      const node = q.shift();
      if (idx < n && arr[idx] !== null) { node.l = { val: arr[idx], l: null, r: null }; q.push(node.l); }
      idx++;
      if (idx < n && arr[idx] !== null) { node.r = { val: arr[idx], l: null, r: null }; q.push(node.r); }
      idx++;
    }
    const depth = (u) => (u ? 1 + Math.max(depth(u.l), depth(u.r)) : 0);
    return String(depth(root));
  },
  'bst-validity-inspector': (input) => {
    const t = tok(input);
    const n = Number(t[0]);
    const arr = t.slice(1, 1 + n).map((x) => (x === 'null' ? null : Number(x)));
    const root = { val: arr[0], l: null, r: null };
    const q = [root];
    let idx = 1;
    while (q.length && idx < n) {
      const node = q.shift();
      if (idx < n && arr[idx] !== null) { node.l = { val: arr[idx], l: null, r: null }; q.push(node.l); }
      idx++;
      if (idx < n && arr[idx] !== null) { node.r = { val: arr[idx], l: null, r: null }; q.push(node.r); }
      idx++;
    }
    const ok = (u, lo, hi) => (!u ? true : u.val > lo && u.val < hi && ok(u.l, lo, u.val) && ok(u.r, u.val, hi));
    return ok(root, -Infinity, Infinity) ? 'YES' : 'NO';
  },
  'bst-lowest-common-ancestor': (input) => {
    const t = tok(input);
    const n = Number(t[0]), p = Number(t[1]), qVal = Number(t[2]);
    const arr = t.slice(3, 3 + n).map((x) => (x === 'null' ? null : Number(x)));
    const root = { val: arr[0], l: null, r: null };
    const q = [root];
    let idx = 1;
    while (q.length && idx < n) {
      const node = q.shift();
      if (idx < n && arr[idx] !== null) { node.l = { val: arr[idx], l: null, r: null }; q.push(node.l); }
      idx++;
      if (idx < n && arr[idx] !== null) { node.r = { val: arr[idx], l: null, r: null }; q.push(node.r); }
      idx++;
    }
    let cur = root;
    while (cur) {
      if (p < cur.val && qVal < cur.val) cur = cur.l;
      else if (p > cur.val && qVal > cur.val) cur = cur.r;
      else return String(cur.val);
    }
    return '0';
  },
  'diameter-of-binary-tree': (input) => {
    const t = tok(input);
    const n = Number(t[0]);
    const arr = t.slice(1, 1 + n).map((x) => (x === 'null' ? null : Number(x)));
    const root = { val: arr[0], l: null, r: null };
    const q = [root];
    let idx = 1;
    while (q.length && idx < n) {
      const node = q.shift();
      if (idx < n && arr[idx] !== null) { node.l = { val: arr[idx], l: null, r: null }; q.push(node.l); }
      idx++;
      if (idx < n && arr[idx] !== null) { node.r = { val: arr[idx], l: null, r: null }; q.push(node.r); }
      idx++;
    }
    let best = 0;
    const h = (u) => {
      if (!u) return 0;
      const lh = h(u.l), rh = h(u.r);
      best = Math.max(best, lh + rh);
      return 1 + Math.max(lh, rh);
    };
    h(root);
    return String(best);
  },
  'prerequisite-cycle-check': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], m = t[1];
    const adj = Array.from({ length: n }, () => []);
    const indeg = Array(n).fill(0);
    for (let i = 0; i < m; i++) {
      const a = t[2 + 2 * i], b = t[3 + 2 * i];
      adj[b].push(a);
      indeg[a]++;
    }
    const q = [];
    for (let i = 0; i < n; i++) if (indeg[i] === 0) q.push(i);
    let seen = 0;
    for (let head = 0; head < q.length; head++) {
      const u = q[head];
      seen++;
      for (const v of adj[u]) if (--indeg[v] === 0) q.push(v);
    }
    return seen === n ? 'YES' : 'NO';
  },
  'connected-graph-components': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], m = t[1];
    const p = Array.from({ length: n + 1 }, (_, i) => i);
    const find = (x) => (p[x] === x ? x : (p[x] = find(p[x])));
    let comps = n;
    for (let i = 0; i < m; i++) {
      const ru = find(t[2 + 2 * i]), rv = find(t[3 + 2 * i]);
      if (ru !== rv) { p[ru] = rv; comps--; }
    }
    return String(comps);
  },
  'rotting-grid-spread': (input) => {
    const t = tok(input).map(Number);
    const r = t[0], c = t[1];
    const g = Array.from({ length: r }, (_, i) => t.slice(2 + i * c, 2 + (i + 1) * c));
    const q = [];
    let fresh = 0;
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) {
        if (g[i][j] === 2) q.push([i, j, 0]);
        else if (g[i][j] === 1) fresh++;
      }
    }
    if (fresh === 0) return '0';
    let maxD = 0;
    for (let head = 0; head < q.length; head++) {
      const [x, y, d] = q[head];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < r && ny >= 0 && ny < c && g[nx][ny] === 1) {
          g[nx][ny] = 2;
          fresh--;
          maxD = Math.max(maxD, d + 1);
          q.push([nx, ny, d + 1]);
        }
      }
    }
    return fresh === 0 ? String(maxD) : '-1';
  },
  'unweighted-shortest-path': (input) => {
    const t = tok(input).map(Number);
    const [n, m, s, target] = t;
    if (s === target) return '0';
    const adj = Array.from({ length: n + 1 }, () => []);
    for (let i = 0; i < m; i++) {
      const u = t[4 + 2 * i], v = t[5 + 2 * i];
      adj[u].push(v); adj[v].push(u);
    }
    const dist = Array(n + 1).fill(-1);
    dist[s] = 0;
    const q = [s];
    for (let head = 0; head < q.length; head++) {
      const u = q[head];
      for (const v of adj[u]) {
        if (dist[v] === -1) {
          dist[v] = dist[u] + 1;
          if (v === target) return String(dist[v]);
          q.push(v);
        }
      }
    }
    return '-1';
  },
  'staircase-climb-ways': (input) => {
    const n = Number(tok(input)[0]), MOD = 1000000007;
    let a = 1, b = 1;
    for (let i = 2; i <= n; i++) [a, b] = [b, (a + b) % MOD];
    return String(b);
  },
  'street-house-robber': (input) => {
    const t = tok(input).map(Number);
    let p2 = 0, p1 = 0;
    for (const x of t.slice(1, 1 + t[0])) [p2, p1] = [p1, Math.max(p1, p2 + x)];
    return String(p1);
  },
  'grid-unique-paths': (input) => {
    const [m, n] = tok(input).map(Number), MOD = 1000000007;
    const dp = Array(n).fill(1);
    for (let i = 1; i < m; i++) {
      for (let j = 1; j < n; j++) dp[j] = (dp[j] + dp[j - 1]) % MOD;
    }
    return String(dp[n - 1]);
  },
  'longest-common-subsequence': (input) => {
    const [a, b] = input.trim().split(/\r?\n/).map((s) => s.trim());
    const m = a.length, n = b.length;
    let prev = Array(n + 1).fill(0);
    for (let i = 1; i <= m; i++) {
      const cur = Array(n + 1).fill(0);
      for (let j = 1; j <= n; j++) {
        cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
      }
      prev = cur;
    }
    return String(prev[n]);
  },
  'string-edit-distance': (input) => {
    const [a, b] = input.trim().split(/\r?\n/).map((s) => s.trim());
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return String(dp[m][n]);
  },
  'zero-one-knapsack-max-value': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], W = t[1];
    const dp = Array(W + 1).fill(0);
    for (let i = 0; i < n; i++) {
      const w = t[2 + 2 * i], v = t[3 + 2 * i];
      for (let cap = W; cap >= w; cap--) dp[cap] = Math.max(dp[cap], dp[cap - w] + v);
    }
    return String(dp[W]);
  },
  'single-unpaired-number': (input) => {
    const t = tok(input).map(Number);
    let x = 0;
    for (const v of t.slice(1, 1 + t[0])) x ^= v;
    return String(x);
  },
  'bitwise-population-count': (input) => {
    const n = Number(tok(input)[0]);
    const ans = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) ans[i] = ans[i >> 1] + (i & 1);
    return ans.join(' ');
  },
  'modular-fast-exponentiation': (input) => {
    const [aStr, bStr, mStr] = tok(input);
    let a = BigInt(aStr), b = BigInt(bStr), m = BigInt(mStr);
    let res = 1n % m;
    a %= m;
    while (b > 0n) {
      if (b & 1n) res = (res * a) % m;
      a = (a * a) % m;
      b >>= 1n;
    }
    return res.toString();
  },
  'prime-counter-sieve': (input) => {
    const n = Number(tok(input)[0]);
    if (n <= 2) return '0';
    const isPrime = new Uint8Array(n).fill(1);
    isPrime[0] = isPrime[1] = 0;
    for (let i = 2; i * i < n; i++) {
      if (isPrime[i]) for (let j = i * i; j < n; j += i) isPrime[j] = 0;
    }
    let count = 0;
    for (let i = 2; i < n; i++) count += isPrime[i];
    return String(count);
  },
  'equal-subset-partition': (input) => {
    const t = tok(input).map(Number);
    const nums = t.slice(1, 1 + t[0]);
    const total = nums.reduce((a, b) => a + b, 0);
    if (total % 2 !== 0) return 'NO';
    const target = total / 2;
    const dp = new Uint8Array(target + 1);
    dp[0] = 1;
    for (const x of nums) {
      for (let s = target; s >= x; s--) if (dp[s - x]) dp[s] = 1;
    }
    return dp[target] ? 'YES' : 'NO';
  },
  'gas-station-tour': (input) => {
    const t = tok(input).map(Number);
    const n = t[0], gas = t.slice(1, 1 + n), cost = t.slice(1 + n, 1 + 2 * n);
    let total = 0, tank = 0, start = 0;
    for (let i = 0; i < n; i++) {
      const diff = gas[i] - cost[i];
      total += diff;
      tank += diff;
      if (tank < 0) { start = i + 1; tank = 0; }
    }
    return total >= 0 ? String(start) : '-1';
  },
  'word-break-dictionary': (input) => {
    const t = tok(input);
    const s = t[0], k = Number(t[1]);
    const dict = new Set(t.slice(2, 2 + k));
    const dp = Array(s.length + 1).fill(false);
    dp[0] = true;
    for (let i = 1; i <= s.length; i++) {
      for (let j = 0; j < i; j++) {
        if (dp[j] && dict.has(s.slice(j, i))) { dp[i] = true; break; }
      }
    }
    return dp[s.length] ? 'YES' : 'NO';
  },
};

describe('Problem Bank Verification', () => {
  it('contains 55 unique runnable problems with unique slugs and titles', () => {
    expect(ORIGINAL_PROBLEMS).toHaveLength(55);
    const slugs = new Set(ORIGINAL_PROBLEMS.map((p) => p.slug));
    const titles = new Set(ORIGINAL_PROBLEMS.map((p) => p.title));
    expect(slugs.size).toBe(55);
    expect(titles.size).toBe(55);
  });

  it('passes all sampleTests and hiddenTests for every new problem against reference solvers', () => {
    const allExtra = [...EXTRA_PROBLEMS_PART_1, ...EXTRA_PROBLEMS_PART_2];
    const mismatches = [];
    for (const prob of allExtra) {
      const solver = SOLVERS[prob.slug];
      expect(solver).toBeDefined();
      for (const tc of [...prob.sampleTests, ...prob.hiddenTests]) {
        const actual = solver(tc.input);
        if (actual !== tc.expectedOutput) {
          mismatches.push({ slug: prob.slug, input: tc.input, expected: tc.expectedOutput, actual });
        }
      }
    }
    expect(mismatches).toEqual([]);
  });
});
