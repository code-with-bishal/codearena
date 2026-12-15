import type { Language } from '../../../shared/types';

export const LANGUAGE_OPTIONS: Array<{ id: Language; label: string; monacoId: string }> = [
  { id: 'javascript', label: 'JavaScript (Node)', monacoId: 'javascript' },
  { id: 'python', label: 'Python 3', monacoId: 'python' },
  { id: 'cpp', label: 'C++ (GCC)', monacoId: 'cpp' },
  { id: 'java', label: 'Java (JDK)', monacoId: 'java' },
];

export const DEFAULT_STARTER_CODE: Record<Language, string> = {
  javascript: `const fs = require('fs');\n\nfunction solve() {\n  const input = fs.readFileSync(0, 'utf8').trim();\n  // Write your solution here\n}\n\nsolve();\n`,
  python: `import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    # Write your solution here\n\nif __name__ == "__main__":\n    solve()\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Write your solution here\n    return 0;\n}\n`,
  java: `import java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws Exception {\n        // Write your solution here\n    }\n}\n`,
};

export function getMonacoLanguage(lang: string): string {
  return LANGUAGE_OPTIONS.find((opt) => opt.id === lang)?.monacoId || 'javascript';
}
