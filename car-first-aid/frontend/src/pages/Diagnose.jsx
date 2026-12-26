import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { Link, useSearchParams } from "react-router-dom";
import { API_URL, getErrorMessage } from "../config/api";
import { FaCar, FaTools, FaExclamationTriangle, FaCheckCircle, FaBolt, FaThermometerHalf, FaCog, FaQuestion, FaTruck, FaPhone } from "react-icons/fa";
import { motion, AnimatePresence } from 'framer-motion';


// name is what the API and saved history use; label is what people see.
const commonIssues = [
  { id: 1, name: "ENGINE WON'T START", label: "Won't start", icon: <FaCar className="text-3xl text-blue-400" /> },
  { id: 2, name: "STRANGE NOISES", label: "Strange noises", icon: <FaCog className="text-3xl text-blue-400" /> },
  { id: 3, name: "WARNING LIGHTS", label: "Warning lights", icon: <FaExclamationTriangle className="text-3xl text-blue-400" /> },
  { id: 4, name: "BRAKE PROBLEMS", label: "Brake problems", icon: <FaTools className="text-3xl text-blue-400" /> },
  { id: 5, name: "BATTERY ISSUES", label: "Battery", icon: <FaBolt className="text-3xl text-blue-400" /> },
  { id: 6, name: "OVERHEATING", label: "Overheating", icon: <FaThermometerHalf className="text-3xl text-blue-400" /> },
  { id: 7, name: "TRANSMISSION ISSUES", label: "Gearbox", icon: <FaCog className="text-3xl text-blue-400" /> },
  { id: 8, name: "OTHER ISSUE", label: "Something else", icon: <FaQuestion className="text-3xl text-blue-400" /> }
];

// Skips itself when there is nothing to show.
const ResultPanel = ({ title, items, children }) => {
  if (!children && !items?.length) return null;
  return (
    <div className="panel p-6">
      <h3 className="text-xl font-semibold mb-4 heading">{title}</h3>
      {items ? (
        <ul className="space-y-3 body-text">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="body-text whitespace-pre-line">{children}</p>
      )}
    </div>
  );
};

