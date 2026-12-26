import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { FaUser, FaHistory, FaSignOutAlt } from 'react-icons/fa';

const AccountDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    // Leave first: a private page would redirect to the login page.
    navigate('/');
    const error = await logout();
    if (error) toast.error(error);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="btn btn-dark px-4 py-2 max-w-[14rem]"
      >
        <FaUser className="shrink-0 text-blue-400 dark:text-white" />
        <span className="truncate">{user?.name || 'Account'}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl bg-gray-800/95 backdrop-blur-xl border border-gray-700/50 shadow-lg py-2 z-50">
          <Link
            to="/account"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-4 py-2 text-gray-200 hover:bg-gray-700/80 transition-colors duration-300"
          >
            <FaUser className="text-blue-400" />
            My account
          </Link>
          <Link
            to="/diagnosis-history"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3 px-4 py-2 text-gray-200 hover:bg-gray-700/80 transition-colors duration-300"
          >
            <FaHistory className="text-blue-400" />
            Diagnosis history
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2 text-[#e57373] hover:bg-gray-700/80 transition-colors duration-300"
          >
            <FaSignOutAlt />
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

export default AccountDropdown;
