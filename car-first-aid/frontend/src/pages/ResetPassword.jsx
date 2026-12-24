import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import AuthCard from '../components/AuthCard';
import PasswordField from '../components/PasswordField';
import { API_URL, getErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';

const ResetPassword = () => {
  // The emailed link carries its token after the #
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [passwords, setPasswords] = useState({ password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = ({ target }) => {
    setPasswords({ ...passwords, [target.name]: target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (passwords.password !== passwords.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_URL}/auth/reset-password`, { token, password: passwords.password });
      // Otherwise the login page would send a logged-in visitor away.
      if (user) await logout();
      toast.success('Your password has been changed. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not change your password. Please try again.'));
      setLoading(false);
    }
  };

  const newLink = (
    <p className="text-center text-sm">
      <Link to="/forgot-password" className="link">Request a new link</Link>
    </p>
  );

  if (!token) {
    return (
      <AuthCard title="Choose a new password" error="This link is incomplete. Please open the full link from the email.">
        {newLink}
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle="You will be logged out on all your devices." error={error}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <PasswordField
          id="password"
          label="New password"
          hint="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          value={passwords.password}
          onChange={handleChange}
        />
        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          minLength={8}
          value={passwords.confirmPassword}
          onChange={handleChange}
        />
        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Saving...' : 'Change Password'}
        </button>
      </form>
      {error && newLink}
    </AuthCard>
  );
};

export default ResetPassword;
