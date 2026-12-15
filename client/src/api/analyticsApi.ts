import apiClient from './client';

export const analyticsApi = {
  recordVisit: async (visitorId: string) => {
    const { data } = await apiClient.post('/analytics/visit', { visitorId });
    return data;
  },
  getSummary: async () => {
    const { data } = await apiClient.get('/analytics/summary');
    return data;
  },
};
