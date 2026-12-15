import apiClient from './client';

export const leaderboardApi = {
  list: async ({
    page = 1,
    limit = 20,
    search = '',
  }: { page?: number; limit?: number; search?: string } = {}) => {
    const { data } = await apiClient.get('/leaderboard', {
      params: { page, limit, search },
    });
    return data;
  },
};
