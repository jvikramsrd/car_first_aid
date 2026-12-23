import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { FaShieldAlt } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import { API_URL, getErrorMessage } from '../config/api';
import PasswordField from './PasswordField';

const AccountSecurity = () => {
  const { user, deleteAccount } = useAuth();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleChange = ({ target }) => {
    setPasswords({ ...passwords, [target.name]: target.value });
    setPasswordError('');
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await axios.put(`${API_URL}/auth/password`, passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed. Your other devices have been logged out.');
    } catch (err) {
      setPasswordError(getErrorMessage(err, 'Could not change your password. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const handleLogoutOthers = async () => {
    setBusy(true);
    try {
      await axios.post(`${API_URL}/auth/logout-others`);
      toast.success('Your other devices have been logged out.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not log out your other devices. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (e) => {
    e.preventDefault();
    setBusy(true);
    const error = await deleteAccount(deletePassword);
    setBusy(false);
    if (error) {
      setDeleteError(error);
    } else {
      toast.success('Your account has been deleted.');
    }
  };

  return (
    <section className="card p-6 sm:p-8 mt-8">
      <div className="flex items-center gap-4 mb-8">
        <FaShieldAlt className="text-2xl text-blue-400" />
        <h2 className="text-2xl font-bold heading">Security</h2>
      </div>

      <form onSubmit={handleChangePassword} className="space-y-4">
        <h3 className="text-lg font-semibold heading">Change password</h3>
        {/* Lets password managers update the right entry */}
        <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
        {passwordError && <div role="alert" className="alert text-sm">{passwordError}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PasswordField
            id="currentPassword"
            label="Current password"
            autoComplete="current-password"
            value={passwords.currentPassword}
            onChange={handleChange}
          />
          <PasswordField
            id="newPassword"
            label="New password"
            hint="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            value={passwords.newPassword}
            onChange={handleChange}
          />
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <button type="submit" disabled={busy} className="btn btn-primary">
            Change Password
          </button>
          <button type="button" onClick={handleLogoutOthers} disabled={busy} className="btn btn-secondary">
            Log Out Other Devices
          </button>
        </div>
      </form>

      <div className="mt-8 pt-8 border-t border-[#ececec] dark:border-gray-500">
        <h3 className="text-lg font-semibold heading">Delete account</h3>
        <p className="mt-1 mb-4 body-text">
          This permanently removes your account and diagnosis history.
        </p>
        {confirmingDelete ? (
          <form onSubmit={handleDelete} className="space-y-4 max-w-md">
            {deleteError && <div role="alert" className="alert text-sm">{deleteError}</div>}
            <PasswordField
              id="deletePassword"
              label="Enter your password to confirm"
              autoComplete="current-password"
              autoFocus
              value={deletePassword}
              onChange={(e) => {
                setDeletePassword(e.target.value);
                setDeleteError('');
              }}
            />
            <div className="flex flex-col sm:flex-row gap-4">
              <button type="submit" disabled={busy} className="btn btn-danger">
                Delete Permanently
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setConfirmingDelete(false);
                  setDeletePassword('');
                  setDeleteError('');
                }}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <button onClick={() => setConfirmingDelete(true)} className="btn btn-secondary">
            Delete Account
          </button>
        )}
      </div>
    </section>
  );
};

export default AccountSecurity;
