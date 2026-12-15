import bcrypt from 'bcryptjs';
import { inArray } from 'drizzle-orm';
import { pathToFileURL } from 'url';
import { connectDB, disconnectDB, getDb, schema } from '../db/index.js';
import { EXTRA_PROBLEMS_PART_1 } from './extraProblemsPart1.js';
import { EXTRA_PROBLEMS_PART_2 } from './extraProblemsPart2.js';
import type { Difficulty, HiddenTest, SampleTest, StarterCodeMap } from '../../../shared/types.js';

interface ProblemSeedItem {
  title: string;
  slug: string;
  difficulty: Difficulty;
  tags: string[];
  timeLimitSec: number;
  memoryLimitKb: number;
  statement: string;
  constraints?: string;
  starterCode: StarterCodeMap;
  sampleTests: SampleTest[];
  hiddenTests: HiddenTest[];
  sourceTrack?: string;
  acceptanceRate?: number;
}
const CORE_PROBLEMS = [
  {
    title: 'Target Pair Indices',
    slug: 'target-pair-indices',
    difficulty: 'Easy',
    tags: ['Arrays', 'Hash Maps'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `Given an integer array \`nums\` of length \`n\` and an integer \`target\`, find two distinct indices \`i\` and \`j\` (\`0 <= i < j < n\`) such that \`nums[i] + nums[j] == target\`.

Print the two indices separated by a single space. It is guaranteed that exactly one valid pair exists.

### Input Format
- First line: two space-separated integers \`n\` and \`target\`
- Second line: \`n\` space-separated integers representing \`nums\`

### Output Format
- Two space-separated integers \`i j\` (\`i < j\`)`,
    constraints: '- `2 <= n <= 10^5`\n- `-10^9 <= nums[i], target <= 10^9`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long target;
    if (!(cin >> n >> target)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Write your solution here
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken());
        long target = Long.parseLong(st.nextToken());
        long[] nums = new long[n];
        st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) nums[i] = Long.parseLong(st.nextToken());
        // Write your solution here
    }
}`,
      python: `import sys

def solve():
    data = sys.stdin.read().strip().split()
    if not data:
        return
    n = int(data[0])
    target = int(data[1])
    nums = list(map(int, data[2:2 + n]))
    # Write your solution here

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const target = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);
  // Write your solution here
}

solve();
`,
    },
    sampleTests: [
      {
        input: '4 9\n2 7 11 15',
        expectedOutput: '0 1',
        explanation: 'nums[0] + nums[1] = 2 + 7 = 9.',
      },
      {
        input: '3 6\n3 2 4',
        expectedOutput: '1 2',
        explanation: 'nums[1] + nums[2] = 2 + 4 = 6.',
      },
    ],
    hiddenTests: [
      { input: '2 6\n3 3', expectedOutput: '0 1' },
      { input: '5 -3\n-5 2 8 -1 4', expectedOutput: '0 1' },
      { input: '6 100\n10 20 30 40 50 60', expectedOutput: '3 5' },
      { input: '4 0\n-4 1 4 9', expectedOutput: '0 2' },
      { input: '5 15\n1 9 6 12 3', expectedOutput: '1 2' },
    ],
  },
  {
    title: 'Bracket Balance Inspector',
    slug: 'bracket-balance-inspector',
    difficulty: 'Easy',
    tags: ['Stacks', 'Strings'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `Given a string \`s\` consisting only of the characters \`(\`, \`)\`, \`{\`, \`}\`, \`[\`, and \`]\`, determine whether the bracket sequence is properly balanced.

A sequence is balanced if every opening bracket has a corresponding closing bracket of the same type closed in the correct nested order.

### Input Format
- A single line containing the string \`s\`

### Output Format
- Print \`YES\` if balanced, otherwise \`NO\``,
    constraints: '- `1 <= s.length <= 10^5`',
    starterCode: {
      cpp: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    string s;
    if (!(cin >> s)) return 0;
    // Print YES or NO
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine().trim();
        // Print YES or NO
    }
}`,
      python: `import sys

def solve():
    s = sys.stdin.read().strip()
    # Print YES or NO

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').trim();
  // Print YES or NO
}

