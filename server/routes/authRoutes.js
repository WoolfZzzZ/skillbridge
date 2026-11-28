import express from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { registerValidationRules, loginValidationRules } from '../validators/authValidators.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = express.Router();

// Public routes
router.post('/register', registerValidationRules, register);
router.post('/login', loginValidationRules, login);

// Protected routes
router.get('/me', protect, getMe);

// Role verification test routes
router.get('/client-only', protect, authorizeRoles('CLIENT'), (req, res) => {
  return sendSuccess(res, { user: req.user }, 'Authorized for CLIENT role');
});

router.get('/freelancer-only', protect, authorizeRoles('FREELANCER'), (req, res) => {
  return sendSuccess(res, { user: req.user }, 'Authorized for FREELANCER role');
});

export default router;
