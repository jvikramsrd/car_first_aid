import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import AuthCard from '../components/AuthCard';
import { API_URL, getErrorMessage } from '../config/api';

const ForgotPassword = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || '');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axios.post(`${API_URL}/auth/forgot-password`, { email });
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not send the email. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const backToLogin = (
    <p className="text-center text-sm">
      <Link to="/login" className="link">Back to sign in</Link>
    </p>
  );

  if (sent) {
    return (
      <AuthCard title="Check your email">
        <div role="status" className="space-y-4 text-center body-text">
          <p>
            If there is an account for <strong className="break-words">{email}</strong>, we have sent it a link for
            choosing a new password. The link works for one hour.
          </p>
          <p className="text-sm">Nothing there after a few minutes? Check your spam folder.</p>
        </div>
        {backToLogin}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email address and we will send you a link for choosing a new one."
      error={error}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="email" className="block text-sm font-medium body-text">Email address</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field mt-1"
            placeholder="Enter your email"
          />
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary w-full">
          {loading ? 'Sending...' : 'Send Link'}
        </button>
      </form>
      {backToLogin}
    </AuthCard>
  );
};

export default ForgotPassword;
