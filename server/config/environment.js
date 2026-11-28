import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillbridge',
  jwtSecret: process.env.JWT_SECRET || 'skillbridge_jwt_default_secret_key',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d'
};

export default config;
