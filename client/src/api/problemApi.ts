import apiClient from './client';
import type { ExternalProblemPublic, HiddenTest, ProblemPublic } from '../../../shared/types';

export type AdminProblem = ProblemPublic & { hiddenTests: HiddenTest[] };

export const problemApi = {
  list: async (params: Record<string, string | boolean | undefined> = {}) => {
    const { data } = await apiClient.get<{ problems: ProblemPublic[] }>('/problems', { params });
    return data;
  },
  listExternal: async (params: Record<string, string | number | undefined> = {}) => {
    const { data } = await apiClient.get<{
      problems: ExternalProblemPublic[];
      total: number;
      page: number;
      totalPages: number;
      platformCounts: Record<string, number>;
    }>('/problems/external', { params });
    return data;
  },
  syncExternal: async (payload: { limit?: number; includeCodeforces?: boolean } = {}) => {
    const { data } = await apiClient.post('/problems/external/sync', payload);
    return data;
  },
  getById: async (id: string) => {
    const { data } = await apiClient.get<{ problem: ProblemPublic }>(`/problems/${id}`);
    return data;
  },
  getAdminById: async (id: string) => {
    const { data } = await apiClient.get<{ problem: AdminProblem }>(`/admin/problems/${id}`);
    return data;
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post<{ problem: ProblemPublic }>('/problems', payload);
    return data;
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put<{ problem: AdminProblem }>(`/problems/${id}`, payload);
    return data;
  },
  remove: async (id: string, hard = false) => {
    const { data } = await apiClient.delete<{ message: string; id: string }>(`/problems/${id}`, {
      params: hard ? { hard: 'true' } : undefined,
    });
    return data;
  },
};
