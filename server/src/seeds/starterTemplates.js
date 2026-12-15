/**
 * Reusable multi-language stdin/stdout starter templates for runnable Judge0 problems.
 * Each helper returns `{ cpp, java, python, javascript }` tailored to the input signature.
 */

export function arrayIntStarter({ comment = 'Print answer' } = {}) {
  return {
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String line = br.readLine();
        if (line == null || line.trim().isEmpty()) return;
        int n = Integer.parseInt(line.trim());
        long[] nums = new long[n];
        StringTokenizer st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) {
            while (!st.hasMoreTokens()) st = new StringTokenizer(br.readLine());
            nums[i] = Long.parseLong(st.nextToken());
        }
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    nums = list(map(int, tokens[1:1 + n]))
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const nums = tokens.slice(1, 1 + n).map(Number);
  // ${comment}
}

solve();
`,
  };
}

export function arrayTargetStarter({ targetVar = 'k', comment = 'Print answer' } = {}) {
  return {
    cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long ${targetVar};
    if (!(cin >> n >> ${targetVar})) return 0;
    vector<long long> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringTokenizer st = new StringTokenizer(br.readLine());
        int n = Integer.parseInt(st.nextToken());
        long ${targetVar} = Long.parseLong(st.nextToken());
        long[] nums = new long[n];
        st = new StringTokenizer(br.readLine());
        for (int i = 0; i < n; i++) {
            while (!st.hasMoreTokens()) st = new StringTokenizer(br.readLine());
            nums[i] = Long.parseLong(st.nextToken());
        }
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    n = int(tokens[0])
    ${targetVar} = int(tokens[1])
    nums = list(map(int, tokens[2:2 + n]))
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  const n = Number(tokens[0]);
  const ${targetVar} = Number(tokens[1]);
  const nums = tokens.slice(2, 2 + n).map(Number);
  // ${comment}
}

solve();
`,
  };
}

export function stringStarter({ comment = 'Print answer' } = {}) {
  return {
    cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    if (!getline(cin, s)) return 0;
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String s = br.readLine();
        if (s == null) return;
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    s = sys.stdin.read().rstrip("\\r\\n")
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const s = fs.readFileSync(0, 'utf8').replace(/\\r?\\n$/, '');
  // ${comment}
}

solve();
`,
  };
}

export function twoStringsStarter({ comment = 'Print answer' } = {}) {
  return {
    cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string a, b;
    if (!(cin >> a >> b)) return 0;
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        String a = br.readLine().trim();
        String b = br.readLine().trim();
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    lines = sys.stdin.read().splitlines()
    if len(lines) < 2:
        return
    a, b = lines[0].strip(), lines[1].strip()
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const lines = fs.readFileSync(0, 'utf8').trim().split(/\\r?\\n/);
  if (lines.length < 2) return;
  const a = lines[0].trim();
  const b = lines[1].trim();
  // ${comment}
}

solve();
`,
  };
}

export function singleNumberStarter({ varName = 'n', comment = 'Print answer' } = {}) {
  return {
    cpp: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long ${varName};
    if (!(cin >> ${varName})) return 0;
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        long ${varName} = Long.parseLong(br.readLine().trim());
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    data = sys.stdin.read().strip().split()
    if not data:
        return
    ${varName} = int(data[0])
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const data = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!data[0]) return;
  const ${varName} = Number(data[0]);
  // ${comment}
}

solve();
`,
  };
}

export function genericTokenStarter({ comment = 'Read tokens from stdin and print output' } = {}) {
  return {
    cpp: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // ${comment}
    return 0;
}`,
    java: `import java.io.*;
import java.util.*;

public class Main {
    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // ${comment}
    }
}`,
    python: `import sys

def solve():
    tokens = sys.stdin.read().strip().split()
    if not tokens:
        return
    # ${comment}

if __name__ == "__main__":
    solve()
`,
    javascript: `const fs = require('fs');

function solve() {
  const tokens = fs.readFileSync(0, 'utf8').trim().split(/\\s+/);
  if (!tokens[0]) return;
  // ${comment}
}

solve();
`,
  };
}
