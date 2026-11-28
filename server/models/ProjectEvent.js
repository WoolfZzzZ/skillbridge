import mongoose from 'mongoose';

export const EVENT_ACTIONS = [
  'PROJECT_CREATED',
  'PROPOSAL_SUBMITTED',
  'PROPOSAL_ACCEPTED',
  'PROPOSAL_REJECTED',
  'PROPOSAL_WITHDRAWN',
  'PROJECT_STARTED',
  'WORK_SUBMITTED',
  'PROJECT_COMPLETED',
  'PROJECT_CANCELLED'
];

const projectEventSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Event must reference a project'],
      index: true
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Event must identify an actor'],
      index: true
    },
    action: {
      type: String,
      required: [true, 'Event action is required'],
      enum: {
        values: EVENT_ACTIONS,
        message: '{VALUE} is not a valid event action'
      }
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    }
  },
  {
    timestamps: false
  }
);

projectEventSchema.index({ project: 1, timestamp: -1 });

export const ProjectEvent = mongoose.model('ProjectEvent', projectEventSchema);
export default ProjectEvent;
