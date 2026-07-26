import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      res.status(400).json({ success: false, error: '用户名、邮箱和密码为必填项' });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({ success: false, error: '密码长度至少为6位' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, error: '邮箱格式不正确' });
      return;
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existingUser) {
      res.status(400).json({ success: false, error: '邮箱或用户名已被注册' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    db.prepare(
      'INSERT INTO users (id, username, email, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\'), datetime(\'now\'))'
    ).run(userId, username, email, passwordHash, 'user');

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ success: false, error: '服务器配置错误' });
      return;
    }
    const token = jwt.sign(
      { id: userId, username, email, role: 'user' },
      secret,
      { expiresIn: '7d' }
    );

    const user = db.prepare('SELECT id, username, email, avatar, bio, role, created_at, updated_at FROM users WHERE id = ?').get(userId);

    res.status(201).json({
      success: true,
      data: { token, user }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// 支持用户名/邮箱/手机号登录
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { account, password } = req.body;

    if (!account || !password) {
      res.status(400).json({ success: false, error: '请输入账号和密码' });
      return;
    }

    // 支持通过用户名、邮箱、手机号查找用户
    const user = db.prepare(
      'SELECT * FROM users WHERE email = ? OR username = ? OR phone = ?'
    ).get(account, account, account) as any;

    if (!user) {
      res.status(401).json({ success: false, error: '账号或密码错误' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      res.status(401).json({ success: false, error: '账号或密码错误' });
      return;
    }

    if (user.role === 'banned') {
      res.status(403).json({ success: false, error: '该账号已被封禁，如有疑问请联系管理员' });
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ success: false, error: '服务器配置错误' });
      return;
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      secret,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          bio: user.bio,
          role: user.role,
          created_at: user.created_at,
          updated_at: user.updated_at
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/me', authenticate, (req: Request, res: Response): void => {
  try {
    const user = db.prepare('SELECT id, username, email, phone, avatar, bio, role, created_at, updated_at FROM users WHERE id = ?').get(req.user!.id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/refresh', authenticate, (req: Request, res: Response): void => {
  try {
    const user = db.prepare('SELECT id, username, email, role FROM users WHERE id = ?').get(req.user!.id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({ success: false, error: '服务器配置错误' });
      return;
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, role: user.role },
      secret,
      { expiresIn: '7d' }
    );

    res.json({ success: true, data: { token } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
