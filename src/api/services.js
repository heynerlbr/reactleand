import axios from 'axios';
import { API_BASE } from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const api = axios.create({
    baseURL: API_BASE,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    timeout: 15000, // 15 segundos de timeout
});

// Interceptor de REQUEST: añade el token automáticamente
api.interceptors.request.use(
    async (config) => {
        try {
            const token = await AsyncStorage.getItem('userToken');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (e) {
            // Si falla el AsyncStorage, continúa sin token
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Interceptor de RESPONSE: normaliza todos los errores
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            // El servidor respondió con un código de error (4xx, 5xx)
            const serverMsg = error.response.data?.msg ||
                error.response.data?.message ||
                `Error del servidor (${error.response.status})`;
            return Promise.reject({ msg: serverMsg, status: error.response.status });
        } else if (error.request) {
            // La petición se hizo pero no llegó respuesta (timeout, sin internet, CORS)
            return Promise.reject({
                msg: 'No se pudo contactar el servidor. Verifica tu conexión a internet.'
            });
        } else {
            // Error al configurar la petición
            return Promise.reject({ msg: error.message || 'Error inesperado.' });
        }
    }
);

export const authService = {
    login: async (email, password) => {
        const response = await api.post('/LoginMovil', { email, password });
        return response.data;
    },
    register: async (name, email, password) => {
        const response = await api.post('/RegisterMovil', {
            name,
            email,
            password,
            password_confirmation: password
        });
        return response.data;
    },
    getProfile: async () => {
        const response = await api.post('/ProfileMovil');
        return response.data;
    }
};

export const loanService = {
    getStats: async () => {
        const response = await api.get('/loans/stats');
        return response.data;
    },
    calculate: async (params) => {
        const response = await api.post('/loans/calculate', params);
        return response.data;
    },
    requestLoan: async (data) => {
        const response = await api.post('/loans/request', data);
        return response.data;
    },
    getMyLoans: async () => {
        const response = await api.get('/loans/my');
        return response.data;
    },
    getPendingLoans: async () => {
        const response = await api.get('/loans/pending');
        return response.data;
    },
    getAllLoans: async (filters = {}) => {
        const params = new URLSearchParams();
        if (filters.status) params.append('status', filters.status);
        if (filters.search) params.append('search', filters.search);
        const response = await api.get(`/loans/all?${params.toString()}`);
        return response.data;
    },
    getLoanById: async (id) => {
        const response = await api.get(`/loans/${id}`);
        return response.data;
    },
    approveLoan: async (id) => {
        const response = await api.post(`/loans/${id}/approve`);
        return response.data;
    },
    rejectLoan: async (id) => {
        const response = await api.post(`/loans/${id}/reject`);
        return response.data;
    },
    payInstallment: async (id) => {
        const response = await api.post(`/loans/${id}/pay-installment`);
        return response.data;
    },
    payFull: async (id) => {
        const response = await api.post(`/loans/${id}/pay-full`);
        return response.data;
    }
};

export default api;
