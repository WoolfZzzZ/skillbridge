import mongoose from 'mongoose';

export const PROJECT_CATEGORIES = [
  'Web Development',
  'Mobile Apps',
  'UI/UX Design',
  'Backend & API',
  'DevOps & Cloud',
  'AI & Machine Learning',
  'Writing & Translation'
];

export const PROJECT_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [120, 'Title cannot exceed 120 characters']
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      minlength: [20, 'Description must be at least 20 characters']
    },
    category: {
      type: String,
      required: [true, 'Project category is required'],
      enum: {
        values: PROJECT_CATEGORIES,
        message: '{VALUE} is not a supported category'
      },
      index: true
    },
    skillsRequired: {
      type: [String],
      required: [true, 'At least one required skill must be specified'],
      validate: {
        validator: function (skills) {
          return Array.isArray(skills) && skills.length > 0;
        },
        message: 'Project must require at least one skill'
      },
      index: true
    },
    budget: {
      type: Number,
      required: [true, 'Budget amount is required'],
      min: [5, 'Minimum project budget is $5'],
      index: true
    },
    deadline: {
      type: Date,
      required: [true, 'Project deadline date is required'],
      index: true
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: '{VALUE} is not a valid project status'
      },
      default: 'OPEN',
      index: true
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project must belong to a client'],
      index: true
    },
    assignedFreelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    acceptedProposal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Proposal',
      default: null
    },
    deliverable: {
      message: { type: String, trim: true },
      workUrl: { type: String, trim: true },
      submittedAt: { type: Date }
    },
    proposalsCount: {
      type: Number,
      default: 0,
      min: [0, 'Proposals count cannot be negative']
    }
  },
  {
    timestamps: true
  }
);

projectSchema.index({ title: 'text', description: 'text' }, { weights: { title: 3, description: 1 } });
projectSchema.index({ status: 1, category: 1, budget: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
export default Project;
