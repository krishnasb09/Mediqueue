import mongoose from 'mongoose';

const queueSettingsSchema = new mongoose.Schema({
  currentToken: {
    type: Number,
    default: 0
  },
  averageConsultationTime: {
    type: Number,
    default: 10 // default: 10 minutes per consultation
  }
}, { timestamps: true });

// Singleton helper to fetch settings (creates one if it doesn't exist)
queueSettingsSchema.statics.getSettings = async function() {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({
      currentToken: 0,
      averageConsultationTime: 10
    });
  }
  return settings;
};

const QueueSettings = mongoose.model('QueueSettings', queueSettingsSchema);
export default QueueSettings;