solve();
`,
    },
    sampleTests: [
      {
        input: '({[]})',
        expectedOutput: 'YES',
        explanation: 'All brackets close in valid nested order.',
      },
      {
        input: '([)]',
        expectedOutput: 'NO',
        explanation: 'The parentheses and square brackets interleave improperly.',
      },
    ],
    hiddenTests: [
      { input: '()', expectedOutput: 'YES' },
      { input: '((()))[]{}', expectedOutput: 'YES' },
      { input: '(((', expectedOutput: 'NO' },
      { input: ']', expectedOutput: 'NO' },
      { input: '{[()()]}[]', expectedOutput: 'YES' },
    ],
  },
  {
    title: 'Peak Profit Window',
    slug: 'peak-profit-window',
    difficulty: 'Easy',
    tags: ['Arrays', 'Two Pointers'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `You are given a daily asset price log \`prices\` of length \`n\`. You may choose at most one day to buy a single unit and a strictly later day to sell it.

Compute the maximum profit achievable. If prices only decrease so no positive profit is possible, print \`0\`.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers representing \`prices\`

### Output Format
- A single integer: the maximum profit`,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= prices[i] <= 10^9`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> prices(n);
    for (int i = 0; i < n; i++) cin >> prices[i];
    // Print max profit
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        long[] prices = new long[n];
        StringTokenizer st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) prices[i] = Long.parseLong(st.nextToken());
        // Print max profit
    }
}`,
      python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    prices = list(map(int, tokens[1:1 + n]))
    # Print max profit

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const prices = tokens.slice(1, 1 + n).map(Number);
  // Print max profit
}

