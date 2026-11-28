import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, bio, skills, hourlyRate, companyName, avatar } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return sendError(res, 'A user with this email address already exists', 400);
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      bio: bio || '',
      skills: Array.isArray(skills) ? skills : [],
      hourlyRate: hourlyRate || 0,
      companyName: companyName || '',
      avatar: avatar || ''
    });

    const token = generateToken(user);

    const userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      bio: user.bio,
      skills: user.skills,
      hourlyRate: user.hourlyRate,
      companyName: user.companyName,
      avatar: user.avatar,
      createdAt: user.createdAt
    };

    return sendSuccess(res, { token, user: userProfile }, 'Registration successful', 201);
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const token = generateToken(user);

    const userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      bio: user.bio,
      skills: user.skills,
      hourlyRate: user.hourlyRate,
      companyName: user.companyName,
      avatar: user.avatar,
      createdAt: user.createdAt
    };

    return sendSuccess(res, { token, user: userProfile }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    const userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      bio: user.bio,
      skills: user.skills,
      hourlyRate: user.hourlyRate,
      companyName: user.companyName,
      avatar: user.avatar,
      createdAt: user.createdAt
    };

    return sendSuccess(res, { user: userProfile }, 'User profile retrieved');
  } catch (error) {
    next(error);
  }
};
