import mongoose from 'mongoose';

// Cached, read-only analytics output. AI never writes to financial collections.
const aiInsightSchema = new mongoose.Schema(
  {
    shopId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    scope: { type: String, enum: ['BUSINESS', 'CUSTOMER'], required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerProfile' },
    // Deterministic, data-backed findings computed from MongoDB.
    facts: { type: mongoose.Schema.Types.Mixed },
    sections: { type: mongoose.Schema.Types.Mixed },
    // Optional LLM-written narrative built from `facts` only.
    narrative: { type: mongoose.Schema.Types.Mixed },
    generatedBy: { type: String, enum: ['RULES', 'LLM'], default: 'RULES' },
    model: String,
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

aiInsightSchema.index({ shopId: 1, scope: 1, customerId: 1, createdAt: -1 });
aiInsightSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AIInsight = mongoose.model('AIInsight', aiInsightSchema);
