import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_URL, getErrorMessage } from "../config/api";


const DiagnosisHistory = () => {
  const [diagnosisHistory, setDiagnosisHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_URL}/diagnosis/history`)
      .then(({ data }) => setDiagnosisHistory(data.data))
      .catch((err) => setError(getErrorMessage(err, "Couldn't load your diagnosis history. Please try again later.")))
      .finally(() => setLoading(false));
  }, []);

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'text-[#e57373]';
      case 'medium':
        return 'text-yellow-500';
      case 'low':
        return 'text-green-500';
      default:
        return 'text-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div className="card p-6 sm:p-8">
          <div className="flex justify-center items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">
        <span className="title-main">Diagnosis</span> <span className="title-accent">History</span>
      </h1>

      {error && (
        <div className="alert mb-8">
          {error}
        </div>
      )}

      {!error && diagnosisHistory.length === 0 ? (
        <div className="card p-6 sm:p-8">
          <h2 className="text-xl text-center heading">
            No diagnoses yet.
          </h2>
        </div>
      ) : (
        <div className="space-y-6">
          {diagnosisHistory.map((diagnosis) => (
            <div key={diagnosis._id} className="card p-6 sm:p-8">
              <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
                <h3 className="text-2xl font-bold heading">
                  {diagnosis.symptom}
                </h3>
                <div className="flex items-center gap-4">
                  <span className={`text-lg font-semibold ${getSeverityColor(diagnosis.severity)}`}>
                    Severity: {diagnosis.severity?.toLowerCase() || 'unknown'}
                  </span>
                  {diagnosis.carDetails && (
                    <span className="text-sm body-text">
                      {diagnosis.carDetails.make} {diagnosis.carDetails.model} ({diagnosis.carDetails.year})
                    </span>
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-lg font-semibold mb-2 heading">Problem Description</h4>
                  <p className="body-text">{diagnosis.details}</p>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-2 heading">Possible Causes</h4>
                  <ul className="list-disc pl-6 space-y-2">
                    {diagnosis.causes.map((cause, idx) => (
                      <li key={idx} className="body-text">
                        {cause}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-2 heading">Recommended Solutions</h4>
                  <ul className="list-disc pl-6 space-y-2">
                    {diagnosis.solutions.map((solution, idx) => (
                      <li key={idx} className="body-text">
                        {solution}
                      </li>
                    ))}
                  </ul>
                </div>

                {diagnosis.estimatedCost && (
                  <div>
                    <h4 className="text-lg font-semibold mb-2 heading">Estimated Cost</h4>
                    <p className="body-text">{diagnosis.estimatedCost}</p>
                  </div>
                )}

                {diagnosis.safetyImplications && (
                  <div>
                    <h4 className="text-lg font-semibold mb-2 heading">Safety Implications</h4>
                    <p className="body-text">{diagnosis.safetyImplications}</p>
                  </div>
                )}

                <div className="pt-4 flex flex-wrap justify-between items-center gap-4">
                  <p className="text-sm body-text">
                    Diagnosed {new Date(diagnosis.createdAt).toLocaleString()}
                  </p>
                  <Link
                    to={`/diagnose?id=${diagnosis._id}`}
                    className="btn btn-primary"
                  >
                    Diagnose again
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DiagnosisHistory;
