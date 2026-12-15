import axios, { type AxiosInstance } from 'axios';
import { spawnSync } from 'child_process';
import { env } from '../config/env.js';
import { getJudge0LanguageId } from '../config/languages.js';
import { AppError } from '../middleware/errorHandler.js';
import type {
  Judge0ExecutionSummary,
  Judge0TestResult,
  Language,
  Verdict,
} from '../../../shared/types.js';

export interface ExecutableTestCase {
  input: string;
  expectedOutput: string;
}

interface Judge0BatchItem {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  status?: { id?: number };
  time?: string | null;
  memory?: number | null;
}

export function encodeBase64(text: unknown): string {
  return Buffer.from(String(text ?? ''), 'utf8').toString('base64');
}

export function decodeBase64(b64: string | null | undefined): string {
  if (!b64) return '';
  return Buffer.from(String(b64), 'base64').toString('utf8');
}

export function normalizeOutput(output: unknown): string {
  return String(output ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trimEnd();
}

export function mapJudge0Status(statusId: number | undefined): Verdict {
  switch (statusId) {
    case 1:
    case 2:
      return 'Pending';
    case 3:
      return 'Accepted';
    case 4:
      return 'Wrong Answer';
    case 5:
      return 'Time Limit Exceeded';
    case 6:
      return 'Compilation Error';
    default:
      return 'Runtime Error';
  }
}

function summarizeOverallVerdict(results: Judge0TestResult[]): Verdict {
  if (results.length === 0) return 'Accepted';
  if (results.every((r) => r.verdict === 'Accepted')) return 'Accepted';

  const priority: Verdict[] = [
    'Compilation Error',
    'Runtime Error',
    'Time Limit Exceeded',
    'Wrong Answer',
  ];
  for (const verdict of priority) {
    if (results.some((r) => r.verdict === verdict)) {
      return verdict;
    }
  }
  return 'Wrong Answer';
}

function runMockExecution({
  code,
  language,
  testCases,
  timeLimitSec = 2,
}: {
  code: string;
  language: Language;
  testCases: ExecutableTestCase[];
  timeLimitSec?: number;
}): Judge0ExecutionSummary {
  const src = String(code || '');

  if (src.includes('MOCK_CE')) {
    const results: Judge0TestResult[] = testCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      stdout: '',
      stderr: 'error: simulated compilation failure',
      verdict: 'Compilation Error',
      runtimeMs: 0,
      memoryKb: 0,
    }));
    return {
      overallVerdict: 'Compilation Error',
      testsPassed: 0,
      totalTests: testCases.length,
      runtimeMs: 0,
      memoryKb: 0,
      results,
    };
  }

  if (src.includes('MOCK_TLE')) {
    const results: Judge0TestResult[] = testCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      stdout: '',
      stderr: 'Time limit exceeded',
      verdict: 'Time Limit Exceeded',
      runtimeMs: Math.round(timeLimitSec * 1000),
      memoryKb: 12800,
    }));
    return {
      overallVerdict: 'Time Limit Exceeded',
      testsPassed: 0,
      totalTests: testCases.length,
      runtimeMs: Math.round(timeLimitSec * 1000),
      memoryKb: 12800,
      results,
    };
  }

  if (src.includes('MOCK_RE')) {
    const results: Judge0TestResult[] = testCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      stdout: '',
      stderr: 'RuntimeError: simulated crash',
      verdict: 'Runtime Error',
      runtimeMs: 18,
      memoryKb: 9600,
    }));
    return {
      overallVerdict: 'Runtime Error',
      testsPassed: 0,
      totalTests: testCases.length,
      runtimeMs: 18,
      memoryKb: 9600,
      results,
    };
  }

  const passNMatch = src.match(/MOCK_PASS_N:(\d+)/);
  if (passNMatch) {
    const passCount = Number.parseInt(passNMatch[1], 10);
    const results: Judge0TestResult[] = testCases.map((tc, idx) => {
      const passed = idx < passCount;
      return {
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        stdout: passed ? tc.expectedOutput : 'wrong_output',
        stderr: '',
        verdict: passed ? 'Accepted' : 'Wrong Answer',
        runtimeMs: 14,
        memoryKb: 8400,
      };
    });
    const testsPassed = results.filter((r) => r.verdict === 'Accepted').length;
    return {
      overallVerdict: summarizeOverallVerdict(results),
      testsPassed,
      totalTests: testCases.length,
      runtimeMs: 14,
      memoryKb: 8400,
      results,
    };
  }

  if (src.includes('MOCK_PASS_ALL')) {
    const results: Judge0TestResult[] = testCases.map((tc) => ({
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      stdout: tc.expectedOutput,
      stderr: '',
      verdict: 'Accepted',
      runtimeMs: 12,
      memoryKb: 8200,
    }));
    return {
      overallVerdict: 'Accepted',
      testsPassed: testCases.length,
      totalTests: testCases.length,
      runtimeMs: 12,
      memoryKb: 8200,
      results,
    };
  }

  if (language === 'javascript') {
    const timeoutMs = Math.min(Math.max(Math.round(timeLimitSec * 1000), 500), 5000);
    const results: Judge0TestResult[] = testCases.map((tc) => {
      const started = Date.now();
      const proc = spawnSync(process.execPath, ['-e', src], {
        input: tc.input,
        encoding: 'utf8',
        timeout: timeoutMs,
        maxBuffer: 1024 * 1024,
      });
      const runtimeMs = Math.max(1, Date.now() - started);

      if ((proc.error as NodeJS.ErrnoException | undefined)?.code === 'ETIMEDOUT') {
        return {
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          stdout: proc.stdout || '',
          stderr: 'Time Limit Exceeded',
          verdict: 'Time Limit Exceeded',
          runtimeMs: timeoutMs,
          memoryKb: 18000,
        };
      }

      if (proc.status !== 0) {
        return {
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          stdout: proc.stdout || '',
          stderr: proc.stderr || 'Runtime Error',
          verdict: 'Runtime Error',
          runtimeMs,
          memoryKb: 16000,
        };
      }

      const actual = normalizeOutput(proc.stdout);
      const expected = normalizeOutput(tc.expectedOutput);
      const passed = actual === expected;

      return {
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        stdout: proc.stdout || '',
        stderr: proc.stderr || '',
        verdict: passed ? 'Accepted' : 'Wrong Answer',
        runtimeMs,
        memoryKb: 14500,
      };
    });

    const testsPassed = results.filter((r) => r.verdict === 'Accepted').length;
    const maxRuntime = Math.max(0, ...results.map((r) => r.runtimeMs));
    return {
      overallVerdict: summarizeOverallVerdict(results),
      testsPassed,
      totalTests: testCases.length,
      runtimeMs: maxRuntime,
      memoryKb: 14500,
      results,
    };
  }

  const results: Judge0TestResult[] = testCases.map((tc) => ({
    input: tc.input,
    expectedOutput: tc.expectedOutput,
    stdout: '',
    stderr: '',
    verdict: 'Wrong Answer',
    runtimeMs: 15,
    memoryKb: 9200,
  }));

  return {
    overallVerdict: 'Wrong Answer',
    testsPassed: 0,
    totalTests: testCases.length,
    runtimeMs: 15,
    memoryKb: 9200,
    results,
  };
}

