import React from "react";
import { Link } from "react-router-dom";
import { FaCarCrash, FaCogs, FaMapMarkerAlt, FaTruck } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import { motion } from "framer-motion";

const features = [
  {
    icon: FaCarCrash,
    title: "Diagnosis",
    description: "Choose one of seven common problems, or describe your own. You don't need an account."
  },
  {
    icon: FaMapMarkerAlt,
    title: "Mechanics nearby",
    description: "Share your location or type in coordinates to see mechanics on a map, closest first, with a button to call."
  },
  {
    icon: FaTruck,
    title: "Towing",
    description: "After a diagnosis, see the towing services we list and call one straight from the page."
  },
  {
    icon: FaCogs,
    title: "Parts",
    description: "Browse parts by category and price, and check which cars each one fits."
  }
];

const steps = [
  {
    title: "Pick the problem",
    description: "Won't start, strange noises, warning lights, brakes, battery, overheating, gearbox, or something else."
  },
  {
    title: "Tell us about the car",
    description: "Make, model and year, plus what you notice: when it happens, and any sounds or smells."
  },
  {
    title: "Read the result",
    description: "Likely causes, what to try, a rough cost and whether it's safe to drive. If you're logged in, it's saved to your history."
  }
];

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.1 },
  transition: { duration: 0.6, ease: "easeOut" }
};

const Home = () => {
  const { theme } = useTheme();
  const dark = theme === "dark";
  const muted = dark ? "text-blue-200" : "text-[#6b7280]";
  const heading = dark ? "text-blue-100" : "text-[#23272f]";

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className={`relative rounded-2xl overflow-hidden border shadow-md py-12 md:py-20 ${
          dark ? "border-gray-300/80 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700" : "bg-white border-[#ececec]"
        }`}
      >
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center gap-10 md:gap-12">
            <div className="md:w-1/2">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight heading">
                <span className="title-main">Car trouble?</span>
                <br />
                <span className="title-accent">Find out what's wrong.</span>
              </h1>
              <p className={`text-lg sm:text-xl mb-8 ${muted}`}>
                Pick what your car is doing and describe it. You'll see the likely causes, what to try, a rough
                cost and whether it's safe to keep driving. Then find a mechanic or a tow near you.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/diagnose" className="btn btn-lg btn-primary">
                  Diagnose a problem
                </Link>
                <Link to="/mechanics" className="btn btn-lg btn-secondary">
                  Find a mechanic
                </Link>
              </div>
            </div>
            <div className="md:w-1/2">
              <img
                src="/123.webp"
                alt="Yellow sports car on a test track"
                width="1366"
                height="768"
                className={`rounded-2xl shadow-2xl w-full h-auto max-w-lg mx-auto border ${
                  dark ? "border-blue-900" : "border-[#ececec]"
                }`}
              />
            </div>
          </div>
        </div>
      </motion.section>

      {/* What you can do */}
      <motion.section {...fadeUp} className="card mt-8 py-12 sm:py-16" aria-labelledby="features-heading">
        <div className="container mx-auto px-6">
          <h2 id="features-heading" className={`text-3xl font-bold text-center mb-10 ${heading}`}>
            What you can do here
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className={`p-6 rounded-2xl border transition-colors duration-300 shadow-sm ${
                  dark ? "bg-gray-900/60 border-gray-500 hover:border-blue-400" : "bg-white border-[#ececec] hover:border-blue-400"
                }`}
              >
                <Icon className="text-4xl text-blue-400 mb-4" aria-hidden="true" />
                <h3 className={`text-xl font-semibold mb-2 ${dark ? "text-blue-200" : "text-[#23272f]"}`}>{title}</h3>
                <p className={dark ? "text-blue-300" : "text-[#6b7280]"}>{description}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* How a diagnosis works */}
      <motion.section {...fadeUp} className="card mt-8 py-12 sm:py-16" aria-labelledby="steps-heading">
        <div className="container mx-auto px-6">
          <h2 id="steps-heading" className={`text-3xl font-bold text-center mb-10 ${heading}`}>
            How a diagnosis works
          </h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className={`text-lg font-semibold mb-1 ${heading}`}>{step.title}</h3>
                  <p className={muted}>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 text-center">
            <Link to="/diagnose" className="btn btn-lg btn-primary">
              Start a diagnosis
            </Link>
          </div>
        </div>
      </motion.section>

      <p className={`mt-8 text-center text-sm ${muted}`}>
        CarFirstAid gives general guidance, not an inspection. If the car feels unsafe to drive, stop somewhere
        safe and call your roadside assistance or the local emergency number.
      </p>
    </div>
  );
};

export default Home;
