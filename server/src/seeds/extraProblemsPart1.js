import {
  arrayIntStarter,
  arrayTargetStarter,
  genericTokenStarter,
  singleNumberStarter,
  stringStarter,
  twoStringsStarter,
} from './starterTemplates.js';

/**
 * Part 1 of expanded runnable DSA bank (20 problems: Arrays, Hashing, Two Pointers,
 * Sliding Window, Stacks, Binary Search, Greedy, Intervals).
 */
export const EXTRA_PROBLEMS_PART_1 = [
  {
    title: 'Duplicate Presence Check',
    slug: 'duplicate-presence-check',
    difficulty: 'Easy',
    tags: ['Arrays', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 62.4,
    statement: `Given an integer array \`nums\` of length \`n\`, determine if any value appears at least twice in the array.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers \`nums\`

### Output Format
- Print \`YES\` if any value appears at least twice, otherwise \`NO\``,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayIntStarter({ comment: 'Print YES or NO' }),
    sampleTests: [
      { input: '4\n1 2 3 1', expectedOutput: 'YES', explanation: 'Value 1 appears twice.' },
      { input: '4\n1 2 3 4', expectedOutput: 'NO', explanation: 'All elements are distinct.' },
    ],
    hiddenTests: [
      { input: '1\n42', expectedOutput: 'NO' },
      { input: '2\n-5 -5', expectedOutput: 'YES' },
      { input: '6\n10 20 30 40 50 10', expectedOutput: 'YES' },
      { input: '5\n-1000000000 0 1000000000 5 6', expectedOutput: 'NO' },
      { input: '7\n7 3 9 1 4 8 2', expectedOutput: 'NO' },
    ],
  },
  {
    title: 'Character Frequency Anagram',
    slug: 'character-frequency-anagram',
    difficulty: 'Easy',
    tags: ['Strings', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 65.1,
    statement: `Given two lowercase strings \`a\` and \`b\`, determine whether \`b\` is an anagram of \`a\` (contains the exact same characters with the exact same multiplicities).

### Input Format
- First line: string \`a\`
- Second line: string \`b\`

### Output Format
- Print \`YES\` if anagram, otherwise \`NO\``,
    constraints: '- `1 <= |a|, |b| <= 10^5`\n- Lowercase English letters only',
    starterCode: twoStringsStarter({ comment: 'Check if a and b are anagrams' }),
    sampleTests: [
      { input: 'anagram\nnagaram', expectedOutput: 'YES', explanation: 'Both strings have identical character counts.' },
      { input: 'rat\ncar', expectedOutput: 'NO', explanation: 'Characters differ.' },
    ],
    hiddenTests: [
      { input: 'a\na', expectedOutput: 'YES' },
      { input: 'ab\na', expectedOutput: 'NO' },
      { input: 'listen\nsilent', expectedOutput: 'YES' },
      { input: 'aabbcc\nabcabc', expectedOutput: 'YES' },
      { input: 'aabbcc\naabbc', expectedOutput: 'NO' },
    ],
  },
  {
    title: 'Maximum Subarray Sum (Kadane)',
    slug: 'maximum-subarray-sum-kadane',
    difficulty: 'Medium',
    tags: ['Arrays', 'DP'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 51.3,
    statement: `Given an integer array \`nums\` of length \`n\`, find the contiguous non-empty subarray with the largest sum and print that maximum sum.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers \`nums\`

### Output Format
- A single integer: the maximum subarray sum`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^6 <= nums[i] <= 10^6`',
    starterCode: arrayIntStarter({ comment: 'Compute max subarray sum' }),
    sampleTests: [
      { input: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6', explanation: 'Subarray [4, -1, 2, 1] has sum 6.' },
      { input: '5\n5 4 -1 7 8', expectedOutput: '23', explanation: 'Entire array sums to 23.' },
    ],
    hiddenTests: [
      { input: '1\n-7', expectedOutput: '-7' },
      { input: '4\n-5 -2 -9 -3', expectedOutput: '-2' },
      { input: '6\n1 2 3 -10 5 6', expectedOutput: '11' },
      { input: '5\n-1 3 -2 4 -1', expectedOutput: '5' },
      { input: '3\n0 -1 0', expectedOutput: '0' },
    ],
  },
  {
    title: 'Majority Consensus Element',
    slug: 'majority-consensus-element',
    difficulty: 'Easy',
    tags: ['Arrays', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 64.9,
    statement: `Given an array \`nums\` of length \`n\`, find the majority element — the value that appears strictly more than \`floor(n / 2)\` times. It is guaranteed that such an element always exists.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- Print the majority element`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayIntStarter({ comment: 'Find majority element' }),
    sampleTests: [
      { input: '3\n3 2 3', expectedOutput: '3', explanation: '3 appears 2 > 1 times.' },
      { input: '7\n2 2 1 1 1 2 2', expectedOutput: '2', explanation: '2 appears 4 > 3 times.' },
    ],
    hiddenTests: [
      { input: '1\n99', expectedOutput: '99' },
      { input: '5\n-1 -1 2 -1 3', expectedOutput: '-1' },
      { input: '6\n4 4 4 4 1 2', expectedOutput: '4' },
      { input: '5\n10 20 10 10 30', expectedOutput: '10' },
      { input: '7\n8 9 8 8 7 8 1', expectedOutput: '8' },
    ],
  },
  {
    title: 'Product Except Self',
    slug: 'product-except-self',
    difficulty: 'Medium',
    tags: ['Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 66.2,
    statement: `Given an integer array \`nums\` of length \`n\`, compute an array \`ans\` such that \`ans[i]\` equals the product of all elements of \`nums\` except \`nums[i]\`, without using division.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- \`n\` space-separated integers representing \`ans\``,
    constraints: '- `2 <= n <= 10^5`\n- `-30 <= nums[i] <= 30`\n- Product fits in 64-bit signed integer',
    starterCode: arrayIntStarter({ comment: 'Print n space-separated products' }),
    sampleTests: [
      { input: '4\n1 2 3 4', expectedOutput: '24 12 8 6', explanation: 'Products excluding each index.' },
      { input: '5\n-1 1 0 -3 3', expectedOutput: '0 0 9 0 0', explanation: 'Zero at index 2 makes other positions 0.' },
    ],
    hiddenTests: [
      { input: '2\n5 9', expectedOutput: '9 5' },
      { input: '4\n0 0 2 3', expectedOutput: '0 0 0 0' },
      { input: '3\n-2 -3 -4', expectedOutput: '12 8 6' },
      { input: '4\n2 2 2 2', expectedOutput: '8 8 8 8' },
      { input: '5\n1 0 3 4 5', expectedOutput: '0 60 0 0 0' },
    ],
  },
  {
    title: 'Subarray Sum Equals Target',
    slug: 'subarray-sum-equals-target',
    difficulty: 'Medium',
    tags: ['Arrays', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 44.1,
    statement: `Given an integer array \`nums\` of length \`n\` and an integer \`k\`, return the total number of contiguous subarrays whose sum equals \`k\`.

### Input Format
- First line: two space-separated integers \`n\` and \`k\`
- Second line: \`n\` space-separated integers \`nums\`

### Output Format
- Single integer: number of subarrays summing to \`k\``,
    constraints: '- `1 <= n <= 10^5`\n- `-10^4 <= nums[i] <= 10^4`\n- `-10^9 <= k <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'k', comment: 'Count subarrays summing to k' }),
    sampleTests: [
      { input: '3 2\n1 1 1', expectedOutput: '2', explanation: 'Subarrays [0..1] and [1..2] sum to 2.' },
      { input: '3 3\n1 2 3', expectedOutput: '2', explanation: '[1,2] and [3] sum to 3.' },
    ],
    hiddenTests: [
      { input: '4 0\n0 0 0 0', expectedOutput: '10' },
      { input: '5 0\n1 -1 1 -1 1', expectedOutput: '6' },
      { input: '1 5\n5', expectedOutput: '1' },
      { input: '1 5\n4', expectedOutput: '0' },
      { input: '6 7\n3 4 7 2 -3 1', expectedOutput: '3' },
    ],
  },
  {
    title: 'Longest Consecutive Run',
    slug: 'longest-consecutive-run',
    difficulty: 'Medium',
    tags: ['Arrays', 'Hash Maps'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 47.4,
    statement: `Given an unsorted array of \`n\` integers \`nums\`, find the length of the longest sequence of consecutive integer values (elements do not need to be contiguous in the array). Solve in \`O(n)\` expected time.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers (or empty line when \`n = 0\`)

### Output Format
- Single integer: maximum consecutive run length`,
    constraints: '- `0 <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayIntStarter({ comment: 'Print longest consecutive sequence length' }),
    sampleTests: [
      { input: '6\n100 4 200 1 3 2', expectedOutput: '4', explanation: 'Sequence 1, 2, 3, 4 has length 4.' },
      { input: '10\n0 3 7 2 5 8 4 6 0 1', expectedOutput: '9', explanation: '0 through 8 has length 9.' },
    ],
    hiddenTests: [
      { input: '0', expectedOutput: '0' },
      { input: '1\n10', expectedOutput: '1' },
      { input: '5\n5 5 5 5 5', expectedOutput: '1' },
      { input: '6\n-2 -1 0 1 10 11', expectedOutput: '4' },
      { input: '5\n9 1 4 7 3', expectedOutput: '2' },
    ],
  },
  {
    title: 'Cyclic Array Shift',
    slug: 'cyclic-array-shift',
    difficulty: 'Medium',
    tags: ['Arrays', 'Two Pointers'],
    sourceTrack: 'HackerRank Track',
    acceptanceRate: 58.6,
    statement: `Given an array \`nums\` of length \`n\` and a non-negative integer \`k\`, rotate the array to the right by \`k\` steps.

### Input Format
- First line: two space-separated integers \`n\` and \`k\`
- Second line: \`n\` space-separated integers

### Output Format
- \`n\` space-separated integers after right rotation by \`k\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= k <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'k', comment: 'Rotate array right by k and print' }),
    sampleTests: [
      { input: '7 3\n1 2 3 4 5 6 7', expectedOutput: '5 6 7 1 2 3 4', explanation: 'Rotated right 3 steps.' },
      { input: '4 2\n-1 -100 3 99', expectedOutput: '3 99 -1 -100', explanation: 'Rotated right 2 steps.' },
    ],
    hiddenTests: [
      { input: '1 5\n42', expectedOutput: '42' },
      { input: '5 0\n1 2 3 4 5', expectedOutput: '1 2 3 4 5' },
      { input: '5 5\n1 2 3 4 5', expectedOutput: '1 2 3 4 5' },
      { input: '4 10\n10 20 30 40', expectedOutput: '30 40 10 20' },
      { input: '3 1\n9 8 7', expectedOutput: '7 9 8' },
    ],
  },
  {
    title: 'Container Max Water',
    slug: 'container-max-water',
    difficulty: 'Medium',
    tags: ['Arrays', 'Two Pointers', 'Greedy'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 56.2,
    statement: `You are given \`n\` vertical wall heights \`h[0..n-1]\`. Choose two distinct walls \`i < j\` such that together with the x-axis they hold the maximum amount of water: \`(j - i) * min(h[i], h[j])\`.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated non-negative integers

### Output Format
- Single integer: maximum water area`,
    constraints: '- `2 <= n <= 10^5`\n- `0 <= h[i] <= 10^4`',
    starterCode: arrayIntStarter({ comment: 'Two-pointer container area' }),
    sampleTests: [
      { input: '9\n1 8 6 2 5 4 8 3 7', expectedOutput: '49', explanation: 'Walls at index 1 (8) and 8 (7) hold 7 * 7 = 49.' },
      { input: '2\n1 1', expectedOutput: '1', explanation: 'Width 1 * height 1 = 1.' },
    ],
    hiddenTests: [
      { input: '5\n4 3 2 1 4', expectedOutput: '16' },
      { input: '3\n1 2 1', expectedOutput: '2' },
      { input: '4\n0 0 0 5', expectedOutput: '0' },
      { input: '6\n5 5 5 5 5 5', expectedOutput: '25' },
      { input: '5\n1 2 4 3 1', expectedOutput: '4' },
    ],
  },
  {
    title: 'Sorted Pair Target',
    slug: 'sorted-pair-target',
    difficulty: 'Medium',
    tags: ['Arrays', 'Two Pointers', 'Binary Search'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 62.1,
    statement: `Given a **1-indexed** non-decreasing sorted array \`nums\` of length \`n\` and an integer \`target\`, find two indices \`1 <= i < j <= n\` such that \`nums[i] + nums[j] == target\`. Exactly one solution exists.

### Input Format
- First line: two space-separated integers \`n\` and \`target\`
- Second line: \`n\` sorted integers

### Output Format
- Two 1-indexed integers \`i j\``,
    constraints: '- `2 <= n <= 10^5`\n- `-10^9 <= nums[i], target <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'target', comment: 'Print 1-based indices i j' }),
    sampleTests: [
      { input: '4 9\n2 7 11 15', expectedOutput: '1 2', explanation: '2 + 7 = 9 at 1-based indices 1 and 2.' },
      { input: '3 6\n2 3 4', expectedOutput: '1 3', explanation: '2 + 4 = 6.' },
    ],
    hiddenTests: [
      { input: '2 -1\n-1 0', expectedOutput: '1 2' },
      { input: '5 10\n1 2 3 8 11', expectedOutput: '2 4' },
      { input: '4 0\n-5 -2 2 10', expectedOutput: '2 3' },
      { input: '6 14\n1 3 5 6 8 12', expectedOutput: '4 5' },
      { input: '3 100\n10 50 50', expectedOutput: '2 3' },
    ],
  },
  {
    title: 'Zero Sum Triplets Count',
    slug: 'zero-sum-triplets-count',
    difficulty: 'Medium',
    tags: ['Arrays', 'Two Pointers'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 35.8,
    statement: `Given an integer array \`nums\` of length \`n\`, count how many **unique** value triplets \`(a, b, c)\` exist from distinct indices \`i != j != k\` such that \`a + b + c == 0\`.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- Single integer: number of unique zero-sum triplets`,
    constraints: '- `3 <= n <= 3000`\n- `-10^5 <= nums[i] <= 10^5`',
    starterCode: arrayIntStarter({ comment: 'Count unique zero-sum triplets' }),
    sampleTests: [
      { input: '6\n-1 0 1 2 -1 -4', expectedOutput: '2', explanation: 'Unique triplets: [-1,-1,2] and [-1,0,1].' },
      { input: '3\n0 1 1', expectedOutput: '0', explanation: 'No triplet sums to 0.' },
    ],
    hiddenTests: [
      { input: '3\n0 0 0', expectedOutput: '1' },
      { input: '5\n0 0 0 0 0', expectedOutput: '1' },
      { input: '6\n-2 0 1 1 2 -1', expectedOutput: '3' },
      { input: '4\n1 2 3 4', expectedOutput: '0' },
      { input: '6\n-3 -2 -1 0 1 2', expectedOutput: '3' },
    ],
  },
  {
    title: 'Trap Rainwater Volume',
    slug: 'trap-rainwater-volume',
    difficulty: 'Hard',
    tags: ['Arrays', 'Two Pointers', 'Stacks'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 63.4,
    statement: `Given \`n\` non-negative integers representing an elevation map where the width of each bar is \`1\`, compute how much water it can trap after raining.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated non-negative integers

### Output Format
- Single integer: total trapped rainwater`,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= height[i] <= 10^5`',
    starterCode: arrayIntStarter({ comment: 'Compute trapped rainwater' }),
    sampleTests: [
      { input: '12\n0 1 0 2 1 0 1 3 2 1 2 1', expectedOutput: '6', explanation: '6 units of water are trapped.' },
      { input: '6\n4 2 0 3 2 5', expectedOutput: '9', explanation: '9 units of water trapped.' },
    ],
    hiddenTests: [
      { input: '1\n5', expectedOutput: '0' },
      { input: '4\n1 2 3 4', expectedOutput: '0' },
      { input: '4\n4 3 2 1', expectedOutput: '0' },
      { input: '3\n3 0 3', expectedOutput: '3' },
      { input: '5\n5 1 2 1 5', expectedOutput: '11' },
    ],
  },
  {
    title: 'Fixed Window Max Sum',
    slug: 'fixed-window-max-sum',
    difficulty: 'Easy',
    tags: ['Arrays', 'Sliding Window'],
    sourceTrack: 'GeeksforGeeks Track',
    acceptanceRate: 69.5,
    statement: `Given an integer array \`nums\` of length \`n\` and an integer \`k\`, find the maximum sum among all contiguous subarrays of exact length \`k\`.

### Input Format
- First line: two space-separated integers \`n\` and \`k\`
- Second line: \`n\` space-separated integers

### Output Format
- Single integer: maximum sum of length-\`k\` window`,
    constraints: '- `1 <= k <= n <= 10^5`\n- `-10^6 <= nums[i] <= 10^6`',
    starterCode: arrayTargetStarter({ targetVar: 'k', comment: 'Sliding window max sum of size k' }),
    sampleTests: [
      { input: '4 2\n100 200 300 400', expectedOutput: '700', explanation: 'Window [300, 400] sums to 700.' },
      { input: '9 4\n1 4 2 10 23 3 1 0 20', expectedOutput: '39', explanation: 'Window [4, 2, 10, 23] sums to 39.' },
    ],
    hiddenTests: [
      { input: '3 3\n-5 2 8', expectedOutput: '5' },
      { input: '5 1\n-10 -2 -7 -1 -9', expectedOutput: '-1' },
      { input: '6 3\n2 1 5 1 3 2', expectedOutput: '9' },
      { input: '4 2\n-1 -2 -3 -4', expectedOutput: '-3' },
      { input: '5 2\n10 -20 30 -5 12', expectedOutput: '25' },
    ],
  },
  {
    title: 'Next Warmer Forecast',
    slug: 'next-warmer-forecast',
    difficulty: 'Medium',
    tags: ['Stacks', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 66.3,
    statement: `Given an array \`temps\` of \`n\` daily temperatures, for each day \`i\` determine how many days you must wait after day \`i\` to see a strictly warmer temperature. If no warmer day occurs later, output \`0\`.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated integers

### Output Format
- \`n\` space-separated integers representing wait days`,
    constraints: '- `1 <= n <= 10^5`\n- `30 <= temps[i] <= 100`',
    starterCode: arrayIntStarter({ comment: 'Monotonic stack for next greater day' }),
    sampleTests: [
      { input: '8\n73 74 75 71 69 72 76 73', expectedOutput: '1 1 4 2 1 1 0 0', explanation: 'Wait days until next warmer temperature.' },
      { input: '4\n30 40 50 60', expectedOutput: '1 1 1 0', explanation: 'Strictly increasing sequence.' },
    ],
    hiddenTests: [
      { input: '1\n50', expectedOutput: '0' },
      { input: '4\n90 80 70 60', expectedOutput: '0 0 0 0' },
      { input: '4\n50 50 50 51', expectedOutput: '3 2 1 0' },
      { input: '5\n60 55 58 62 59', expectedOutput: '3 1 1 0 0' },
      { input: '3\n40 40 40', expectedOutput: '0 0 0' },
    ],
  },
  {
    title: 'Postfix Expression Evaluator',
    slug: 'postfix-expression-evaluator',
    difficulty: 'Medium',
    tags: ['Stacks', 'Math'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 53.0,
    statement: `Evaluate an arithmetic expression written in Reverse Polish Notation (postfix). Valid operators are \`+\`, \`-\`, \`*\`, \`/\` (integer division truncating toward zero).

### Input Format
- First line: integer \`n\` (number of tokens)
- Second line: \`n\` space-separated tokens (integers or operators)

### Output Format
- Single integer result`,
    constraints: '- `1 <= n <= 10^4`\n- Expression is valid and division by zero never occurs',
    starterCode: genericTokenStarter({ comment: 'Evaluate postfix expression from tokens[1..n]' }),
    sampleTests: [
      { input: '5\n2 1 + 3 *', expectedOutput: '9', explanation: '((2 + 1) * 3) = 9.' },
      { input: '5\n4 13 5 / +', expectedOutput: '6', explanation: '(4 + (13 / 5)) = 6.' },
    ],
    hiddenTests: [
      { input: '1\n42', expectedOutput: '42' },
      { input: '5\n10 6 -3 / +', expectedOutput: '8' },
      { input: '9\n5 1 2 + 4 * + 3 -', expectedOutput: '14' },
      { input: '5\n-7 3 / 2 *', expectedOutput: '-4' },
      { input: '13\n10 6 9 3 + -11 * / * 17 + 5 +', expectedOutput: '22' },
    ],
  },
  {
    title: 'Histogram Max Rectangle',
    slug: 'histogram-max-rectangle',
    difficulty: 'Hard',
    tags: ['Stacks', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 45.7,
    statement: `Given \`n\` non-negative integers representing bar heights of width \`1\` in a histogram, find the area of the largest rectangle inside the histogram.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` space-separated heights

### Output Format
- Single integer: largest rectangular area`,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= h[i] <= 10^4`',
    starterCode: arrayIntStarter({ comment: 'Monotonic stack largest rectangle' }),
    sampleTests: [
      { input: '6\n2 1 5 6 2 3', expectedOutput: '10', explanation: 'Bars 5 and 6 form a 2 * 5 = 10 rectangle.' },
      { input: '2\n2 4', expectedOutput: '4', explanation: 'Single bar of height 4 has area 4.' },
    ],
    hiddenTests: [
      { input: '1\n9', expectedOutput: '9' },
      { input: '4\n0 0 0 0', expectedOutput: '0' },
      { input: '5\n1 2 3 4 5', expectedOutput: '9' },
      { input: '5\n5 4 3 2 1', expectedOutput: '9' },
      { input: '5\n3 3 3 3 3', expectedOutput: '15' },
    ],
  },
  {
    title: 'Binary Search Locator',
    slug: 'binary-search-locator',
    difficulty: 'Easy',
    tags: ['Binary Search', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 58.9,
    statement: `Given a strictly increasing sorted array \`nums\` of \`n\` integers and an integer \`target\`, return the 0-based index of \`target\`, or \`-1\` if not present. Run in \`O(log n)\` time.

### Input Format
- First line: two space-separated integers \`n\` and \`target\`
- Second line: \`n\` sorted integers

### Output Format
- 0-based index or \`-1\``,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i], target <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'target', comment: 'Binary search for target' }),
    sampleTests: [
      { input: '6 9\n-1 0 3 5 9 12', expectedOutput: '4', explanation: '9 is at index 4.' },
      { input: '6 2\n-1 0 3 5 9 12', expectedOutput: '-1', explanation: '2 does not exist.' },
    ],
    hiddenTests: [
      { input: '1 5\n5', expectedOutput: '0' },
      { input: '1 4\n5', expectedOutput: '-1' },
      { input: '5 1\n1 3 5 7 9', expectedOutput: '0' },
      { input: '5 9\n1 3 5 7 9', expectedOutput: '4' },
      { input: '4 6\n2 4 8 10', expectedOutput: '-1' },
    ],
  },
  {
    title: 'Rotated Array Pivot Lookup',
    slug: 'rotated-array-pivot-lookup',
    difficulty: 'Medium',
    tags: ['Binary Search', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 41.8,
    statement: `An ascending array of \`n\` distinct integers was rotated at an unknown pivot. Given the rotated array and \`target\`, return its 0-based index or \`-1\` in \`O(log n)\` time.

### Input Format
- First line: two space-separated integers \`n\` and \`target\`
- Second line: \`n\` distinct integers

### Output Format
- 0-based index of \`target\` or \`-1\``,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i], target <= 10^9`',
    starterCode: arrayTargetStarter({ targetVar: 'target', comment: 'Modified binary search on rotated array' }),
    sampleTests: [
      { input: '7 0\n4 5 6 7 0 1 2', expectedOutput: '4', explanation: '0 appears at index 4.' },
      { input: '7 3\n4 5 6 7 0 1 2', expectedOutput: '-1', explanation: '3 is absent.' },
    ],
    hiddenTests: [
      { input: '1 0\n1', expectedOutput: '-1' },
      { input: '1 1\n1', expectedOutput: '0' },
      { input: '5 5\n1 2 3 4 5', expectedOutput: '4' },
      { input: '5 2\n3 4 5 1 2', expectedOutput: '4' },
      { input: '6 4\n4 5 6 1 2 3', expectedOutput: '0' },
    ],
  },
  {
    title: 'Rotated Minimum Finder',
    slug: 'rotated-minimum-finder',
    difficulty: 'Medium',
    tags: ['Binary Search', 'Arrays'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 51.6,
    statement: `A sorted array of \`n\` unique elements was rotated right between \`1\` and \`n\` times. Find and print the minimum element in \`O(log n)\` time.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` distinct integers

### Output Format
- Single integer: minimum value in the array`,
    constraints: '- `1 <= n <= 10^5`\n- `-10^9 <= nums[i] <= 10^9`',
    starterCode: arrayIntStarter({ comment: 'Find minimum in rotated sorted array' }),
    sampleTests: [
      { input: '5\n3 4 5 1 2', expectedOutput: '1', explanation: 'Smallest value is 1.' },
      { input: '7\n4 5 6 7 0 1 2', expectedOutput: '0', explanation: 'Smallest value is 0.' },
    ],
    hiddenTests: [
      { input: '1\n11', expectedOutput: '11' },
      { input: '4\n11 13 15 17', expectedOutput: '11' },
      { input: '2\n2 1', expectedOutput: '1' },
      { input: '5\n5 1 2 3 4', expectedOutput: '1' },
      { input: '6\n-3 -1 0 -10 -7 -5', expectedOutput: '-10' },
    ],
  },
  {
    title: 'Jump Reachability Check',
    slug: 'jump-reachability-check',
    difficulty: 'Medium',
    tags: ['Greedy', 'Arrays', 'DP'],
    sourceTrack: 'LeetCode Track',
    acceptanceRate: 38.9,
    statement: `You are given an array \`nums\` of \`n\` non-negative integers where \`nums[i]\` is your maximum jump length from index \`i\`. Starting at index \`0\`, determine whether you can reach the last index \`n - 1\`.

### Input Format
- First line: integer \`n\`
- Second line: \`n\` non-negative integers

### Output Format
- Print \`YES\` if reachable, otherwise \`NO\``,
    constraints: '- `1 <= n <= 10^5`\n- `0 <= nums[i] <= 10^5`',
    starterCode: arrayIntStarter({ comment: 'Greedy max-reach check' }),
    sampleTests: [
      { input: '5\n2 3 1 1 4', expectedOutput: 'YES', explanation: 'Jump 0->1->4 reaches end.' },
      { input: '5\n3 2 1 0 4', expectedOutput: 'NO', explanation: 'Index 3 always traps at 0.' },
    ],
    hiddenTests: [
      { input: '1\n0', expectedOutput: 'YES' },
      { input: '2\n0 1', expectedOutput: 'NO' },
      { input: '4\n1 1 1 0', expectedOutput: 'YES' },
      { input: '4\n2 0 0 1', expectedOutput: 'NO' },
      { input: '6\n5 0 0 0 0 0', expectedOutput: 'YES' },
    ],
  },
];
