import {
  arrayIntStarter,
  arrayTargetStarter,
  genericTokenStarter,
  singleNumberStarter,
  twoStringsStarter,
} from './starterTemplates.js';

/**
 * Part 2 of expanded runnable DSA bank (25 problems: Search on Answer, Intervals,
 * Heaps, Trees, Graphs, Dynamic Programming, Bit Manipulation, Math).
 */
export const EXTRA_PROBLEMS_PART_2 = [
  {
    title: 'Koko Banana Rate',
    slug: 'koko-banana-rate',
    difficulty: 'Medium',
    tags: ['Binary Search', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 48.6,
    statement: `There are \`n\` piles of bananas where pile \`i\` has \`piles[i]\` bananas. You have \`h\` hours to finish eating all piles at a constant hourly eating rate \`k\`. Each hour you eat up to \`k\` bananas from one pile. Find the minimum integer speed \`k >= 1\` to finish within \`h\` hours.

### Input Format
- First line: two space-separated integers \`n\` and \`h\` (\`h >= n\`)
- Second line: \`n\` positive integers \`piles\`

### Output Format
- Single integer: minimum eating speed \`k\``,
    constraints: '- `1 <= n <= 10^5`\n- `n <= h <= 10^9`\n- `1 <= piles[i] <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'h', comment: 'Binary search minimum eating rate k' }),
    sampleTests: [
      { input: '4 8\n3 6 7 11', expectedOutput: '4', explanation: 'At speed 4: 1 + 2 + 2 + 3 = 8 hours.' },
      { input: '5 5\n30 11 23 4 20', expectedOutput: '30', explanation: 'Must eat one full pile per hour.' },
    ],
    hiddenTests: [
      { input: '1 1\n10', expectedOutput: '10' },
      { input: '1 10\n10', expectedOutput: '1' },
      { input: '5 6\n30 11 23 4 20', expectedOutput: '23' },
      { input: '3 4\n5 5 5', expectedOutput: '5' },
      { input: '3 6\n5 5 5', expectedOutput: '3' },
    ],
  },
  {
    title: 'Non-Overlapping Interval Pruner',
    slug: 'non-overlapping-interval-pruner',
    difficulty: 'Medium',
    tags: ['Intervals', 'Greedy'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 53.7,
    statement: `Given \`n\` half-open intervals \`[start_i, end_i]\` (intervals sharing only an endpoint like \`[1,2]\` and \`[2,3]\` do NOT overlap), find the minimum number of intervals you need to remove so that the remaining intervals are pairwise non-overlapping.

### Input Format
- First line: integer \`n\`
- Next \`n\` lines: two space-separated integers \`start end\`

### Output Format
- Single integer: minimum removals required`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= start < end <= 10^9`',
    starterCode: genericTokenStarter({ comment: 'Sort intervals by end time and count removals' }),
    sampleTests: [
      { input: '4\n1 2\n2 3\n3 4\n1 3', expectedOutput: '1', explanation: 'Removing [1,3] leaves all others non-overlapping.' },
      { input: '3\n1 2\n1 2\n1 2', expectedOutput: '2', explanation: 'Must keep only 1 copy.' },
    ],
    hiddenTests: [
      { input: '2\n1 2\n2 3', expectedOutput: '0' },
      { input: '1\n0 5', expectedOutput: '0' },
      { input: '4\n1 100\n11 22\n1 11\n2 12', expectedOutput: '2' },
      { input: '5\n1 3\n2 4\n3 5\n4 6\n5 7', expectedOutput: '2' },
      { input: '3\n-10 -5\n-5 0\n0 5', expectedOutput: '0' },
    ],
  },
  {
    title: 'Kth Largest Order Statistic',
    slug: 'kth-largest-order-statistic',
    difficulty: 'Medium',
    tags: ['Heaps', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 67.1,
    statement: `Given an unsorted integer array \`nums\` of length \`n\` and an integer \`k\`, find the \`k\`-th largest element in sorted order (not the \`k\`-th distinct element).

### Input Format
- First line: two space-separated integers \`n\` and \`k\`
- Second line: \`n\` space-separated integers

### Output Format
- Single integer: the \`k\`-th largest value`,
    constraints: '- `1 <= k <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'k', comment: 'Find kth largest element' }),
    sampleTests: [
      { input: '6 2\n3 2 1 5 6 4', expectedOutput: '5', explanation: 'Sorted descending: 6, 5, 4, 3, 2, 1.' },
      { input: '9 4\n3 2 3 1 2 4 5 5 6', expectedOutput: '4', explanation: 'Sorted descending: 6, 5, 5, 4...' },
    ],
    hiddenTests: [
      { input: '1 1\n99', expectedOutput: '99' },
      { input: '5 1\n-10 -20 -3 -5 -1', expectedOutput: '-1' },
      { input: '5 5\n-10 -20 -3 -5 -1', expectedOutput: '-20' },
      { input: '4 2\n7 7 7 7', expectedOutput: '7' },
      { input: '6 3\n12 5 8 19 3 15', expectedOutput: '12' },
    ],
  },
  {
    title: 'Stone Collision Arena',
    slug: 'stone-collision-arena',
    difficulty: 'Easy',
    tags: ['Heaps', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 65.4,
    statement: `You have \`n\` stones with positive weights. Each turn, smash the two heaviest stones \`y >= x\`: if \`x == y\`, both are destroyed; otherwise a stone of weight \`y - x\` remains. Print the weight of the last remaining stone, or \`0\` if none remain.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` positive integers

### Output Format
- Single integer: remaining stone weight or \`0\``,
    constraints: '- `1 <= n <= 10^4`\n- `1 <= weights[i] <= 10^5`',
    starterCode: arrayIntStarter({ comment: 'Simulate max-heap stone smashing' }),
    sampleTests: [
      { input: '6\n2 7 4 1 8 1', expectedOutput: '1', explanation: '8 vs 7->1, 4 vs 2->2, 2 vs 1->1, 1 vs 1->0, 1 left.' },
      { input: '1\n1', expectedOutput: '1', explanation: 'Single stone remains unchanged.' },
    ],
    hiddenTests: [
      { input: '2\n5 5', expectedOutput: '0' },
      { input: '2\n10 3', expectedOutput: '7' },
      { input: '4\n3 7 2 10', expectedOutput: '2' },
      { input: '3\n9 3 2', expectedOutput: '4' },
      { input: '5\n1 1 1 1 1', expectedOutput: '1' },
    ],
  },
  {
    title: 'Binary Tree Max Depth',
    slug: 'binary-tree-max-depth',
    difficulty: 'Easy',
    tags: ['Trees', 'Graphs'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 75.8,
    statement: `Given a binary tree serialized in level-order format using \`n\` tokens where \`null\` denotes an empty child, compute its maximum depth (number of nodes along the longest root-to-leaf path).

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated tokens (integers or \`null\`)

### Output Format
- Single integer: maximum tree depth`,
    constraints: '- `0 <= n <= 10^4`',
    starterCode: genericTokenStarter({ comment: 'Reconstruct binary tree from level-order tokens and compute max depth' }),
    sampleTests: [
      { input: '7\n3 9 20 null null 15 7', expectedOutput: '3', explanation: 'Longest path 3 -> 20 -> 15 has 3 nodes.' },
      { input: '3\n1 null 2', expectedOutput: '2', explanation: 'Root 1 and right child 2.' },
    ],
    hiddenTests: [
      { input: '0', expectedOutput: '0' },
      { input: '1\n5', expectedOutput: '1' },
      { input: '7\n1 2 null 3 null 4 null', expectedOutput: '4' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '3' },
      { input: '5\n1 null 2 null 3', expectedOutput: '3' },
    ],
  },
  {
    title: 'BST Validity Inspector',
    slug: 'bst-validity-inspector',
    difficulty: 'Medium',
    tags: ['Trees'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 33.4,
    statement: `Given a binary tree serialized in level-order (\`null\` for absent nodes), verify if it is a strict Binary Search Tree (left subtree keys strictly less than node key, right subtree keys strictly greater).

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated tokens

### Output Format
- Print \`YES\` if valid BST, otherwise \`NO\``,
    constraints: '- `1 <= n <= 10^4`\n- `-10^9 <= node values <= 10^9`',
    starterCode: genericTokenStarter({ comment: 'Check strict BST invariant recursively with bounds' }),
    sampleTests: [
      { input: '3\n2 1 3', expectedOutput: 'YES', explanation: '1 < 2 < 3.' },
      { input: '7\n5 1 4 null null 3 6', expectedOutput: 'NO', explanation: 'Right child 4 is smaller than root 5.' },
    ],
    hiddenTests: [
      { input: '1\n10', expectedOutput: 'YES' },
      { input: '3\n2 2 3', expectedOutput: 'NO' },
      { input: '7\n5 4 6 null null 3 7', expectedOutput: 'NO' },
      { input: '7\n10 5 15 2 7 12 20', expectedOutput: 'YES' },
      { input: '3\n-2147483648 null 2147483647', expectedOutput: 'YES' },
    ],
  },
  {
    title: 'BST Lowest Common Ancestor',
    slug: 'bst-lowest-common-ancestor',
    difficulty: 'Medium',
    tags: ['Trees'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 65.8,
    statement: `Given a Binary Search Tree serialized in level-order and two node keys \`p\` and \`q\` guaranteed to exist in the BST, find the value of their Lowest Common Ancestor (LCA).

### Input Format
- First line: three space-separated integers \`n p q\`
- Second line: \`n\` space-separated tokens (integers or \`null\`)

### Output Format
- Single integer: LCA node key`,
    constraints: '- `2 <= n <= 10^4`\n- All node values in the BST are distinct',
    starterCode: genericTokenStarter({ comment: 'Find LCA using BST ordering property' }),
    sampleTests: [
      { input: '9 2 8\n6 2 8 0 4 7 9 null null', expectedOutput: '6', explanation: '2 < 6 < 8 so root 6 is LCA.' },
      { input: '9 2 4\n6 2 8 0 4 7 9 null null', expectedOutput: '2', explanation: '2 is an ancestor of 4.' },
    ],
    hiddenTests: [
      { input: '3 1 3\n2 1 3', expectedOutput: '2' },
      { input: '3 1 2\n2 1 3', expectedOutput: '2' },
      { input: '7 7 9\n6 2 8 0 4 7 9', expectedOutput: '8' },
      { input: '7 0 4\n6 2 8 0 4 7 9', expectedOutput: '2' },
      { input: '7 12 20\n10 5 15 2 7 12 20', expectedOutput: '15' },
    ],
  },
  {
    title: 'Diameter of Binary Tree',
    slug: 'diameter-of-binary-tree',
    difficulty: 'Easy',
    tags: ['Trees'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 61.2,
    statement: `Given a binary tree serialized in level-order (\`null\` for empty children), find the diameter of the tree — the number of edges on the longest path between any two nodes.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated tokens

### Output Format
- Single integer: tree diameter in edges`,
    constraints: '- `1 <= n <= 10^4`',
    starterCode: genericTokenStarter({ comment: 'Compute binary tree diameter in edges' }),
    sampleTests: [
      { input: '5\n1 2 3 4 5', expectedOutput: '3', explanation: 'Path 4-2-1-3 or 5-2-1-3 has 3 edges.' },
      { input: '2\n1 2', expectedOutput: '1', explanation: 'One edge between 1 and 2.' },
    ],
    hiddenTests: [
      { input: '1\n1', expectedOutput: '0' },
      { input: '7\n1 2 3 4 5 6 7', expectedOutput: '4' },
      { input: '7\n1 2 null 3 null 4 null', expectedOutput: '3' },
      { input: '11\n1 2 null 3 4 5 null null 6 7 null', expectedOutput: '5' },
      { input: '3\n1 2 3', expectedOutput: '2' },
    ],
  },
  {
    title: 'Prerequisite Cycle Check',
    slug: 'prerequisite-cycle-check',
    difficulty: 'Medium',
    tags: ['Graphs'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 47.6,
    statement: `There are \`n\` courses labeled \`0\` to \`n - 1\` and \`m\` prerequisite pairs \`a b\`, meaning you must take \`b\` before \`a\`. Determine whether it is possible to complete all courses (i.e., the directed dependency graph is acyclic).

### Input Format
- First line: two space-separated integers \`n\` and \`m\`
- Next \`m\` lines: two integers \`a b\`

### Output Format
- Print \`YES\` if all courses can be completed, otherwise \`NO\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= m <= 2 * 10^5`',
    starterCode: genericTokenStarter({ comment: 'Kahn topological sort / DFS cycle check' }),
    sampleTests: [
      { input: '2 1\n1 0', expectedOutput: 'YES', explanation: 'Take 0 then 1.' },
      { input: '2 2\n1 0\n0 1', expectedOutput: 'NO', explanation: 'Cycle 0 <-> 1.' },
    ],
    hiddenTests: [
      { input: '4 0', expectedOutput: 'YES' },
      { input: '4 3\n1 0\n2 1\n3 2', expectedOutput: 'YES' },
      { input: '3 3\n0 1\n1 2\n2 0', expectedOutput: 'NO' },
      { input: '4 4\n1 0\n2 0\n3 1\n3 2', expectedOutput: 'YES' },
      { input: '1 1\n0 0', expectedOutput: 'NO' },
    ],
  },
  {
    title: 'Connected Graph Components',
    slug: 'connected-graph-components',
    difficulty: 'Medium',
    tags: ['Graphs'],
    sourceTrack: 'HackerRank Track',
    acceptanceRate: 63.2,
    statement: `Given an undirected graph with \`n\` vertices labeled \`1\` to \`n\` and \`m\` edges, count the number of connected components.

### Input Format
- First line: two space-separated integers \`n\` and \`m\`
- Next \`m\` lines: two integers \`u v\`

### Output Format
- Single integer: number of connected components`,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= m <= 2 * 10^5`',
    starterCode: genericTokenStarter({ comment: 'Disjoint Set Union or BFS/DFS components' }),
    sampleTests: [
      { input: '5 3\n1 2\n2 3\n4 5', expectedOutput: '2', explanation: '{1,2,3} and {4,5}.' },
      { input: '5 4\n1 2\n2 3\n3 4\n4 5', expectedOutput: '1', explanation: 'All nodes connected.' },
    ],
    hiddenTests: [
      { input: '4 0', expectedOutput: '4' },
      { input: '1 0', expectedOutput: '1' },
      { input: '6 3\n1 2\n3 4\n5 6', expectedOutput: '3' },
      { input: '4 4\n1 2\n2 3\n3 1\n1 3', expectedOutput: '2' },
      { input: '3 2\n1 2\n2 1', expectedOutput: '2' },
    ],
  },
  {
    title: 'Rotting Grid Spread',
    slug: 'rotting-grid-spread',
    difficulty: 'Medium',
    tags: ['Graphs', 'Arrays'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 54.7,
    statement: `In an \`r x c\` grid: \`0\` is empty, \`1\` is a fresh orange, and \`2\` is a rotten orange. Every minute, any fresh orange 4-directionally adjacent to a rotten orange becomes rotten. Print the minimum minutes until no fresh orange remains, or \`-1\` if impossible.

### Input Format
- First line: two integers \`r\` and \`c\`
- Next \`r\` lines: \`c\` space-separated values in \`{0, 1, 2}\`

### Output Format
- Minimum minutes, or \`-1\``,
    constraints: '- `1 <= r, c <= 200`',
    starterCode: genericTokenStarter({ comment: 'Multi-source BFS over r x c grid' }),
    sampleTests: [
      { input: '3 3\n2 1 1\n1 1 0\n0 1 1', expectedOutput: '4', explanation: 'Takes 4 minutes to rot all reachable oranges.' },
      { input: '3 3\n2 1 1\n0 1 1\n1 0 1', expectedOutput: '-1', explanation: 'Bottom-left orange cannot be reached.' },
    ],
    hiddenTests: [
      { input: '1 2\n0 2', expectedOutput: '0' },
      { input: '1 2\n0 1', expectedOutput: '-1' },
      { input: '2 2\n2 1\n1 2', expectedOutput: '1' },
      { input: '2 2\n0 0\n0 0', expectedOutput: '0' },
      { input: '3 3\n2 1 1\n1 0 1\n1 1 1', expectedOutput: '4' },
    ],
  },
  {
    title: 'Unweighted Shortest Path',
    slug: 'unweighted-shortest-path',
    difficulty: 'Easy',
    tags: ['Graphs'],
    sourceTrack: 'HackerRank Track',
    acceptanceRate: 61.5,
    statement: `Given an unweighted undirected graph with \`n\` vertices (\`1..n\`), \`m\` edges, a start node \`s\`, and target node \`t\`, print the minimum number of edges between \`s\` and \`t\`, or \`-1\` if unreachable.

### Input Format
- First line: four integers \`n m s t\`
- Next \`m\` lines: two integers \`u v\`

### Output Format
- Shortest edge distance or \`-1\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= m <= 2 * 10^5`',
    starterCode: genericTokenStarter({ comment: 'BFS shortest distance from s to t' }),
    sampleTests: [
      { input: '4 4 1 4\n1 2\n2 3\n3 4\n1 3', expectedOutput: '2', explanation: '1 -> 3 -> 4 uses 2 edges.' },
      { input: '4 2 1 4\n1 2\n3 4', expectedOutput: '-1', explanation: 'Disconnected components.' },
    ],
    hiddenTests: [
      { input: '3 0 2 2', expectedOutput: '0' },
      { input: '3 1 1 3\n1 2', expectedOutput: '-1' },
      { input: '5 5 1 5\n1 2\n2 5\n1 3\n3 4\n4 5', expectedOutput: '2' },
      { input: '2 1 1 2\n1 2', expectedOutput: '1' },
      { input: '6 5 1 6\n1 2\n2 3\n3 4\n4 5\n5 6', expectedOutput: '5' },
    ],
  },
  {
    title: 'Staircase Climb Ways',
    slug: 'staircase-climb-ways',
    difficulty: 'Easy',
    tags: ['DP'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 53.2,
    statement: `You are climbing a staircase of \`n\` steps. Each move you can climb \`1\` or \`2\` steps. Print the number of distinct ways to reach step \`n\` modulo \`10^9 + 7\`.

### Input Format
- Single integer \`n\`

### Output Format
- Number of distinct ways mod \`1000000007\``,
    constraints: '- `1 <= n <= 10^6`',
    starterCode: singleNumberStarter({ varName: 'n', comment: 'Fibonacci DP modulo 1e9+7' }),
    sampleTests: [
      { input: '2', expectedOutput: '2', explanation: '(1+1) and (2).' },
      { input: '3', expectedOutput: '3', explanation: '(1+1+1), (1+2), (2+1).' },
    ],
    hiddenTests: [
      { input: '1', expectedOutput: '1' },
      { input: '5', expectedOutput: '8' },
      { input: '10', expectedOutput: '89' },
      { input: '45', expectedOutput: '836311896' },
      { input: '50', expectedOutput: '365010934' },
    ],
  },
  {
    title: 'Street House Robber',
    slug: 'street-house-robber',
    difficulty: 'Medium',
    tags: ['DP', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 51.4,
    statement: `Given \`n\` non-negative integers representing money stashed in houses along a street, find the maximum amount you can collect without robbing any two adjacent houses.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` non-negative integers

### Output Format
- Single integer: maximum non-adjacent sum`,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= nums[i] <= 10^6`',
    starterCode: arrayIntStarter({ comment: 'Max non-adjacent subsequence sum' }),
    sampleTests: [
      { input: '4\n1 2 3 1', expectedOutput: '4', explanation: 'Rob house 0 (1) + house 2 (3) = 4.' },
      { input: '5\n2 7 9 3 1', expectedOutput: '12', explanation: 'Rob 2 + 9 + 1 = 12.' },
    ],
    hiddenTests: [
      { input: '1\n9', expectedOutput: '9' },
      { input: '2\n4 10', expectedOutput: '10' },
      { input: '4\n2 1 1 2', expectedOutput: '4' },
      { input: '5\n0 0 0 0 0', expectedOutput: '0' },
      { input: '6\n5 5 10 100 10 5', expectedOutput: '110' },
    ],
  },
  {
    title: 'Grid Unique Paths',
    slug: 'grid-unique-paths',
    difficulty: 'Medium',
    tags: ['DP', 'Math'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 64.8,
    statement: `A robot starts at top-left cell \`(1, 1)\` of an \`m x n\` grid and moves only right or down. Print the number of unique paths to bottom-right cell \`(m, n)\` modulo \`10^9 + 7\`.

### Input Format
- Two space-separated integers \`m\` and \`n\`

### Output Format
- Single integer: unique paths mod \`1000000007\``,
    constraints: '- `1 <= m, n <= 1000`',
    starterCode: genericTokenStarter({ comment: 'Read m and n and print unique paths mod 1e9+7' }),
    sampleTests: [
      { input: '3 7', expectedOutput: '28', explanation: 'C(8, 2) = 28.' },
      { input: '3 2', expectedOutput: '3', explanation: 'R->D->D, D->R->D, D->D->R.' },
    ],
    hiddenTests: [
      { input: '1 1', expectedOutput: '1' },
      { input: '1 50', expectedOutput: '1' },
      { input: '10 10', expectedOutput: '48620' },
      { input: '20 20', expectedOutput: '345263555' },
      { input: '100 100', expectedOutput: '690285631' },
    ],
  },
  {
    title: 'Longest Common Subsequence',
    slug: 'longest-common-subsequence',
    difficulty: 'Medium',
    tags: ['DP', 'Strings'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 57.9,
    statement: `Given two strings \`a\` and \`b\`, compute the length of their Longest Common Subsequence (LCS).

### Input Format
- First line: string \`a\`
- Second line: string \`b\`

### Output Format
- Single integer: LCS length`,
    constraints: '- `1 <= |a|, |b| <= 2000`',
    starterCode: twoStringsStarter({ comment: '2D DP for Longest Common Subsequence' }),
    sampleTests: [
      { input: 'abcde\nace', expectedOutput: '3', explanation: 'Subsequence "ace" has length 3.' },
      { input: 'abc\ndef', expectedOutput: '0', explanation: 'No common characters.' },
    ],
    hiddenTests: [
      { input: 'abc\nabc', expectedOutput: '3' },
      { input: 'aggtab\ngxtxayb', expectedOutput: '4' },
      { input: 'a\na', expectedOutput: '1' },
      { input: 'abcdef\nfecbda', expectedOutput: '2' },
      { input: 'bsbininm\njmjkbkjkv', expectedOutput: '1' },
    ],
  },
  {
    title: 'String Edit Distance',
    slug: 'string-edit-distance',
    difficulty: 'Medium',
    tags: ['DP', 'Strings'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 57.2,
    statement: `Given two strings \`a\` and \`b\`, find the minimum number of operations (insert 1 character, delete 1 character, or replace 1 character) needed to transform \`a\` into \`b\`.

### Input Format
- First line: string \`a\`
- Second line: string \`b\`

### Output Format
- Single integer: minimum Levenshtein edit distance`,
    constraints: '- `1 <= |a|, |b| <= 1000`',
    starterCode: twoStringsStarter({ comment: 'Compute Levenshtein edit distance' }),
    sampleTests: [
      { input: 'horse\nros', expectedOutput: '3', explanation: 'horse -> rorse -> rose -> ros.' },
      { input: 'intention\nexecution', expectedOutput: '5', explanation: '5 edits needed.' },
    ],
    hiddenTests: [
      { input: 'abc\nabc', expectedOutput: '0' },
      { input: 'a\nb', expectedOutput: '1' },
      { input: 'kitten\nsitting', expectedOutput: '3' },
      { input: 'sunday\nsaturday', expectedOutput: '3' },
      { input: 'abcd\naxyd', expectedOutput: '2' },
    ],
  },
  {
    title: 'Zero-One Knapsack Max Value',
    slug: 'zero-one-knapsack-max-value',
    difficulty: 'Medium',
    tags: ['DP'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 49.8,
    statement: `Given \`n\` items each with weight \`w[i]\` and value \`v[i]\`, and a knapsack capacity \`W\`, choose a subset of items with total weight at most \`W\` to maximize total value. Each item can be used at most once.

### Input Format
- First line: two space-separated integers \`n\` and \`W\`
- Next \`n\` lines: two integers \`w[i] v[i]\`

### Output Format
- Single integer: maximum achievable value`,
    constraints: '- `1 <= n <= 500`\n- `1 <= W <= 10000`\n- `1 <= w[i] <= 1000`, `0 <= v[i] <= 10^6`',
    starterCode: genericTokenStarter({ comment: '1D 0/1 knapsack DP' }),
    sampleTests: [
      { input: '3 4\n4 1\n5 2\n1 3', expectedOutput: '3', explanation: 'Only item 3 fits? Wait: item 3 weight 1 value 3 beats item 1 value 1.' },
      { input: '3 50\n10 60\n20 100\n30 120', expectedOutput: '220', explanation: 'Pick weights 20 and 30 for value 220.' },
    ],
    hiddenTests: [
      { input: '1 5\n10 100', expectedOutput: '0' },
      { input: '4 7\n1 1\n3 4\n4 5\n5 7', expectedOutput: '9' },
      { input: '3 6\n2 10\n2 10\n2 10', expectedOutput: '30' },
      { input: '2 3\n2 5\n2 6', expectedOutput: '6' },
      { input: '4 10\n5 10\n4 40\n6 30\n3 50', expectedOutput: '90' },
    ],
  },
  {
    title: 'Single Unpaired Number',
    slug: 'single-unpaired-number',
    difficulty: 'Easy',
    tags: ['Bit Manipulation', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 74.1,
    statement: `Given an array of \`n\` integers where every element appears exactly twice except for one unique element that appears once, find that single element in \`O(n)\` time and \`O(1)\` extra space.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- Single integer appearing once`,
    constraints: '- `1 <= n <= 10^5` (odd)\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayIntStarter({ comment: 'XOR all numbers' }),
    sampleTests: [
      { input: '3\n2 2 1', expectedOutput: '1', explanation: '2 ^ 2 ^ 1 = 1.' },
      { input: '5\n4 1 2 1 2', expectedOutput: '4', explanation: 'Pairs cancel via XOR.' },
    ],
    hiddenTests: [
      { input: '1\n99', expectedOutput: '99' },
      { input: '5\n-3 7 -3 8 7', expectedOutput: '8' },
      { input: '5\n0 5 0 9 9', expectedOutput: '5' },
      { input: '7\n10 20 30 10 20 30 -7', expectedOutput: '-7' },
      { input: '3\n-1 -1 0', expectedOutput: '0' },
    ],
  },
  {
    title: 'Bitwise Population Count',
    slug: 'bitwise-population-count',
    difficulty: 'Easy',
    tags: ['Bit Manipulation', 'DP'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 78.6,
    statement: `Given a non-negative integer \`n\`, for every integer \`i\` from \`0\` to \`n\` inclusive, print the number of \`1\` bits in its binary representation.

### Input Format
- Single non-negative integer \`n\`

### Output Format
- \`n + 1\` space-separated integers`,
    constraints: '- `0 <= n <= 10^4`',
    starterCode: singleNumberStarter({ varName: 'n', comment: 'Print popcount for 0..n' }),
    sampleTests: [
      { input: '2', expectedOutput: '0 1 1', explanation: '0->0, 1->1, 2(10)->1.' },
      { input: '5', expectedOutput: '0 1 1 2 1 2', explanation: 'Counts for 0 through 5.' },
    ],
    hiddenTests: [
      { input: '0', expectedOutput: '0' },
      { input: '1', expectedOutput: '0 1' },
      { input: '7', expectedOutput: '0 1 1 2 1 2 2 3' },
      { input: '8', expectedOutput: '0 1 1 2 1 2 2 3 1' },
      { input: '3', expectedOutput: '0 1 1 2' },
    ],
  },
  {
    title: 'Modular Fast Exponentiation',
    slug: 'modular-fast-exponentiation',
    difficulty: 'Easy',
    tags: ['Math', 'Binary Search'],
    sourceTrack: 'Codeforces Track',
    acceptanceRate: 61.9,
    statement: `Given non-negative integers \`a\`, \`b\`, and positive integer \`m\`, compute \`(a^b) mod m\` using binary exponentiation in \`O(log b)\` time. (Take \`0^0 mod m = 1 mod m\`.)

### Input Format
- Three space-separated integers \`a b m\`

### Output Format
- Single integer: \`(a^b) % m\``,
    constraints: '- `0 <= a, b <= 10^12`\n- `1 <= m <= 10^9 + 7`',
    starterCode: genericTokenStarter({ comment: 'Modular binary exponentiation with BigInt / 128-bit safe mod' }),
    sampleTests: [
      { input: '2 10 1000', expectedOutput: '24', explanation: '1024 % 1000 = 24.' },
      { input: '3 5 1000000007', expectedOutput: '243', explanation: '3^5 = 243.' },
    ],
    hiddenTests: [
      { input: '5 0 13', expectedOutput: '1' },
      { input: '5 0 1', expectedOutput: '0' },
      { input: '0 5 7', expectedOutput: '0' },
      { input: '2 50 1000000007', expectedOutput: '898961331' },
      { input: '123456 789 1000000007', expectedOutput: '182677862' },
    ],
  },
  {
    title: 'Prime Counter Sieve',
    slug: 'prime-counter-sieve',
    difficulty: 'Medium',
    tags: ['Math'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 44.5,
    statement: `Given a non-negative integer \`n\`, count the total number of prime numbers strictly less than \`n\` (Sieve of Eratosthenes).

### Input Format
- Single integer \`n\`

### Output Format
- Single integer: count of primes \`< n\``,
    constraints: '- `0 <= n <= 10^6`',
    starterCode: singleNumberStarter({ varName: 'n', comment: 'Sieve of Eratosthenes up to n - 1' }),
    sampleTests: [
      { input: '10', expectedOutput: '4', explanation: 'Primes < 10 are 2, 3, 5, 7.' },
      { input: '0', expectedOutput: '0', explanation: 'No primes less than 0.' },
    ],
    hiddenTests: [
      { input: '1', expectedOutput: '0' },
      { input: '2', expectedOutput: '0' },
      { input: '3', expectedOutput: '1' },
      { input: '100', expectedOutput: '25' },
      { input: '10000', expectedOutput: '1229' },
    ],
  },
  {
    title: 'Equal Subset Partition',
    slug: 'equal-subset-partition',
    difficulty: 'Medium',
    tags: ['DP', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 46.8,
    statement: `Given a non-empty array of positive integers \`nums\` of length \`n\`, determine if it can be partitioned into two subsets such that the sum of elements in both subsets is equal.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` positive integers

### Output Format
- Print \`YES\` if possible, otherwise \`NO\``,
    constraints: '- `1 <= n <= 200`\n- `1 <= nums[i] <= 100`',
    starterCode: arrayIntStarter({ comment: 'Subset sum DP for totalSum / 2' }),
    sampleTests: [
      { input: '4\n1 5 11 5', expectedOutput: 'YES', explanation: '[1, 5, 5] and [11] both sum to 11.' },
      { input: '4\n1 2 3 5', expectedOutput: 'NO', explanation: 'Odd total sum 11.' },
    ],
    hiddenTests: [
      { input: '1\n4', expectedOutput: 'NO' },
      { input: '2\n3 3', expectedOutput: 'YES' },
      { input: '3\n1 2 5', expectedOutput: 'NO' },
      { input: '6\n2 2 1 1 4 4', expectedOutput: 'YES' },
      { input: '4\n3 3 3 4', expectedOutput: 'NO' },
    ],
  },
  {
    title: 'Gas Station Tour',
    slug: 'gas-station-tour',
    difficulty: 'Medium',
    tags: ['Greedy', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 45.9,
    statement: `There are \`n\` gas stations along a circular route. Station \`i\` provides \`gas[i]\` fuel, and traveling to station \`(i + 1) % n\` costs \`cost[i]\` fuel. Starting with an empty tank, find the **lowest** starting index \`0..n-1\` that lets you complete the full circuit, or print \`-1\` if impossible.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers \`gas\`
- Third line: \`n\` space-separated integers \`cost\`

### Output Format
- Starting index or \`-1\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= gas[i], cost[i] <= 10^4`',
    starterCode: genericTokenStarter({ comment: 'Read n, gas[0..n-1], cost[0..n-1] and solve greedily' }),
    sampleTests: [
      { input: '5\n1 2 3 4 5\n3 4 5 1 2', expectedOutput: '3', explanation: 'Starting at index 3 completes the loop.' },
      { input: '3\n2 3 4\n3 4 3', expectedOutput: '-1', explanation: 'Total gas 9 < total cost 10.' },
    ],
    hiddenTests: [
      { input: '1\n5\n4', expectedOutput: '0' },
      { input: '1\n2\n3', expectedOutput: '-1' },
      { input: '4\n5 1 2 3\n4 4 1 5', expectedOutput: '-1' },
      { input: '4\n1 1 1 6\n2 2 2 2', expectedOutput: '3' },
      { input: '5\n5 8 2 8 1\n6 5 6 6 1', expectedOutput: '3' },
    ],
  },
  {
    title: 'Word Break Dictionary',
    slug: 'word-break-dictionary',
    difficulty: 'Medium',
    tags: ['DP', 'Strings', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 47.1,
    statement: `Given a target string \`s\` and a dictionary of \`k\` non-empty words, determine whether \`s\` can be segmented into a space-separated sequence of one or more dictionary words (words may be reused).

### Input Format
- First line: string \`s\` and integer \`k\`
- Second line: \`k\` space-separated dictionary words

### Output Format
- Print \`YES\` if segmentable, otherwise \`NO\``,
    constraints: '- `1 <= |s| <= 500`\n- `1 <= k <= 1000`',
    starterCode: genericTokenStarter({ comment: '1D DP string segmentation check' }),
    sampleTests: [
      { input: 'leetcode 2\nleet code', expectedOutput: 'YES', explanation: '"leet" + "code".' },
      { input: 'catsandog 5\ncats dog sand and cat', expectedOutput: 'NO', explanation: 'Cannot cover all characters cleanly.' },
    ],
    hiddenTests: [
      { input: 'applepenapple 2\napple pen', expectedOutput: 'YES' },
      { input: 'aaaaaaa 2\naaaa aaa', expectedOutput: 'YES' },
      { input: 'a 1\nb', expectedOutput: 'NO' },
      { input: 'codearena 3\ncode ar ena', expectedOutput: 'YES' },
      { input: 'abcd 3\na abc b', expectedOutput: 'NO' },
    ],
  },
];
