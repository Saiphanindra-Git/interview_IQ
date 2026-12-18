import axios from 'axios';

// Base URL configurable via Vite environment variables
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'ngrok-skip-browser-warning': 'true',
  },
  timeout: 60000,
});

// Session Auth Helper (Stores credentials in sessionStorage for current session)
export const authService = {
  setCredentials(email, password) {
    const token = btoa(`${email}:${password}`);
    sessionStorage.setItem('auth_token', token);
    sessionStorage.setItem('auth_email', email);
  },

  getAuthHeader() {
    const token = sessionStorage.getItem('auth_token');
    return token ? `Basic ${token}` : null;
  },

  getEmail() {
    return sessionStorage.getItem('auth_email') || '';
  },

  clear() {
    sessionStorage.removeItem('auth_token');
    sessionStorage.removeItem('auth_email');
    sessionStorage.removeItem('user_info');
  },

  isAuthenticated() {
    return !!sessionStorage.getItem('auth_token');
  },

  setUser(user) {
    sessionStorage.setItem('user_info', JSON.stringify(user));
  },

  getUser() {
    const data = sessionStorage.getItem('user_info');
    try {
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }
};

// Axios Request Interceptor to dynamically attach Basic Auth header
api.interceptors.request.use(
  (config) => {
    const authHeader = authService.getAuthHeader();
    if (authHeader && !config.headers.Authorization) {
      config.headers.Authorization = authHeader;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 1. Auth API
export const authAPI = {
  async register({ name, email, password }) {
    const response = await api.post('/api/auth/register', {
      name,
      email,
      password,
    });
    return response.data;
  },

  async login(email, password) {
    const basicToken = btoa(`${email}:${password}`);
    const response = await api.get('/api/auth/me', {
      headers: {
        Authorization: `Basic ${basicToken}`,
      },
    });
    // On success, save session credentials
    authService.setCredentials(email, password);
    authService.setUser(response.data);
    return response.data;
  },

  async getMe() {
    const response = await api.get('/api/auth/me');
    return response.data;
  }
};

// 2. Resume API
export const resumeAPI = {
  async uploadResume(file) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/api/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }
};

// 3. Interview API
export const interviewAPI = {
  async startInterview(type = 'TECHNICAL', difficulty = 'MEDIUM', jobRole = null) {
    const response = await api.post('/api/interviews', null, {
      params: {
        type: type.toUpperCase(),
        difficulty: difficulty.toUpperCase(),
        ...(jobRole ? { jobRole } : {}),
      },
    });
    return response.data;
  },

  async getAllInterviews() {
    const response = await api.get('/api/interviews');
    return response.data;
  },

  async getScore(interviewId) {
    const response = await api.get(`/api/interviews/${interviewId}/score`);
    return response.data;
  },

  async getReport(interviewId) {
    const response = await api.get(`/api/interviews/${interviewId}/report`);
    return response.data;
  }
};

// 4. Questions API
export const questionAPI = {
  async generateQuestions(interviewId, resumeId = null, count = 5, jobRole = null) {
    const response = await api.post('/api/questions/generate', null, {
      params: {
        interviewId,
        ...(resumeId ? { resumeId } : {}),
        count,
        ...(jobRole ? { jobRole } : {}),
      },
    });
    return response.data;
  },

  async getQuestionsByInterview(interviewId) {
    const response = await api.get(`/api/questions/interview/${interviewId}`);
    return response.data;
  },

  async addQuestion({ interviewId, questionText, category, difficulty, questionOrder }) {
    const response = await api.post('/api/questions', null, {
      params: {
        interviewId,
        questionText,
        category,
        difficulty,
        questionOrder,
      },
    });
    return response.data;
  }
};

// 5. Answers API
export const answerAPI = {
  async submitAnswer({ interviewId, questionId, userAnswer, approach }) {
    const response = await api.post('/api/answers', {
      interviewId,
      questionId,
      userAnswer,
      ...(approach ? { approach } : {}),
    });
    return response.data;
  },

  async evaluateAnswer(answerId) {
    const response = await api.post(`/api/answers/evaluate/${answerId}`);
    return response.data;
  }
};

export default api;
export { API_BASE_URL };
