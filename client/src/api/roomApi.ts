import apiClient from './client';
import type { MatchStatePayload, RequestedDifficulty } from '../../../shared/types';

export const roomApi = {
  create: async ({
    difficulty = 'Any',
    durationSec = 900,
    problemId,
    externalProblemId,
  }: {
    difficulty?: RequestedDifficulty;
    durationSec?: number | 'auto';
    problemId?: string;
    externalProblemId?: string;
  } = {}): Promise<MatchStatePayload> => {
    const payload: Record<string, unknown> = { difficulty, durationSec };
    if (problemId) payload.problemId = problemId;
    if (externalProblemId) payload.externalProblemId = externalProblemId;
    const { data } = await apiClient.post<MatchStatePayload>('/rooms', payload);
    return data;
  },
  join: async (code: string): Promise<MatchStatePayload> => {
    const { data } = await apiClient.post<MatchStatePayload>(
      `/rooms/${code.trim().toUpperCase()}/join`
    );
    return data;
  },
  getState: async (code: string): Promise<MatchStatePayload> => {
    const { data } = await apiClient.get<MatchStatePayload>(`/rooms/${code.trim().toUpperCase()}`);
    return data;
  },
  saveCfHandle: async (code: string, handle: string): Promise<MatchStatePayload> => {
    const { data } = await apiClient.post<MatchStatePayload>(
      `/rooms/${code.trim().toUpperCase()}/cf-handle`,
      { handle }
    );
    return data;
  },
  verifyCfSubmission: async (
    code: string,
    handle?: string
  ): Promise<{ verified: boolean; verdict: string | null; message: string }> => {
    const { data } = await apiClient.post<{
      verified: boolean;
      verdict: string | null;
      message: string;
    }>(`/rooms/${code.trim().toUpperCase()}/verify-cf`, { handle });
    return data;
  },
};
