import { env } from './env.js';
import type { Language } from '../../../shared/types.js';

export const SUPPORTED_LANGUAGES: Record<Language, { id: number; label: string }> = {
  cpp: {
    id: env.JUDGE0_LANG_CPP,
    label: 'C++ (GCC)',
  },
  java: {
    id: env.JUDGE0_LANG_JAVA,
    label: 'Java (OpenJDK)',
  },
  python: {
    id: env.JUDGE0_LANG_PYTHON,
    label: 'Python 3',
  },
  javascript: {
    id: env.JUDGE0_LANG_JS,
    label: 'JavaScript (Node.js)',
  },
};

export function getJudge0LanguageId(language: string): number | null {
  const entry = SUPPORTED_LANGUAGES[language as Language];
  return entry ? entry.id : null;
}
