import apiClient from './client';
import type { Judge0TestResult, Language, Verdict } from '../../../shared/types';

export interface RunResultPayload {
  verdict: Verdict;
  testsPassed: number;
  totalTests: number;
  runtimeMs: number;
  memoryKb: number;
  results: Judge0TestResult[];
}

export interface SubmitResultPayload {
  submission: {
    id: string;
    _id: string;
    verdict: Verdict;
    testsPassed: number;
    totalTests: number;
    runtimeMs: number;
    memoryKb: number;
    createdAt: string;
  };
}

export const submissionApi = {
  runSample: async ({
    matchId,
    language,
    code,
  }: {
    matchId: string;
    language: Language;
    code: string;
  }): Promise<RunResultPayload> => {
    const { data } = await apiClient.post<RunResultPayload>('/submissions/run', {
      matchId,
      language,
      code,
    });
    return data;
  },
  submit: async ({
    matchId,
    language,
    code,
  }: {
    matchId: string;
    language: Language;
    code: string;
  }): Promise<SubmitResultPayload> => {
    const { data } = await apiClient.post<SubmitResultPayload>('/submissions', {
      matchId,
      language,
      code,
    });
    return data;
  },
  runPracticeSample: async ({
    problemId,
    language,
    code,
  }: {
    problemId: string;
    language: Language;
    code: string;
  }): Promise<RunResultPayload> => {
    const { data } = await apiClient.post<RunResultPayload>('/submissions/practice/run', {
      problemId,
      language,
      code,
    });
    return data;
  },
  submitPractice: async ({
    problemId,
    language,
    code,
  }: {
    problemId: string;
    language: Language;
    code: string;
  }): Promise<SubmitResultPayload> => {
    const { data } = await apiClient.post<SubmitResultPayload>('/submissions/practice', {
      problemId,
      language,
      code,
    });
    return data;
  },
};