const Diagnose = () => {
  const [searchParams] = useSearchParams();
  const previousId = searchParams.get("id");
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [problemDetails, setProblemDetails] = useState("");
  const [diagnosis, setDiagnosis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [towingServices, setTowingServices] = useState(null);
  const [carDetails, setCarDetails] = useState({ make: "", model: "", year: "" });

  // "Diagnose again" links here with the id of an earlier diagnosis to start from.
  useEffect(() => {
    if (!previousId || !user) return;
    axios
      .get(`${API_URL}/diagnosis/${previousId}`)
      .then(({ data: { data } }) => {
        setSelectedIssue({ name: data.symptom });
        setProblemDetails(data.details);
        setCarDetails({ make: data.carDetails.make, model: data.carDetails.model, year: data.carDetails.year });
        setStep(2);
      })
      .catch((err) => setError(getErrorMessage(err, "Couldn't load that earlier diagnosis.")));
  }, [previousId, user]);

  const handleDiagnose = async () => {
    if (!problemDetails.trim()) {
      setError("Describe what the car is doing.");
      return;
    }
    if (!carDetails.make.trim() || !carDetails.model.trim() || !carDetails.year.trim()) {
      setError("Enter the car's make, model and year.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data } = await axios.post(`${API_URL}/ai-diagnose`, {
        symptom: selectedIssue.name,
        details: problemDetails,
        carDetails
      });
      setDiagnosis(data.data);
      setTowingServices(null);
      setStep(3);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't get a diagnosis. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleShowTowing = async () => {
    try {
      const { data } = await axios.get(`${API_URL}/towing`);
      setTowingServices(data.data);
    } catch {
      setTowingServices([]);
    }
  };

  const goToStep = (nextStep) => {
    setError(null);
    setStep(nextStep);
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'text-[#e57373]';
      case 'medium':
        return 'text-yellow-500';
      case 'low':
        return 'text-green-500';
      default:
        return 'text-gray-400';
    }
  };

  const slide = {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 20 }
  };

  return (
    <div className="page">
      <h1 className="page-title">
        <span className="title-main">Car</span> <span className="title-accent">Diagnosis</span>
      </h1>

      {error && (
        <div role="alert" className="alert mb-8">
          {error}
        </div>
      )}

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="step1" className="card p-6 sm:p-8" {...slide}>
            <h2 className="text-2xl sm:text-3xl font-bold mb-8 text-center heading">What is your car doing?</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {commonIssues.map((issue) => (
                <button
                  key={issue.id}
                  onClick={() => {
                    setSelectedIssue(issue);
                    goToStep(2);
                  }}
                  className="tile group flex flex-col items-center gap-4 p-4 sm:p-6"
                >
                  <span className="p-4 sm:p-6 rounded-full bg-[#f7f9fc] dark:bg-gray-900/80">{issue.icon}</span>
                  <span className="flex-1 flex items-center text-sm sm:text-lg text-center">{issue.label}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="step2" className="card p-6 sm:p-8" {...slide}>
            <h2 className="text-2xl sm:text-3xl font-bold text-center heading">Tell us more</h2>
            <p className="mt-2 mb-8 text-center font-semibold text-blue-600 dark:text-blue-400">{selectedIssue?.label ?? selectedIssue?.name}</p>
            <form
              className="space-y-6"
              onSubmit={(e) => {
                e.preventDefault();
                handleDiagnose();
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {[["make", "Make", "Make, e.g. Maruti"], ["model", "Model", "Model, e.g. Swift"], ["year", "Year", "Year"]].map(([name, label, hint]) => (
                  <input
                    key={name}
                    type="text"
                    placeholder={hint}
                    aria-label={label}
                    value={carDetails[name]}
                    onChange={(e) => setCarDetails({ ...carDetails, [name]: e.target.value })}
                    maxLength={name === "year" ? 4 : 50}
                    inputMode={name === "year" ? "numeric" : undefined}
                    className="field"
                  />
                ))}
              </div>
              <textarea
                placeholder="When does it happen? Any sounds, smells or warning lights?"
                aria-label="What you notice"
                maxLength={2000}
                value={problemDetails}
                onChange={(e) => setProblemDetails(e.target.value)}
                className="field min-h-[200px]"
              />
              <div className="flex flex-col-reverse sm:flex-row gap-4">
                <button type="button" onClick={() => goToStep(1)} disabled={loading} className="btn btn-lg btn-secondary">
                  Back
                </button>
                <button type="submit" disabled={loading} className="btn btn-lg btn-primary flex-1">
                  {loading ? (
                    <span className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                  ) : (
                    <FaCheckCircle className="text-xl" />
                  )}
                  {loading ? "Checking…" : "Get diagnosis"}
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {step === 3 && diagnosis && (
          <motion.div key="step3" className="card p-6 sm:p-8" {...slide}>
            <h2 className="text-2xl sm:text-3xl font-bold mb-8 text-center heading">Diagnosis</h2>
            <div className="space-y-6">
              <div className="panel p-6 flex flex-wrap justify-between items-start gap-2">
                <div>
                  <h3 className="text-xl font-semibold mb-2 heading">Issue</h3>
                  <p className="body-text">{diagnosis.symptom}</p>
                </div>
                <span className={`text-sm font-medium ${getSeverityColor(diagnosis.severity)}`}>
                  Severity: {diagnosis.severity?.toLowerCase() || "unknown"}
                </span>
              </div>
              <ResultPanel title="What you told us">{diagnosis.details}</ResultPanel>
              <ResultPanel title="Likely causes" items={diagnosis.causes} />
              <ResultPanel title="What to try" items={diagnosis.solutions} />
              <ResultPanel title="Rough cost">{diagnosis.estimatedCost}</ResultPanel>
              <ResultPanel title="Is it safe to drive?">{diagnosis.safetyImplications}</ResultPanel>

              <div className="flex flex-col md:flex-row gap-4 pt-4">
                <Link to="/mechanics" className="btn btn-lg btn-primary flex-1">
                  <FaTools className="text-xl" /> Find a mechanic
                </Link>
                <button onClick={handleShowTowing} className="btn btn-lg btn-dark flex-1">
                  <FaTruck className="text-xl" /> Find a tow
                </button>
                <button onClick={() => goToStep(1)} className="btn btn-lg btn-secondary flex-1">
                  New diagnosis
                </button>
              </div>

              {towingServices && (
                <div className="panel p-6 body-text" role="status">
                  <h3 className="text-xl font-semibold mb-4 heading">Towing services</h3>
                  {towingServices.length === 0 ? (
                    <p>
                      No towing services are listed yet. Contact your insurer or roadside assistance provider,
                      or your local emergency number if you are in danger.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {towingServices.map((service) => (
                        <li key={service._id} className="flex flex-wrap items-center justify-between gap-2">
                          <span>{service.name} – {service.location}</span>
                          {service.contact?.phone && (
                            <a href={`tel:${service.contact.phone}`} className="link inline-flex items-center gap-2">
                              <FaPhone /> {service.contact.phone}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <p className="text-sm body-text">
                {diagnosis.isAiGenerated ? "Written by AI." : "From our guide to common car problems."}{" "}
                This is general guidance, not a substitute for an inspection by a mechanic.{" "}
                {diagnosis.saved ? "Saved to your history." : user ? "It couldn't be saved to your history." : (
                  <><Link to="/login" className="link">Log in</Link> to keep a history of your diagnoses.</>
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Diagnose;
