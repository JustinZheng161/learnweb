import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';

import { initDatabase, db } from './database';
import jwt from 'jsonwebtoken';

import authRoutes from './routes/auth';
import notesRoutes from './routes/notes';
import commentsRoutes from './routes/comments';
import forumRoutes from './routes/forum';
import usersRoutes from './routes/users';
import adminRoutes from './routes/admin';
import uploadRoutes from './routes/upload';
import voiceRoutes from './routes/voice';

// Simple in-memory rate limiter
const loginAttempts = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 30; // Increased from 10

const rateLimiter = (req: Request, res: Response, next: NextFunction): void => {
  // Use X-Forwarded-For header to get real client IP behind proxy
  const forwarded = req.headers['x-forwarded-for'];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) || req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (record && now < record.resetTime) {
    if (record.count >= MAX_ATTEMPTS) {
      res.status(429).json({ success: false, error: '请求过于频繁，请稍后再试' });
      return;
    }
    record.count++;
  } else {
    loginAttempts.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
  }
  next();
};

const app = express();
const PORT = Number(process.env.PORT || '3001');
const HOST = process.env.HOST || '127.0.0.1';
if (!Number.isSafeInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

const uploadsDir = path.join(__dirname, '../uploads');
const uploadsAudioDir = path.join(uploadsDir, 'audio');
const uploadsImagesDir = path.join(uploadsDir, 'images');
const dataDir = path.join(__dirname, '../data');

[uploadsDir, uploadsAudioDir, uploadsImagesDir, dataDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const allowedOrigins = [
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'http://localhost:5173',
  'http://localhost:8088',
  'http://costar.us.ci',
  'https://costar.us.ci',
];
const extraWebOrigin = process.env.LEARNWEB_WEB_ORIGIN;
if (extraWebOrigin) {
  const parsed = new URL(extraWebOrigin);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== extraWebOrigin) {
    throw new Error('LEARNWEB_WEB_ORIGIN must be a single http(s) origin without a trailing slash');
  }
  allowedOrigins.push(extraWebOrigin);
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin) {
      callback(null, true);
      return;
    }
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS 策略不允许此来源'));
    }
  },
  credentials: true
}));

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // Remove server info
  res.removeHeader('X-Powered-By');
  next();
});

// Enhanced access logging
const accessLogs: Array<{
  id: number;
  ip: string;
  method: string;
  path: string;
  user_id: string | null;
  username: string | null;
  status: number;
  response_time: number;
  user_agent: string;
  referer: string;
  body_summary: string;
  created_at: string;
}> = [];
let logIdCounter = 0;

app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const originalEnd = res.end;

  res.end = function(...args: any[]) {
    const duration = Date.now() - start;
    const token = req.headers.authorization?.replace('Bearer ', '');
    let userId = null;
    let username = null;

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
        userId = decoded.userId || decoded.id;
        username = decoded.username;
      } catch {}
    }

    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
               req.ip || req.socket.remoteAddress || 'unknown';

    // Only log API requests
    if (req.path.startsWith('/api/')) {
      // Sanitize body (remove passwords, tokens)
      let bodySummary = '';
      if (req.body && (req.method === 'POST' || req.method === 'PUT')) {
        const sanitized = { ...req.body };
        delete sanitized.password;
        delete sanitized.currentPassword;
        delete sanitized.newPassword;
        delete sanitized.token;
        bodySummary = JSON.stringify(sanitized).substring(0, 200);
      }

      accessLogs.unshift({
        id: ++logIdCounter,
        ip,
        method: req.method,
        path: req.path,
        user_id: userId,
        username: username,
        status: res.statusCode,
        response_time: duration,
        user_agent: req.headers['user-agent'] || '',
        referer: req.headers.referer || '',
        body_summary: bodySummary,
        created_at: new Date().toISOString(),
      });

      if (accessLogs.length > 2000) {
        accessLogs.length = 2000;
      }
    }

    return originalEnd.apply(res, args as any);
  } as any;

  next();
});

app.use(morgan('dev'));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/uploads', express.static(uploadsDir));

app.use('/api/auth', rateLimiter, authRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api/users', usersRoutes);

// Access log endpoints (admin only)
const adminAuth = (req: Request, res: Response, next: NextFunction): void => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    res.status(401).json({ success: false, error: '请先登录' });
    return;
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    const user = db.prepare('SELECT role FROM users WHERE id = ?').get(decoded.userId || decoded.id) as any;
    if (!user || user.role !== 'admin') {
      res.status(403).json({ success: false, error: '需要管理员权限' });
      return;
    }
    (req as any).user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, error: '认证令牌无效' });
  }
};

app.get('/api/admin/logs', adminAuth, (req: Request, res: Response): void => {
  const { page = '1', limit = '50', ip, user_id, method, path: pathFilter } = req.query;
  const pageNum = parseInt(page as string) || 1;
  const limitNum = Math.min(100, parseInt(limit as string) || 50);

  let filtered = [...accessLogs];

  if (ip) filtered = filtered.filter(log => log.ip.includes(ip as string));
  if (user_id) filtered = filtered.filter(log => log.user_id === (user_id as string));
  if (method) filtered = filtered.filter(log => log.method === (method as string).toUpperCase());
  if (pathFilter) filtered = filtered.filter(log => log.path.includes(pathFilter as string));

  const total = filtered.length;
  const start = (pageNum - 1) * limitNum;
  const paginatedLogs = filtered.slice(start, start + limitNum);

  res.json({
    success: true,
    data: {
      logs: paginatedLogs,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
    }
  });
});

// Log statistics
app.get('/api/admin/logs/stats', adminAuth, (req: Request, res: Response): void => {
  const uniqueIPs = new Set(accessLogs.map(l => l.ip)).size;
  const uniqueUsers = new Set(accessLogs.filter(l => l.user_id).map(l => l.user_id)).size;
  const anonymousRequests = accessLogs.filter(l => !l.user_id).length;
  const totalRequests = accessLogs.length;

  // Average response time
  const avgResponseTime = totalRequests > 0
    ? Math.round(accessLogs.reduce((sum, l) => sum + (l.response_time || 0), 0) / totalRequests)
    : 0;

  // Top IPs
  const ipCounts: Record<string, number> = {};
  accessLogs.forEach(l => { ipCounts[l.ip] = (ipCounts[l.ip] || 0) + 1; });
  const topIPs = Object.entries(ipCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([ip, count]) => ({ ip, count }));

  // Top paths
  const pathCounts: Record<string, number> = {};
  accessLogs.forEach(l => { pathCounts[l.path] = (pathCounts[l.path] || 0) + 1; });
  const topPaths = Object.entries(pathCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([path, count]) => ({ path, count }));

  res.json({
    success: true,
    data: {
      uniqueIPs,
      uniqueUsers,
      anonymousRequests,
      totalRequests,
      avgResponseTime,
      topIPs,
      topPaths,
    }
  });
});

app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/voice', voiceRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: '服务器内部错误' });
});

initDatabase();

// Clean up expired rate limit records every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of loginAttempts.entries()) {
    if (now >= record.resetTime) {
      loginAttempts.delete(ip);
    }
  }
}, 5 * 60 * 1000);

app.listen(PORT, HOST, () => {
  console.log(`服务器已启动：${HOST}:${PORT}`);
});

export default app;