solve();
`,
    },
    sampleTests: [
      {
        input: '6\n7 1 5 3 6 4',
        expectedOutput: '5',
        explanation: 'Buy at price 1 and sell later at price 6 for profit 5.',
      },
      {
        input: '5\n9 7 4 3 1',
        expectedOutput: '0',
        explanation: 'Prices never increase, so best profit is 0.',
      },
    ],
    hiddenTests: [
      { input: '1\n42', expectedOutput: '0' },
      { input: '2\n1 10', expectedOutput: '9' },
      { input: '5\n2 4 1 7 3', expectedOutput: '6' },
      { input: '6\n5 5 5 5 5 5', expectedOutput: '0' },
      { input: '4\n10 2 9 1', expectedOutput: '7' },
    ],
  },
  {
    title: 'Distinct Window Length',
    slug: 'distinct-window-length',
    difficulty: 'Medium',
    tags: ['Strings', 'Two Pointers', 'Hash Maps'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `Given a string \`s\` of printable ASCII characters without spaces, find the length of the longest contiguous substring that contains no repeated characters.

### Input Format
- A single line containing string \`s\` (or empty line if length is 0)

### Output Format
- A single integer: the maximum length of a substring with all distinct characters`,
    constraints: '- `0 <= s.length <= 10^5`',
    starterCode: {
      cpp: `#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    // Print longest distinct substring length
    return 0;
}`,
      java: `import java.io.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine();
        if (s == null) s = "";
        // Print longest distinct substring length
    }
}`,
      python: `import sys

def solve():
    s = sys.stdin.readline().rstrip('\\r\\n')
    # Print longest distinct substring length

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
  // Print longest distinct substring length
}

solve();
`,
    },
    sampleTests: [
      {
        input: 'abcabcbb',
        expectedOutput: '3',
        explanation: 'The substring "abc" has length 3 with unique characters.',
      },
      {
        input: 'pwwkew',
        expectedOutput: '3',
        explanation: 'The substring "wke" has length 3.',
      },
    ],
    hiddenTests: [
      { input: 'bbbbb', expectedOutput: '1' },
      { input: 'abcdefg', expectedOutput: '7' },
      { input: 'dvdf', expectedOutput: '3' },
      { input: 'abba', expectedOutput: '2' },
      { input: 'tmmzuxt', expectedOutput: '5' },
    ],
  },
  {
    title: 'Interval Merge Ledger',
    slug: 'interval-merge-ledger',
    difficulty: 'Medium',
    tags: ['Arrays', 'Two Pointers'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `You are given \`n\` closed time intervals \`[start_i, end_i]\`. Merge all overlapping intervals (including intervals that touch at endpoints, such as \`[1, 4]\` and \`[4, 5]\`) and print the resulting disjoint intervals sorted in ascending order of start time.

### Input Format
- First line: integer \`n\`
- Next \`n\` lines: two space-separated integers \`start_i\` and \`end_i\`

### Output Format
- Each merged interval on its own line as \`start end\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= start_i <= end_i <= 10^9`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<pair<long long, long long>> iv(n);
    for (int i = 0; i < n; i++) cin >> iv[i].first >> iv[i].second;
    // Merge and print intervals
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        long[][] iv = new long[n][2];
        for (int i = 0; i < n; i++) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            iv[i][0] = Long.parseLong(st.nextToken());
            iv[i][1] = Long.parseLong(st.nextToken());
        }
        // Merge and print intervals
    }
}`,
      python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    intervals = [(int(tokens[1 + 2*i]), int(tokens[2 + 2*i])) for i in range(n)]
    # Merge and print intervals

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const intervals = [];
  for (let i = 0; i < n; i++) {
    intervals.push([Number(tokens[1 + 2 * i]), Number(tokens[2 + 2 * i])]);
  }
  // Merge and print intervals
}

solve();
`,
    },
    sampleTests: [
      {
        input: '4\n1 3\n2 6\n8 10\n15 18',
        expectedOutput: '1 6\n8 10\n15 18',
        explanation: '[1, 3] and [2, 6] merge into [1, 6].',
      },
      {
        input: '2\n1 4\n4 5',
        expectedOutput: '1 5',
        explanation: 'Intervals touching at 4 merge into [1, 5].',
      },
    ],
    hiddenTests: [
      { input: '1\n5 10', expectedOutput: '5 10' },
      { input: '3\n6 8\n1 9\n2 4', expectedOutput: '1 9' },
      { input: '3\n1 2\n4 5\n7 8', expectedOutput: '1 2\n4 5\n7 8' },
      { input: '4\n10 12\n1 3\n2 6\n5 10', expectedOutput: '1 12' },
      { input: '3\n0 0\n0 0\n1 1', expectedOutput: '0 0\n1 1' },
    ],
  },
  {
    title: 'Grid Island Counter',
    slug: 'grid-island-counter',
    difficulty: 'Medium',
    tags: ['Trees/Graphs'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `Given an \`R x C\` binary grid where \`1\` denotes land and \`0\` denotes water, count the number of distinct islands. Two land cells belong to the same island if they are connected horizontally or vertically (4-directional adjacency).

### Input Format
- First line: two space-separated integers \`R\` and \`C\`
- Next \`R\` lines: strings of length \`C\` consisting of \`0\` and \`1\`

### Output Format
- A single integer: the total number of islands`,
    constraints: '- `1 <= R, C <= 500`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    int r, c;
    if (!(cin >> r >> c)) return 0;
    vector<string> grid(r);
    for (int i = 0; i < r; i++) cin >> grid[i];
    // Count 4-directional islands
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int r = Integer.parseInt(st.nextToken());
        int c = Integer.parseInt(st.nextToken());
        char[][] grid = new char[r][];
        for (int i = 0; i < r; i++) grid[i] = br.readLine().trim().toCharArray();
        // Count 4-directional islands
    }
}`,
      python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    r, c = int(tokens[0]), int(tokens[1])
    grid = tokens[2:2 + r]
    # Count 4-directional islands

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const r = Number(tokens[0]);
  const c = Number(tokens[1]);
  const grid = tokens.slice(2, 2 + r);
  // Count 4-directional islands
}

solve();
`,
    },
    sampleTests: [
      {
        input: '4 5\n11110\n11010\n11000\n00000',
        expectedOutput: '1',
        explanation: 'All land cells form a single connected component.',
      },
      {
        input: '4 5\n11000\n11000\n00100\n00011',
        expectedOutput: '3',
        explanation: 'Three disconnected land clusters exist.',
      },
    ],
    hiddenTests: [
      { input: '1 1\n0', expectedOutput: '0' },
      { input: '1 1\n1', expectedOutput: '1' },
      { input: '3 3\n101\n010\n101', expectedOutput: '5' },
      { input: '2 4\n1111\n1111', expectedOutput: '1' },
      { input: '3 4\n0000\n0110\n0000', expectedOutput: '1' },
    ],
  },
  {
    title: 'Coin Minimum Builder',
    slug: 'coin-minimum-builder',
    difficulty: 'Medium',
    tags: ['DP'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `You are given \`n\` distinct coin denominations and a target sum \`amount\`. Assuming an unlimited supply of each coin denomination, compute the minimum number of coins required to form \`amount\`. If it is impossible to form \`amount\`, print \`-1\`.

### Input Format
- First line: two space-separated integers \`n\` and \`amount\`
- Second line: \`n\` space-separated positive integers representing the coin values

### Output Format
- A single integer: the minimum coin count or \`-1\``,
    constraints: '- `1 <= n <= 20`\n- `0 <= amount <= 10^4`\n- `1 <= coin <= 10^4`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, amount;
    if (!(cin >> n >> amount)) return 0;
    vector<int> coins(n);
    for (int i = 0; i < n; i++) cin >> coins[i];
    // Print minimum coins or -1
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken());
        int amount = Integer.parseInt(st.nextToken());
        int[] coins = new int[n];
        st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) coins[i] = Integer.parseInt(st.nextToken());
        // Print minimum coins or -1
    }
}`,
      python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n, amount = int(tokens[0]), int(tokens[1])
    coins = list(map(int, tokens[2:2 + n]))
    # Print minimum coins or -1

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const amount = Number(tokens[1]);
  const coins = tokens.slice(2, 2 + n).map(Number);
  // Print minimum coins or -1
}

solve();
`,
    },
    sampleTests: [
      {
        input: '3 11\n1 2 5',
        expectedOutput: '3',
        explanation: '11 = 5 + 5 + 1 uses 3 coins.',
      },
      {
        input: '1 3\n2',
        expectedOutput: '-1',
        explanation: 'Cannot sum to 3 using only coins of value 2.',
      },
    ],
    hiddenTests: [
      { input: '1 0\n5', expectedOutput: '0' },
      { input: '3 6\n1 3 4', expectedOutput: '2' },
      { input: '4 27\n2 5 10 1', expectedOutput: '4' },
      { input: '2 7\n4 6', expectedOutput: '-1' },
      { input: '3 100\n1 5 25', expectedOutput: '4' },
    ],
  },
  {
    title: 'Level Order Signal',
    slug: 'level-order-signal',
    difficulty: 'Medium',
    tags: ['Trees/Graphs'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `A binary tree has \`n\` nodes indexed \`1..n\` with node \`1\` as the root. For each node \`i\`, you are given its left child \`L_i\` and right child \`R_i\` (\`0\` means no child) along with its integer value \`V_i\`.

Perform a breadth-first level-order traversal from the root and compute the **sum of node values at each depth level**.

### Input Format
- First line: integer \`n\`
- Next \`n\` lines: three space-separated integers \`V_i L_i R_i\` for node \`i = 1..n\`

### Output Format
- Space-separated level sums from depth 0 downward`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^6 <= V_i <= 10^6`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> val(n + 1);
    vector<int> leftC(n + 1), rightC(n + 1);
    for (int i = 1; i <= n; i++) cin >> val[i] >> leftC[i] >> rightC[i];
    // Print level sums separated by space
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        long[] val = new long[n + 1];
        int[] left = new int[n + 1];
        int[] right = new int[n + 1];
        for (int i = 1; i <= n; i++) {
            StringTokenizer st = new StringTokenizer(br.readLine());
            val[i] = Long.parseLong(st.nextToken());
            left[i] = Integer.parseInt(st.nextToken());
            right[i] = Integer.parseInt(st.nextToken());
        }
        // Print level sums separated by space
    }
}`,
      python: `import sys
from collections import deque

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    val = [0] * (n + 1)
    left = [0] * (n + 1)
    right = [0] * (n + 1)
    idx = 1
    for i in range(1, n + 1):
        val[i] = int(tokens[idx]); left[i] = int(tokens[idx + 1]); right[i] = int(tokens[idx + 2])
        idx += 3
    # Print level sums separated by space

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const val = new Array(n + 1).fill(0);
  const left = new Array(n + 1).fill(0);
  const right = new Array(n + 1).fill(0);
  let idx = 1;
  for (let i = 1; i <= n; i++) {
    val[i] = Number(tokens[idx++]);
    left[i] = Number(tokens[idx++]);
    right[i] = Number(tokens[idx++]);
  }
  // Print level sums separated by space
}

solve();
`,
    },
    sampleTests: [
      {
        input: '5\n3 2 3\n9 0 0\n20 4 5\n15 0 0\n7 0 0',
        expectedOutput: '3 29 22',
        explanation: 'Level 0: 3; Level 1: 9 + 20 = 29; Level 2: 15 + 7 = 22.',
      },
      {
        input: '1\n42 0 0',
        expectedOutput: '42',
        explanation: 'Single root node.',
      },
    ],
    hiddenTests: [
      { input: '3\n1 2 0\n2 3 0\n3 0 0', expectedOutput: '1 2 3' },
      { input: '3\n10 2 3\n-5 0 0\n5 0 0', expectedOutput: '10 0' },
      { input: '4\n5 2 3\n4 4 0\n6 0 0\n-2 0 0', expectedOutput: '5 10 -2' },
      { input: '3\n0 2 3\n0 0 0\n0 0 0', expectedOutput: '0 0' },
      { input: '4\n100 0 2\n50 3 4\n25 0 0\n25 0 0', expectedOutput: '100 50 50' },
    ],
  },
  {
    title: 'Longest Ascending Subsequence',
    slug: 'longest-ascending-subsequence',
    difficulty: 'Medium',
    tags: ['DP', 'Arrays'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `Given an integer array \`nums\` of length \`n\`, find the length of the longest strictly increasing subsequence. Elements in a subsequence do not need to be contiguous, but must preserve their relative order.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- A single integer: length of the longest strictly increasing subsequence`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // Print LIS length
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        int n = Integer.parseInt(br.readLine().trim());
        long[] nums = new long[n];
        StringTokenizer st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) nums[i] = Long.parseLong(st.nextToken());
        // Print LIS length
    }
}`,
      python: `import sys
