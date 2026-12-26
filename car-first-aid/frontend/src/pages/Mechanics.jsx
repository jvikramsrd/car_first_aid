import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { FaCheck, FaPhone, FaStar, FaTimes, FaTools } from "react-icons/fa";
import MechanicsMap from "../components/MechanicsMap";
import { API_URL, getErrorMessage } from "../config/api";

const Rating = ({ value }) => (
  <span className="inline-flex items-center gap-1 text-yellow-500" aria-label={`Rated ${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((star) => (
      <FaStar key={star} className={star <= Math.round(value) ? "" : "opacity-25"} />
    ))}
    <span className="ml-1 text-sm body-text">{value}</span>
  </span>
);

const CallButton = ({ mechanic }) =>
  mechanic.contact?.phone ? (
    <a
      href={`tel:${mechanic.contact.phone.replace(/[^0-9+]/g, "")}`}
      className="btn btn-primary flex-1 px-4"
    >
      <FaPhone /> Call
    </a>
  ) : (
    <span className="flex-1 text-center py-2 text-gray-500">No phone number</span>
  );

const Mechanics = () => {
  const [mechanics, setMechanics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // null shows every mechanic; the location is asked for only when the visitor presses the button.
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);
  const [searchRadius, setSearchRadius] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [selectedMechanic, setSelectedMechanic] = useState(null);
  const [manualLocation, setManualLocation] = useState({ latitude: "", longitude: "" });

  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocationError("This browser can't share a location. Type coordinates instead.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setUserLocation({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => {
        setLocating(false);
        setLocationError("Couldn't get your location. Check the browser's location permission, or type coordinates instead.");
      },
      { timeout: 10000 }
    );
  };

  useEffect(() => {
    const controller = new AbortController();
    // Short delay so that dragging the radius slider sends one request.
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = userLocation
          ? await axios.get(`${API_URL}/mechanics/nearby`, {
              params: { ...userLocation, maxDistance: searchRadius * 1000 },
              signal: controller.signal
            })
          : await axios.get(`${API_URL}/mechanics`, { signal: controller.signal });
        setMechanics(data.data);
        setError(null);
      } catch (err) {
        if (axios.isCancel(err)) return;
        setMechanics([]);
        setError(getErrorMessage(err, "Could not load mechanics. Please try again later."));
      }
      setLoading(false);
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [userLocation, searchRadius]);

  const handleManualLocationSubmit = (e) => {
    e.preventDefault();
    setUserLocation({
      latitude: Number(manualLocation.latitude),
      longitude: Number(manualLocation.longitude)
    });
  };

  const specialties = useMemo(
    () => [...new Set(mechanics.flatMap((m) => m.specialization))].sort(),
    [mechanics]
  );

  const filteredMechanics = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return mechanics.filter(
      (m) =>
        (!specialty || m.specialization.includes(specialty)) &&
        [m.name, ...m.specialization, ...m.services].some((text) => text.toLowerCase().includes(query))
    );
  }, [mechanics, searchQuery, specialty]);

  const closeProfile = useCallback(() => setSelectedMechanic(null), []);

  useEffect(() => {
    if (!selectedMechanic) return;
    const onKeyDown = (e) => e.key === "Escape" && closeProfile();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedMechanic, closeProfile]);

  return (
    <div className="page">
      <h1 className="page-title">
        <span className="title-main">Find a</span> <span className="title-accent">Mechanic</span>
      </h1>

      {error && (
        <div role="alert" className="alert mb-8">
          {error}
        </div>
      )}

      {userLocation === null && (
        <div className="card p-6 mb-8">
          <h2 className="text-xl font-semibold heading">Find mechanics near you</h2>
          <p className="mb-4 body-text">
            Share your location to sort mechanics by distance. We use it only for this search and don't save it.
          </p>
          <button type="button" onClick={locateMe} disabled={locating} className="btn btn-primary mb-4">
            {locating ? "Finding you…" : "Use my location"}
          </button>
          {locationError && <p role="alert" className="mb-4 text-sm text-[#e57373]">{locationError}</p>}
          <p className="mb-2 text-sm body-text">Or type coordinates:</p>
          <form onSubmit={handleManualLocationSubmit} className="flex flex-col md:flex-row gap-4">
            {[["latitude", "Latitude", 90], ["longitude", "Longitude", 180]].map(([name, label, max]) => (
              <input
                key={name}
                type="number"
                step="any"
                min={-max}
                max={max}
                required
                placeholder={label}
                aria-label={label}
                value={manualLocation[name]}
                onChange={(e) => setManualLocation((prev) => ({ ...prev, [name]: e.target.value }))}
                className="field flex-1"
              />
            ))}
            <button type="submit" className="btn btn-primary">
              Find nearby
            </button>
          </form>
        </div>
      )}

      {(userLocation || mechanics.length > 0) && (
        <div className="card p-6 mb-8">
          <div className="h-[400px] rounded-lg overflow-hidden">
            <MechanicsMap
              userLocation={userLocation}
              mechanics={filteredMechanics}
              onSelectMechanic={setSelectedMechanic}
            />
          </div>
          {userLocation && (
            <label className="block mt-4 text-sm font-medium heading">
              Search radius: {searchRadius} km
              <input
                type="range"
                min="1"
                max="100"
                value={searchRadius}
                onChange={(e) => setSearchRadius(Number(e.target.value))}
                className="block w-full mt-2 cursor-pointer accent-blue-600 dark:accent-[#e57373]"
              />
            </label>
          )}
        </div>
      )}

      <div className="card p-6 mb-8 flex flex-col md:flex-row gap-4">
        <input
          type="search"
          placeholder="Search by name or service..."
          aria-label="Search mechanics"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="field flex-1"
        />
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          aria-label="Specialty"
          className="field md:w-64"
        >
          <option value="">All specialties</option>
          {specialties.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12" role="status" aria-label="Loading mechanics">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
        </div>
      ) : (
        !error && filteredMechanics.length === 0 && (
          <p className="text-center py-12 text-lg body-text">
            {userLocation ? "No mechanics found here. Try a larger radius." : "No mechanics found."}
          </p>
        )
      )}

      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMechanics.map((mechanic) => (
            <div key={mechanic._id} className="card p-6 flex flex-col">
              <div className="flex items-center gap-4 mb-4">
                <div className="p-4 rounded-full bg-blue-500/10">
                  <FaTools className="text-2xl text-blue-500" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold heading">{mechanic.name}</h3>
                  <p className="text-sm text-blue-600 dark:text-blue-400">{mechanic.specialization.join(", ")}</p>
                </div>
              </div>
              <div className="flex items-center justify-between mb-3">
                {mechanic.rating ? <Rating value={mechanic.rating} /> : <span className="body-text">Not rated yet</span>}
                <span className={`text-sm font-medium ${mechanic.availability ? "text-green-600 dark:text-green-400" : "text-gray-500 dark:text-gray-400"}`}>
                  {mechanic.availability ? "Available" : "Not available now"}
                </span>
              </div>
              <p className="mb-4 flex-1 body-text">{mechanic.bio}</p>
              <div className="flex flex-col xl:flex-row gap-3">
                <CallButton mechanic={mechanic} />
                <button
                  onClick={() => setSelectedMechanic(mechanic)}
                  className="btn btn-secondary flex-1 px-4"
                >
                  View profile
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedMechanic && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={closeProfile}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mechanic-name"
            onClick={(e) => e.stopPropagation()}
            className="card p-6 w-full max-w-2xl max-h-full overflow-y-auto"
          >
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 id="mechanic-name" className="text-2xl font-bold heading">{selectedMechanic.name}</h2>
                <p className="text-blue-600 dark:text-blue-400">{selectedMechanic.specialization.join(", ")}</p>
              </div>
              <button onClick={closeProfile} aria-label="Close" autoFocus className="p-2 rounded-lg body-text">
                <FaTimes className="text-xl" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h3 className="text-lg font-semibold mb-2 heading">About</h3>
                <p className="body-text">{selectedMechanic.bio}</p>
              </div>
              {selectedMechanic.services.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-2 heading">Services</h3>
                  <ul className="space-y-2 body-text">
                    {selectedMechanic.services.map((service) => (
                      <li key={service} className="flex items-center gap-2">
                        <FaCheck className="text-blue-500" /> {service}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {selectedMechanic.reviews.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-2 heading">Reviews</h3>
                <div className="space-y-4">
                  {selectedMechanic.reviews.map((review) => (
                    <div key={review._id} className="panel p-4">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-semibold heading">{review.author}</span>
                        <Rating value={review.rating} />
                      </div>
                      <p className="body-text">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex">
              <CallButton mechanic={selectedMechanic} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Mechanics;