function buildJudge0Client(): AxiosInstance {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
    headers['X-RapidAPI-Host'] = env.JUDGE0_API_HOST;
  }
  return axios.create({
    baseURL: env.JUDGE0_API_URL,
    headers,
    timeout: 10000,
  });
}

async function pollBatchTokens(
  client: AxiosInstance,
  tokens: string[],
  maxWaitMs = 15000
): Promise<Judge0BatchItem[]> {
  const startedAt = Date.now();
  let delayMs = 300;
  const joinedTokens = tokens.join(',');

  while (Date.now() - startedAt < maxWaitMs) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    const { data } = await client.get<{ submissions?: Judge0BatchItem[] }>('/submissions/batch', {
      params: {
        tokens: joinedTokens,
        base64_encoded: 'true',
        fields: 'token,stdout,stderr,compile_output,message,status,time,memory',
      },
    });

    const submissions = data?.submissions || [];
    const allDone =
      submissions.length === tokens.length &&
      submissions.every((item) => item?.status?.id && item.status.id > 2);

    if (allDone) {
      return submissions;
    }

    delayMs = Math.min(Math.round(delayMs * 1.5), 2000);
  }

  throw new AppError('Code execution timed out while waiting for Judge0', 504);
}

export async function executeBatch({
  code,
  language,
  testCases,
  timeLimitSec = 2,
  memoryLimitKb = 256000,
}: {
  code: string;
  language: Language;
  testCases: ExecutableTestCase[];
  timeLimitSec?: number;
  memoryLimitKb?: number;
}): Promise<Judge0ExecutionSummary> {
  const languageId = getJudge0LanguageId(language);
  if (!languageId) {
    throw new AppError(`Unsupported language: ${language}`, 400);
  }
  if (!Array.isArray(testCases) || testCases.length === 0) {
    throw new AppError('No test cases available for execution', 400);
  }

  if (env.JUDGE0_MOCK) {
    return runMockExecution({ code, language, testCases, timeLimitSec });
  }

  if (env.JUDGE0_API_URL.includes('rapidapi') && !env.JUDGE0_API_KEY) {
    throw new AppError(
      'Judge0 RapidAPI key is not configured. Set JUDGE0_API_KEY or set JUDGE0_MOCK=true.',
      503
    );
  }

  const client = buildJudge0Client();
  const submissions = testCases.map((tc) => ({
    language_id: languageId,
    source_code: encodeBase64(code),
    stdin: encodeBase64(tc.input),
    expected_output: encodeBase64(tc.expectedOutput),
    cpu_time_limit: timeLimitSec,
    memory_limit: memoryLimitKb,
  }));

  const submitRes = await client.post<Judge0BatchItem[]>(
    '/submissions/batch',
    { submissions },
    { params: { base64_encoded: 'true' } }
  );

  const tokens = (submitRes.data || []).map((item) => item.token).filter((t): t is string => Boolean(t));
  if (tokens.length !== testCases.length) {
    throw new AppError('Judge0 did not return tokens for all test cases', 502);
  }

  const rawResults = await pollBatchTokens(client, tokens, 15000);

  const results: Judge0TestResult[] = rawResults.map((item, idx) => {
    const tc = testCases[idx];
    const stdout = decodeBase64(item.stdout);
    const stderr =
      decodeBase64(item.stderr) ||
      decodeBase64(item.compile_output) ||
      decodeBase64(item.message);
    let verdict = mapJudge0Status(item.status?.id);

    if (verdict === 'Accepted' || verdict === 'Wrong Answer') {
      verdict =
        normalizeOutput(stdout) === normalizeOutput(tc.expectedOutput)
          ? 'Accepted'
          : 'Wrong Answer';
    }

    const runtimeMs = item.time ? Math.round(Number.parseFloat(item.time) * 1000) : 0;
    const memoryKb = item.memory ? Number(item.memory) : 0;

    return {
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      stdout,
      stderr,
      verdict,
      runtimeMs,
      memoryKb,
    };
  });

  const testsPassed = results.filter((r) => r.verdict === 'Accepted').length;
  const maxRuntime = Math.max(0, ...results.map((r) => r.runtimeMs));
  const maxMemory = Math.max(0, ...results.map((r) => r.memoryKb));

  return {
    overallVerdict: summarizeOverallVerdict(results),
    testsPassed,
    totalTests: testCases.length,
    runtimeMs: maxRuntime,
    memoryKb: maxMemory,
    results,
  };
}
