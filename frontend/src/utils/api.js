import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({ baseURL: `${API_URL}/api` });

export const getStats = () => api.get('/stats').then(r => r.data);
export const getPosts = (platform) => api.get('/posts', { params: platform ? { platform } : {} }).then(r => r.data);
export const analyzePost = (data) => api.post('/analyze', data).then(r => r.data);
export const getPlaybook = (platform) => api.get(`/playbook/${platform}`).then(r => r.data);
export const createPost = (data) => api.post('/posts', data).then(r => r.data);
export const getObservability = () => api.get('/observability').then(r => r.data);

export default api;
