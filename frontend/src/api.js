// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import axios from 'axios';
import { API_BASE_URL } from './config/api.js';

const API = axios.create({
    baseURL: API_BASE_URL,
});

// Add Authorization header to every request
API.interceptors.request.use((req) => {
    const token = localStorage.getItem('token');
    
    if (token) {
        req.headers.Authorization = `Bearer ${token}`;
    }
    
    return req;
}, (error) => {
    return Promise.reject(error);
});

export default API;