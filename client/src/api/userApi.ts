import apiClient from './client';

export const userApi = {
  getMatches: async (userId: string, { page = 1, limit = 10 }: { page?: number; limit?: number } = {}) => {
    const { data } = await apiClient.get(`/users/${userId}/matches`, {
      params: { page, limit },
    });
    return data;
  },
  getStats: async (userId: string) => {
    const { data } = await apiClient.get(`/users/${userId}/stats`);
    return data;
  },
};
