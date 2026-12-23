// Built-in diagnosis, used when no AI provider is configured or it fails.
const carDiagnosisKnowledge = {
  'STRANGE NOISES': {
    causes: [
      'Worn or loose belts',
      'Exhaust system issues',
      'Suspension problems',
      'Brake system wear',
      'Wheel bearing failure',
      'Engine component wear',
      'Transmission issues',
      'Power steering problems'
    ],
    severity: 'medium',
    solutions: [
      'Inspect belts and pulleys',
      'Check exhaust system for leaks',
      'Examine suspension components',
      'Inspect brake system',
      'Check wheel bearings',
      'Listen for specific noise location',
      'Check fluid levels'
    ],
    estimatedCost: '$100 - $500',
    safetyImplications: 'Medium - Should be addressed soon to prevent further damage'
  },
  'ENGINE WON\'T START': {
    causes: [
      'Dead battery',
      'Faulty starter motor',
      'Fuel system issues',
      'Ignition system problems',
      'Security system lockout',
      'Engine control module failure',
      'Fuel pump failure',
      'Timing belt/chain issues'
    ],
    severity: 'high',
    solutions: [
      'Check battery voltage and connections',
      'Inspect starter motor',
      'Verify fuel delivery',
      'Check ignition components',
      'Verify security system status',
      'Check for diagnostic trouble codes',
      'Inspect timing components'
    ],
    estimatedCost: '$200 - $1000',
    safetyImplications: 'High - Vehicle is not operational'
  },
  'CHECK ENGINE LIGHT': {
    causes: [
      'Oxygen sensor malfunction',
      'Catalytic converter issues',
      'Mass airflow sensor problems',
      'Spark plug/ignition coil issues',
      'Evaporative emissions system leak',
      'Throttle position sensor failure',
      'Engine misfire',
      'Fuel system problems'
    ],
    severity: 'medium',
    solutions: [
      'Read diagnostic trouble codes',
      'Inspect oxygen sensors',
      'Check catalytic converter',
      'Verify MAF sensor operation',
      'Inspect spark plugs and coils',
      'Check fuel system components',
      'Verify emissions system integrity'
    ],
    estimatedCost: '$100 - $800',
    safetyImplications: 'Medium - Should be diagnosed soon'
  },
  'BRAKE PROBLEMS': {
    causes: [
      'Worn brake pads/shoes',
      'Low brake fluid',
      'Brake system leak',
      'ABS system malfunction',
      'Brake caliper issues',
      'Brake master cylinder failure',
      'Brake booster problems',
      'Brake line damage'
    ],
    severity: 'high',
    solutions: [
      'Inspect brake pads and rotors',
      'Check brake fluid level',
      'Look for leaks in brake system',
      'Verify ABS system operation',
      'Inspect brake calipers',
      'Check master cylinder',
      'Test brake booster',
      'Inspect brake lines'
    ],
    estimatedCost: '$200 - $1000',
    safetyImplications: 'High - Critical safety system'
  },
  'BATTERY ISSUES': {
    causes: [
      'Old or failing battery',
      'Alternator problems',
      'Parasitic drain',
      'Loose or corroded connections',
      'Faulty battery cables',
      'Electrical system short',
      'Voltage regulator failure',
      'Starter motor issues'
    ],
    severity: 'medium',
    solutions: [
      'Test battery voltage',
      'Check alternator output',
      'Inspect for parasitic drain',
      'Clean and tighten connections',
      'Inspect battery cables',
      'Check for electrical shorts',
      'Test charging system',
      'Verify starter operation'
    ],
    estimatedCost: '$100 - $500',
    safetyImplications: 'Medium - Can leave you stranded'
  },
  'OVERHEATING': {
    causes: [
      'Low coolant level',
      'Faulty thermostat',
      'Radiator issues',
      'Water pump failure',
      'Cooling fan problems',
      'Head gasket failure',
      'Radiator cap issues',
      'Coolant leak'
    ],
    severity: 'high',
    solutions: [
      'Check coolant level',
      'Inspect thermostat',
      'Verify radiator operation',
      'Test water pump',
      'Check cooling fans',
      'Inspect for head gasket issues',
      'Verify radiator cap',
      'Look for coolant leaks'
    ],
    estimatedCost: '$200 - $1500',
    safetyImplications: 'High - Can cause severe engine damage'
  },
  'TRANSMISSION ISSUES': {
    causes: [
      'Low transmission fluid',
      'Worn clutch',
      'Transmission solenoid problems',
      'Torque converter issues',
      'Transmission control module failure',
      'Internal transmission damage',
      'Shift linkage problems',
      'Transmission mount failure'
    ],
    severity: 'high',
    solutions: [
      'Check transmission fluid level',
      'Inspect clutch components',
      'Test transmission solenoids',
      'Verify torque converter operation',
      'Check transmission control module',
      'Inspect for internal damage',
      'Verify shift linkage',
      'Check transmission mounts'
    ],
    estimatedCost: '$500 - $3000',
    safetyImplications: 'High - Can affect drivability'
  }
};

