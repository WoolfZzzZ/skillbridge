import { body } from 'express-validator';
import { validateRequest } from '../middleware/validationMiddleware.js';

export const submitProposalValidationRules = [
  body('bidAmount')
    .notEmpty()
    .withMessage('Bid amount is required')
    .isFloat({ min: 1 })
    .withMessage('Bid amount must be at least $1'),
  body('estimatedDays')
    .notEmpty()
    .withMessage('Estimated delivery time is required')
    .isInt({ min: 1 })
    .withMessage('Estimated delivery time must be at least 1 day'),
  body('coverLetter')
    .trim()
    .notEmpty()
    .withMessage('Cover letter is required')
    .isLength({ min: 20 })
    .withMessage('Cover letter must be at least 20 characters long'),
  validateRequest
];

export const updateProposalStatusValidationRules = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isIn(['ACCEPTED', 'REJECTED'])
    .withMessage('Status must be either ACCEPTED or REJECTED'),
  validateRequest
];
