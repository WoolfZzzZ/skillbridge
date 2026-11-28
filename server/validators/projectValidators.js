import { body } from 'express-validator';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../models/Project.js';

export const createProjectValidationRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Project title is required')
    .isLength({ min: 5, max: 120 })
    .withMessage('Title must be between 5 and 120 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Project description is required')
    .isLength({ min: 20 })
    .withMessage('Description must be at least 20 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(PROJECT_CATEGORIES)
    .withMessage(`Category must be one of: ${PROJECT_CATEGORIES.join(', ')}`),
  body('skillsRequired')
    .custom((value) => {
      const skills = Array.isArray(value) ? value : (typeof value === 'string' ? value.split(',') : []);
      if (!skills || skills.length === 0 || skills.filter(s => s.trim().length > 0).length === 0) {
        throw new Error('Project must specify at least one skill');
      }
      return true;
    }),
  body('budget')
    .notEmpty()
    .withMessage('Budget is required')
    .isFloat({ min: 5 })
    .withMessage('Minimum project budget is $5'),
  body('deadline')
    .notEmpty()
    .withMessage('Project deadline is required')
    .isISO8601()
    .withMessage('Deadline must be a valid ISO 8601 date')
    .custom((value) => {
      if (new Date(value) <= new Date()) {
        throw new Error('Deadline date must be in the future');
      }
      return true;
    }),
  validateRequest
];

export const updateProjectValidationRules = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('Title must be between 5 and 120 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20 })
    .withMessage('Description must be at least 20 characters'),
  body('category')
    .optional()
    .isIn(PROJECT_CATEGORIES)
    .withMessage(`Category must be one of: ${PROJECT_CATEGORIES.join(', ')}`),
  body('skillsRequired')
    .optional()
    .custom((value) => {
      const skills = Array.isArray(value) ? value : (typeof value === 'string' ? value.split(',') : []);
      if (skills.length === 0 || skills.filter(s => s.trim().length > 0).length === 0) {
        throw new Error('Project must specify at least one skill');
      }
      return true;
    }),
  body('budget')
    .optional()
    .isFloat({ min: 5 })
    .withMessage('Minimum project budget is $5'),
  body('deadline')
    .optional()
    .isISO8601()
    .withMessage('Deadline must be a valid ISO 8601 date'),
  validateRequest
];

export const updateProjectStatusValidationRules = [
  body('status')
    .notEmpty()
    .withMessage('Project status is required')
    .isIn(PROJECT_STATUSES)
    .withMessage(`Status must be one of: ${PROJECT_STATUSES.join(', ')}`),
  validateRequest
];
