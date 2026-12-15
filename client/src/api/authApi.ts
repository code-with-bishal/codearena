import apiClient from './client';
import type { UserPublic } from '../../../shared/types';

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

export const authApi = {
  register: async (payload: {
    name: string;
    email: string;
    password: string;
    turnstileToken?: string;
  }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
    return data;
  },
  login: async (payload: {
    email: string;
    password: string;
    turnstileToken?: string;
  }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
    return data;
  },
  googleLogin: async (payload: {
    idToken: string;
    turnstileToken?: string;
  }): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/google', payload);
    return data;
  },
  me: async (): Promise<{ user: UserPublic }> => {
    const { data } = await apiClient.get<{ user: UserPublic }>('/auth/me');
    return data;
  },
};
