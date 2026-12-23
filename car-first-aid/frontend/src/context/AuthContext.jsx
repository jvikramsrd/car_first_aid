import { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { API_URL, getErrorMessage } from '../config/api';

const AuthContext = createContext(null);

// Custom hook for using auth context
function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Auth Provider Component
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }
    return storedToken;
  });

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const response = await axios.get(`${API_URL}/auth/profile`);
          setUser(response.data.data);
        } catch (err) {
          // Keep the token through outages; drop it only when it is rejected.
          if (err.response?.status === 401) logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token]);

  // Resolves to null on success, or to an error message to display.
  const authenticate = async (path, payload, fallbackMessage) => {
    try {
      const { data } = await axios.post(`${API_URL}/auth/${path}`, payload);
      localStorage.setItem('token', data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data.data);
      setToken(data.token);
      return null;
    } catch (err) {
      return getErrorMessage(err, fallbackMessage);
    }
  };

  const login = (credentials) =>
    authenticate('login', credentials, 'Login failed. Please try again.');

  const register = (userData) =>
    authenticate('register', userData, 'Registration failed. Please try again.');

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export { AuthProvider, useAuth };