// The UI offers "WARNING LIGHTS"; its guidance is the check-engine entry.
const aliases = { 'WARNING LIGHTS': 'CHECK ENGINE LIGHT' };

export const generateLocalDiagnosis = (reportedSymptom, details, carDetails) => {
  const symptom = aliases[reportedSymptom] || reportedSymptom;
  const knowledge = carDiagnosisKnowledge[symptom] ?? {
    causes: [
      'Electrical system issue',
      'Sensor malfunction',
      'Mechanical component failure',
      'Regular maintenance needed'
    ],
    severity: 'medium',
    solutions: [
      'Check basic components',
      'Use OBD scanner for error codes',
      `Visit authorized ${carDetails.make} service center`,
      'Consider immediate inspection if safety-critical'
    ],
    estimatedCost: '$100 - $500',
    safetyImplications: 'Medium - Should be inspected soon'
  };

  // Analyze details for additional context
  const detailAnalysis = analyzeDetails(details, symptom);
  
  return {
    causes: [...knowledge.causes, ...detailAnalysis.additionalCauses],
    severity: knowledge.severity,
    solutions: [...knowledge.solutions, ...detailAnalysis.additionalSolutions],
    estimatedCost: knowledge.estimatedCost,
    safetyImplications: knowledge.safetyImplications,
    additionalNotes: detailAnalysis.analysis.join('. ')
  };
};

// Enhanced detail analysis
const analyzeDetails = (details, symptom) => {
  const analysis = {
    additionalCauses: [],
    additionalSolutions: [],
    analysis: []
  };

  // Convert details to lowercase for easier matching
  const lowerDetails = details.toLowerCase();

  // Analyze based on symptom type
  switch (symptom) {
    case 'STRANGE NOISES':
      if (lowerDetails.includes('squeak') || lowerDetails.includes('squeal')) {
        analysis.additionalCauses.push('Brake pad wear indicator');
        analysis.additionalSolutions.push('Inspect brake pads immediately');
      }
      if (lowerDetails.includes('grind') || lowerDetails.includes('grinding')) {
        analysis.additionalCauses.push('Severe brake pad wear');
        analysis.additionalSolutions.push('Replace brake pads urgently');
      }
      if (lowerDetails.includes('knock') || lowerDetails.includes('knocking')) {
        analysis.additionalCauses.push('Engine bearing issues');
        analysis.additionalSolutions.push('Check engine oil pressure');
      }
      break;

    case 'ENGINE WON\'T START':
      if (lowerDetails.includes('click') || lowerDetails.includes('clicking')) {
        analysis.additionalCauses.push('Weak battery or starter issues');
        analysis.additionalSolutions.push('Check battery voltage and starter');
      }
      if (lowerDetails.includes('crank') || lowerDetails.includes('cranking')) {
        analysis.additionalCauses.push('Fuel delivery or ignition problems');
        analysis.additionalSolutions.push('Check fuel pressure and spark');
      }
      break;

    case 'CHECK ENGINE LIGHT':
      if (lowerDetails.includes('blink') || lowerDetails.includes('blinking')) {
        analysis.additionalCauses.push('Severe engine misfire');
        analysis.additionalSolutions.push('Stop driving and check immediately');
      }
      break;

    case 'BRAKE PROBLEMS':
      if (lowerDetails.includes('spongy') || lowerDetails.includes('soft')) {
        analysis.additionalCauses.push('Air in brake lines');
        analysis.additionalSolutions.push('Bleed brake system');
      }
      if (lowerDetails.includes('pull') || lowerDetails.includes('pulling')) {
        analysis.additionalCauses.push('Uneven brake pad wear');
        analysis.additionalSolutions.push('Inspect brake calipers');
      }
      break;
  }

  // Add general analysis based on keywords
  if (lowerDetails.includes('sudden') || lowerDetails.includes('suddenly')) {
    analysis.analysis.push('Issue appears to have developed quickly');
  }
  if (lowerDetails.includes('gradual') || lowerDetails.includes('slowly')) {
    analysis.analysis.push('Issue has been developing over time');
  }
  if (lowerDetails.includes('worse') || lowerDetails.includes('worsening')) {
    analysis.analysis.push('Condition appears to be deteriorating');
  }

  return analysis;
};
