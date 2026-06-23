import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  age: {
    type: Number,
    required: [true, 'Age is required']
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: ['Male', 'Female', 'Other']
  },
  doctorName: {
    type: String,
    required: [true, 'Doctor name is required'],
    trim: true
  },
  tokenNumber: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ['waiting', 'current', 'completed'],
    default: 'waiting'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  calledAt: {
    type: Date
  },
  completedAt: {
    type: Date
  }
});

// Index for performance on listing and searching
patientSchema.index({ status: 1, tokenNumber: 1 });
patientSchema.index({ createdAt: 1 });

const Patient = mongoose.model('Patient', patientSchema);
export default Patient;
