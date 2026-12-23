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

// The session itself is in a cookie that scripts cannot read, so the server is
// asked who is logged in.
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Any 401 means that the session is over.
    const interceptor = axios.interceptors.response.use(undefined, (err) => {
      if (err.response?.status === 401) setUser(null);
      return Promise.reject(err);
    });

    axios
      .get(`${API_URL}/auth/session`)
      .then(({ data }) => setUser(data.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));

    return () => axios.interceptors.response.eject(interceptor);
  }, []);

  // These resolve to null on success, or to an error message to display.
  const authenticate = async (path, payload, fallbackMessage) => {
    try {
      const { data } = await axios.post(`${API_URL}/auth/${path}`, payload);
      setUser(data.data);
      return null;
    } catch (err) {
      return getErrorMessage(err, fallbackMessage);
    }
  };

  const login = (credentials) =>
    authenticate('login', credentials, 'Login failed. Please try again.');

  const register = (userData) =>
    authenticate('register', userData, 'Registration failed. Please try again.');

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`);
    } catch (err) {
      // Without a response the cookie is still there, and so is the session.
      if (!err.response) return 'Could not log out. Check your connection and try again.';
    }
    setUser(null);
    return null;
  };

  const deleteAccount = async (password) => {
    try {
      await axios.delete(`${API_URL}/auth/account`, { data: { password } });
      setUser(null);
      return null;
    } catch (err) {
      return getErrorMessage(err, 'Could not delete your account. Please try again.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export { AuthProvider, useAuth };
