import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export function generateToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    department: user.department,
    phone: user.phone,
    location: user.location,
    avatarUrl: user.avatarUrl || '',
    joinedAt: user.joinedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
