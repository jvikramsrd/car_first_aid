import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaBolt, FaCarBattery, FaCog, FaFilter, FaSearch, FaSnowflake, FaStopCircle, FaTh, FaTools, FaWrench } from "react-icons/fa";
import { API_URL, getErrorMessage } from "../config/api";

const categoryIcons = {
  all: FaTh,
  brakes: FaStopCircle,
  cooling: FaSnowflake,
  electrical: FaCarBattery,
  engine: FaCog,
  ignition: FaBolt,
  suspension: FaWrench
};

const Marketplace = () => {
  const [parts, setParts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [maxPrice, setMaxPrice] = useState(null); // null: no limit

  useEffect(() => {
    axios
      .get(`${API_URL}/parts`)
      .then(({ data }) => setParts(data.data))
      .catch((err) => setError(getErrorMessage(err, "Could not load parts. Please try again later.")))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => ["all", ...new Set(parts.map((p) => p.category))], [parts]);

  const highestPrice = Math.ceil(Math.max(0, ...parts.map((p) => p.price)));

  const filteredParts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return parts.filter(
      (part) =>
        (category === "all" || part.category === category) &&
        (maxPrice === null || part.price <= maxPrice) &&
        [part.name, part.brand, part.description].some((text) => text.toLowerCase().includes(query))
    );
  }, [parts, category, searchQuery, maxPrice]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]" role="status" aria-label="Loading parts">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <h1 className="page-title mb-0">
          <span className="title-main">Car</span> <span className="title-accent">Parts</span>
        </h1>
        <div className="flex w-full md:w-auto gap-3">
          <div className="relative flex-1 md:w-72">
            <input
              type="search"
              placeholder="Search parts..."
              aria-label="Search parts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field pl-10"
            />
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Filters"
            aria-expanded={showFilters}
            className="btn btn-dark px-4"
          >
            <FaFilter className="text-blue-400 dark:text-white" />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert mb-8">
          {error}
        </div>
      )}

      {showFilters && highestPrice > 0 && (
        <div className="card p-6 mb-8">
          <label className="block font-medium heading">
            Maximum price: ${maxPrice ?? highestPrice}
            <input
              type="range"
              min="0"
              max={highestPrice}
              value={maxPrice ?? highestPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="block w-full mt-3 cursor-pointer accent-blue-600 dark:accent-[#e57373]"
            />
          </label>
        </div>
      )}

      {parts.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          {categories.map((name) => {
            const Icon = categoryIcons[name] || FaTools;
            return (
              <button
                key={name}
                onClick={() => setCategory(name)}
                aria-pressed={category === name}
                className={`btn py-4 ${
                  category === name ? "bg-blue-600 text-white shadow-md dark:border-blue-300" : "btn-dark dark:border-gray-300/80"
                }`}
              >
                <Icon /> {name === "all" ? "All parts" : name}
              </button>
            );
          })}
        </div>
      )}

      {!error && filteredParts.length === 0 && (
        <p className="text-center py-12 text-lg body-text">No parts match your search.</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredParts.map((part) => (
          <div key={part._id} className="card p-6 flex flex-col">
            <p className="text-sm text-blue-600 dark:text-blue-400">{part.brand}</p>
            <h2 className="text-xl font-semibold mb-2 heading">{part.name}</h2>
            <p className="mb-4 flex-1 body-text">{part.description}</p>
            {part.compatibleCars.length > 0 && (
              <p className="text-sm mb-4 body-text">
                Fits: {part.compatibleCars.map((c) => `${c.make} ${c.model} (${c.year})`).join(", ")}
              </p>
            )}
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-blue-600 dark:text-blue-400">${part.price.toFixed(2)}</span>
              <span className={`text-sm font-medium ${part.stock > 0 ? "text-green-600 dark:text-green-400" : "text-gray-500 dark:text-gray-400"}`}>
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
