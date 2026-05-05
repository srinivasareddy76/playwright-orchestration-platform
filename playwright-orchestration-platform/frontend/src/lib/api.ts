
import axios, { AxiosInstance, AxiosResponse } from 'axios';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    roles: string[];
  };
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  isActive: boolean;
  settings: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  applications?: any[];
  testSuites?: any[];
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  tags?: string[];
}

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Try to refresh token
          const refreshToken = localStorage.getItem('refresh_token');
          if (refreshToken) {
            try {
              const response = await this.refreshToken(refreshToken);
              localStorage.setItem('access_token', response.data.access_token);
              localStorage.setItem('refresh_token', response.data.refresh_token);
              
              // Retry original request
              error.config.headers.Authorization = `Bearer ${response.data.access_token}`;
              return this.client.request(error.config);
            } catch (refreshError) {
              // Refresh failed, redirect to login
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
              window.location.href = '/login';
            }
          } else {
            // No refresh token, redirect to login
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(credentials: LoginRequest): Promise<AxiosResponse<LoginResponse>> {
    return this.client.post('/auth/login', credentials);
  }

  async refreshToken(refreshToken: string): Promise<AxiosResponse<LoginResponse>> {
    return this.client.post('/auth/refresh', { refresh_token: refreshToken });
  }

  async logout(): Promise<AxiosResponse<void>> {
    return this.client.post('/auth/logout');
  }

  // Projects endpoints
  async getProjects(page = 1, limit = 10): Promise<AxiosResponse<{ projects: Project[]; total: number }>> {
    return this.client.get(`/projects?page=${page}&limit=${limit}`);
  }

  async getProject(id: string): Promise<AxiosResponse<Project>> {
    return this.client.get(`/projects/${id}`);
  }

  async createProject(project: CreateProjectRequest): Promise<AxiosResponse<Project>> {
    return this.client.post('/projects', project);
  }

  async updateProject(id: string, project: Partial<CreateProjectRequest>): Promise<AxiosResponse<Project>> {
    return this.client.put(`/projects/${id}`, project);
  }

  async deleteProject(id: string): Promise<AxiosResponse<void>> {
    return this.client.delete(`/projects/${id}`);
  }

  async getProjectStats(id: string): Promise<AxiosResponse<{
    totalApplications: number;
    totalEnvironments: number;
    totalTestSuites: number;
    totalTestCases: number;
    totalExecutions: number;
    recentExecutions: any[];
  }>> {
    return this.client.get(`/projects/${id}/stats`);
  }
}

export const apiClient = new ApiClient();

