import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaSearch } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import { API_URL, getErrorMessage } from "../config/api";

const Marketplace = () => {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    axios
      .get(`${API_URL}/parts`)
      .then(({ data }) => setParts(data.data))
      .catch((err) => setError(getErrorMessage(err, "Could not load parts. Please try again later.")))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => ["all", ...new Set(parts.map((p) => p.category))], [parts]);

  const filteredParts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return parts.filter(
      (part) =>
        (category === "all" || part.category === category) &&
        [part.name, part.brand, part.description].some((text) => text.toLowerCase().includes(query))
    );
  }, [parts, category, searchQuery]);

  const heading = dark ? "text-blue-100" : "text-gray-900";
  const body = dark ? "text-gray-300" : "text-gray-600";

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]" role="status" aria-label="Loading parts">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <h1 className={`text-4xl font-bold ${heading}`}>
          Car <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">Marketplace</span>
        </h1>
        <div className="relative w-full md:w-72">
          <input
            type="search"
            placeholder="Search parts..."
            aria-label="Search parts"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full p-3 pl-10 rounded-xl border ${
              dark ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" : "bg-white border-gray-300 text-gray-900 placeholder-gray-500"
            }`}
          />
          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 border border-red-300 text-red-800 p-4 rounded-xl mb-8">
          {error}
        </div>
      )}

      {parts.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-8">
          {categories.map((name) => (
            <button
              key={name}
              onClick={() => setCategory(name)}
              aria-pressed={category === name}
              className={`px-4 py-2 rounded-full border capitalize transition-colors ${
                category === name
                  ? "bg-blue-600 border-blue-600 text-white"
                  : dark
                    ? "bg-gray-800 border-gray-700 text-gray-200 hover:border-blue-400"
                    : "bg-white border-gray-300 text-gray-700 hover:border-blue-400"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {!error && filteredParts.length === 0 && (
        <p className={`text-center py-12 text-lg ${body}`}>No parts found</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredParts.map((part) => (
          <div
            key={part._id}
            className={`p-6 rounded-xl border shadow-sm flex flex-col ${dark ? "bg-gray-800/90 border-gray-700" : "bg-white border-gray-200"}`}
          >
            <p className="text-sm text-blue-500">{part.brand}</p>
            <h2 className={`text-xl font-semibold mb-2 ${heading}`}>{part.name}</h2>
            <p className={`mb-4 flex-1 ${body}`}>{part.description}</p>
            {part.compatibleCars.length > 0 && (
              <p className={`text-sm mb-4 ${body}`}>
                Fits: {part.compatibleCars.map((c) => `${c.make} ${c.model} (${c.year})`).join(", ")}
              </p>
            )}
            <div className="flex items-center justify-between">
              <span className={`text-lg font-bold ${dark ? "text-blue-400" : "text-blue-600"}`}>${part.price.toFixed(2)}</span>
              <span className={`text-sm ${part.stock > 0 ? "text-green-600" : "text-gray-500"}`}>
                {part.stock > 0 ? "In stock" : "Out of stock"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Marketplace;