import bisect

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    nums = list(map(int, tokens[1:1 + n]))
    # Print LIS length

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const nums = tokens.slice(1, 1 + n).map(Number);
  // Print LIS length
}

solve();
`,
    },
    sampleTests: [
      {
        input: '8\n10 9 2 5 3 7 101 18',
        expectedOutput: '4',
        explanation: 'One longest strictly increasing subsequence is [2, 3, 7, 101].',
      },
      {
        input: '5\n7 7 7 7 7',
        expectedOutput: '1',
        explanation: 'Strict increase allows at most 1 element.',
      },
    ],
    hiddenTests: [
      { input: '1\n99', expectedOutput: '1' },
      { input: '6\n0 1 0 3 2 3', expectedOutput: '4' },
      { input: '5\n5 4 3 2 1', expectedOutput: '1' },
      { input: '6\n1 2 3 4 5 6', expectedOutput: '6' },
      { input: '7\n-10 -5 -8 -3 0 -1 4', expectedOutput: '5' },
    ],
  },
  {
    title: 'Shortest Weighted Hop',
    slug: 'shortest-weighted-hop',
    difficulty: 'Hard',
    tags: ['Trees/Graphs'],
    timeLimitSec: 2,
    memoryLimitKb: 256000,
    statement: `You are given a directed weighted graph with \`n\` vertices numbered \`1..n\` and \`m\` directed edges \`(u, v, w)\` with non-negative weights \`w\`.

Compute the minimum total distance from vertex \`1\` to vertex \`n\`. If vertex \`n\` is unreachable from vertex \`1\`, print \`-1\`.

### Input Format
- First line: two space-separated integers \`n\` and \`m\`
- Next \`m\` lines: three space-separated integers \`u v w\`

### Output Format
- A single integer: minimum path cost from \`1\` to \`n\`, or \`-1\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= m <= 2 * 10^5`\n- `0 <= w <= 10^9`',
    starterCode: {
      cpp: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    // Run Dijkstra from 1 to n
    return 0;
}`,
      java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken());
        int m = Integer.parseInt(st.nextToken());
        // Run Dijkstra from 1 to n
    }
}`,
      python: `import sys
import heapq

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n, m = int(tokens[0]), int(tokens[1])
    # Run Dijkstra from 1 to n

if __name__ == "__main__":
    solve()
`,
      javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const m = Number(tokens[1]);
  // Run Dijkstra from 1 to n
}

