import React from "react";
import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="relative z-10 border-t border-gray-200 dark:border-gray-700 py-6 px-4 text-sm text-gray-600 dark:text-gray-400">
    <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
      <p>CarFirstAid gives general guidance, not a mechanic's inspection.</p>
      <nav className="flex gap-6" aria-label="Footer">
        <Link to="/privacy" className="hover:text-blue-500">Privacy</Link>
        <Link to="/delete-account" className="hover:text-blue-500">Delete account</Link>
      </nav>
    </div>
  </footer>
);

export default Footer;
