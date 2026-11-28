import mongoose from 'mongoose';

export const PROPOSAL_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'];

const proposalSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Proposal must reference a project'],
      index: true
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Proposal must reference a freelancer'],
      index: true
    },
    bidAmount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: [1, 'Bid amount must be at least $1']
    },
    estimatedDays: {
      type: Number,
      required: [true, 'Estimated delivery time (in days) is required'],
      min: [1, 'Estimated delivery time must be at least 1 day']
    },
    coverLetter: {
      type: String,
      required: [true, 'Cover letter is required'],
      minlength: [20, 'Cover letter must be at least 20 characters']
    },
    status: {
      type: String,
      enum: {
        values: PROPOSAL_STATUSES,
        message: '{VALUE} is not a valid proposal status'
      },
      default: 'PENDING',
      index: true
    }
  },
  {
    timestamps: true
  }
);

proposalSchema.index({ project: 1, freelancer: 1 }, { unique: true });

export const Proposal = mongoose.model('Proposal', proposalSchema);
export default Proposal;
