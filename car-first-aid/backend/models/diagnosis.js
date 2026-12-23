import mongoose from 'mongoose';

const diagnosisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  symptom: {
    type: String,
    required: true
  },
  details: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    required: true
  },
  causes: [{
    type: String,
    required: true
  }],
  solutions: [{
    type: String,
    required: true
  }],
  carDetails: {
    make: {
      type: String,
      required: true
    },
    model: {
      type: String,
      required: true
    },
    year: {
      type: String,
      required: true
    }
  },
  isAiGenerated: {
    type: Boolean,
    default: false
  },
  estimatedCost: {
    type: String,
    default: 'Unknown'
  },
  safetyImplications: {
    type: String,
    default: 'Unknown'
  },
  additionalNotes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

diagnosisSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Diagnosis', diagnosisSchema);
