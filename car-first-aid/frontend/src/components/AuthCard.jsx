import React from 'react';

// The frame of the sign-in pages
const AuthCard = ({ title, subtitle, error, children }) => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
    <div className="card max-w-md w-full space-y-6 p-6 sm:p-8">
      <div>
        <h2 className="text-center text-3xl font-extrabold heading">{title}</h2>
        {subtitle && <p className="mt-2 text-center text-sm body-text">{subtitle}</p>}
      </div>
      {error && <div role="alert" className="alert text-sm">{error}</div>}
      {children}
    </div>
  </div>
);

export default AuthCard;
