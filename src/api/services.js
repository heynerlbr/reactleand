import axios from 'axios';
import { API_BASE } from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Interceptor para añadir el token automáticamente a todas las peticiones
api.interceptors.request.use(
    async (config) => {
        const token = await AsyncStorage.getItem('userToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export const authService = {
    login: async (email, password) => {
        try {
            const response = await api.post('/LoginMovil', { email, password });
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    register: async (name, email, password) => {
        try {
            const response = await api.post('/RegisterMovil', {
                name,
                email,
                password,
                password_confirmation: password
            });
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    getProfile: async () => {
        try {
            const response = await api.post('/ProfileMovil');
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    }
};

export const loanService = {
    getStats: async () => {
        try {
            const response = await api.get('/loans/stats');
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    calculate: async (params) => {
        try {
            const response = await api.post('/loans/calculate', params);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    requestLoan: async (data) => {
        try {
            const response = await api.post('/loans/request', data);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    getMyLoans: async () => {
        try {
            const response = await api.get('/loans/my');
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    getPendingLoans: async () => {
        try {
            const response = await api.get('/loans/pending');
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    getAllLoans: async () => {
        try {
            const response = await api.get('/loans/all');
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    approveLoan: async (id) => {
        try {
            const response = await api.post(`/loans/${id}/approve`);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    rejectLoan: async (id) => {
        try {
            const response = await api.post(`/loans/${id}/reject`);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    payInstallment: async (id) => {
        try {
            const response = await api.post(`/loans/${id}/pay-installment`);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    },
    payFull: async (id) => {
        try {
            const response = await api.post(`/loans/${id}/pay-full`);
            return response.data;
        } catch (error) {
            throw error.response ? error.response.data : error;
        }
    }
};

export default api;