solve();
`,
    },
    sampleTests: [
      {
        input: '4 5\n1 2 4\n1 3 1\n3 2 2\n2 4 1\n3 4 5',
        expectedOutput: '4',
        explanation: '1 -> 3 -> 2 -> 4 costs 1 + 2 + 1 = 4.',
      },
      {
        input: '3 1\n1 2 7',
        expectedOutput: '-1',
        explanation: 'Node 3 is unreachable from node 1.',
      },
    ],
    hiddenTests: [
      { input: '1 0', expectedOutput: '0' },
      { input: '2 1\n1 2 10', expectedOutput: '10' },
      { input: '4 4\n1 2 1\n2 3 2\n3 4 3\n1 4 10', expectedOutput: '6' },
      { input: '4 3\n2 3 1\n3 4 1\n4 2 1', expectedOutput: '-1' },
      { input: '5 6\n1 2 2\n1 3 5\n2 3 1\n2 4 7\n3 5 3\n4 5 1', expectedOutput: '6' },
    ],
  },
];

export const ORIGINAL_PROBLEMS = [
  ...CORE_PROBLEMS,
  ...EXTRA_PROBLEMS_PART_1,
  ...EXTRA_PROBLEMS_PART_2,
];

export async function seedProblemsOnly({
  createdBy = null,
  onlyMissing = false,
  silent = false,
}: { createdBy?: string | null; onlyMissing?: boolean; silent?: boolean } = {}): Promise<number> {
  const db = getDb();
  const allProblems = ORIGINAL_PROBLEMS as ProblemSeedItem[];
  let targetProblems = allProblems;

  if (onlyMissing) {
    const existing = await db
      .select({ slug: schema.problems.slug })
      .from(schema.problems)
      .where(inArray(schema.problems.slug, allProblems.map((p) => p.slug)));
    const existingSlugs = new Set(existing.map((p) => p.slug));
    targetProblems = allProblems.filter((p) => !existingSlugs.has(p.slug));
  }

  for (const p of targetProblems) {
    await db
      .insert(schema.problems)
      .values({
        title: p.title,
        slug: p.slug,
        statement: p.statement,
        constraints: p.constraints || '',
        difficulty: p.difficulty,
        tags: p.tags,
        timeLimitSec: p.timeLimitSec,
        memoryLimitKb: p.memoryLimitKb,
        starterCode: p.starterCode,
        sampleTests: p.sampleTests,
        hiddenTests: p.hiddenTests,
        isActive: true,
        sourceTrack: p.sourceTrack || 'CodeArena Track',
        acceptanceRate: p.acceptanceRate ?? 52.0,
        createdBy,
      })
      .onConflictDoUpdate({
        target: schema.problems.slug,
        set: {
          title: p.title,
          statement: p.statement,
          constraints: p.constraints || '',
          difficulty: p.difficulty,
          tags: p.tags,
          timeLimitSec: p.timeLimitSec,
          memoryLimitKb: p.memoryLimitKb,
          starterCode: p.starterCode,
          sampleTests: p.sampleTests,
          hiddenTests: p.hiddenTests,
          isActive: true,
          ...(createdBy ? { createdBy } : {}),
          updatedAt: new Date(),
        },
      });
  }

  if (!silent && targetProblems.length > 0) {
    console.log(`Synced ${targetProblems.length} runnable DSA problems.`);
  }
  return targetProblems.length;
}

export async function seedDatabase({ silent = false }: { silent?: boolean } = {}): Promise<void> {
  const db = getDb();
  const passwordHash = await bcrypt.hash('CodeArena123!', 10);

  const [admin] = await db
    .insert(schema.users)
    .values({
      name: 'Arena Admin',
      email: 'admin@codearena.dev',
      passwordHash,
      role: 'admin',
      rating: 1600,
    })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: { name: 'Arena Admin', passwordHash, role: 'admin', rating: 1600, updatedAt: new Date() },
    })
    .returning();

  await db
    .insert(schema.users)
    .values({
      name: 'Alice Chen',
      email: 'alice@codearena.dev',
      passwordHash,
      role: 'user',
      rating: 1240,
      wins: 3,
      losses: 1,
      draws: 0,
    })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: {
        name: 'Alice Chen',
        passwordHash,
        role: 'user',
        rating: 1240,
        wins: 3,
        losses: 1,
        draws: 0,
        updatedAt: new Date(),
      },
    });

  await db
    .insert(schema.users)
    .values({
      name: 'Bob Patel',
      email: 'bob@codearena.dev',
      passwordHash,
      role: 'user',
      rating: 1185,
      wins: 2,
      losses: 2,
      draws: 1,
    })
    .onConflictDoUpdate({
      target: schema.users.email,
      set: {
        name: 'Bob Patel',
        passwordHash,
        role: 'user',
        rating: 1185,
        wins: 2,
        losses: 2,
        draws: 1,
        updatedAt: new Date(),
      },
    });

  await seedProblemsOnly({ createdBy: admin.id, silent: true });

  if (!silent) {
    console.log(`Seeded ${ORIGINAL_PROBLEMS.length} runnable DSA problems, 1 admin, and 2 demo users.`);
  }
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
