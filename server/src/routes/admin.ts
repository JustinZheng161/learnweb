import { Router, Request, Response } from 'express';
import { db } from '../database';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/dashboard', (_req: Request, res: Response): void => {
  try {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
    const totalNotes = db.prepare('SELECT COUNT(*) as count FROM notes').get() as any;
    const totalComments = db.prepare('SELECT COUNT(*) as count FROM comments').get() as any;
    const totalPosts = db.prepare('SELECT COUNT(*) as count FROM forum_posts').get() as any;

    const today = new Date().toISOString().split('T')[0];
    const newUsersToday = db.prepare('SELECT COUNT(*) as count FROM users WHERE date(created_at) = ?').get(today) as any;
    const newNotesToday = db.prepare('SELECT COUNT(*) as count FROM notes WHERE date(created_at) = ?').get(today) as any;

    res.json({
      success: true,
      data: {
        total_users: totalUsers.count,
        total_notes: totalNotes.count,
        total_comments: totalComments.count,
        total_posts: totalPosts.count,
        new_users_today: newUsersToday.count,
        new_notes_today: newNotesToday.count
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/users', (req: Request, res: Response): void => {
  try {
    const { search, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    let whereClause = '';
    let params: any[] = [];

    if (search) {
      whereClause = 'WHERE username LIKE ? OR email LIKE ?';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    const countSql = `SELECT COUNT(*) as total FROM users ${whereClause}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult.total;

    const sql = `
      SELECT id, username, email, avatar, bio, role, created_at, updated_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(limitNum, offset);

    const users = db.prepare(sql).all(...params);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/users/:id/role', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['user', 'admin'].includes(role)) {
      res.status(400).json({ success: false, error: '无效的角色，可选: user, admin' });
      return;
    }

    const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    db.prepare('UPDATE users SET role = ?, updated_at = datetime(\'now\') WHERE id = ?').run(role, id);

    const updatedUser = db.prepare('SELECT id, username, email, avatar, bio, role, created_at, updated_at FROM users WHERE id = ?').get(id);
    res.json({ success: true, data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/users/:id/ban', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    if (user.role === 'admin') {
      res.status(400).json({ success: false, error: '无法封禁管理员账户' });
      return;
    }

    const newRole = user.role === 'banned' ? 'user' : 'banned';
    db.prepare('UPDATE users SET role = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newRole, id);

    const updatedUser = db.prepare('SELECT id, username, email, avatar, bio, role, created_at, updated_at FROM users WHERE id = ?').get(id);
    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/users/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const user = db.prepare('SELECT id, role FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    if (user.role === 'admin') {
      res.status(400).json({ success: false, error: '无法删除管理员账户' });
      return;
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '用户已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/notes', (req: Request, res: Response): void => {
  try {
    const { search, category, user_id, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    let whereClauses: string[] = [];
    let params: any[] = [];

    if (search) {
      whereClauses.push('(n.title LIKE ? OR n.content LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (category) {
      whereClauses.push('n.category = ?');
      params.push(category);
    }

    if (user_id) {
      whereClauses.push('n.user_id = ?');
      params.push(user_id);
    }

    const whereStr = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSql = `SELECT COUNT(*) as total FROM notes n ${whereStr}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult.total;

    const sql = `
      SELECT n.*, u.username, u.email
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      ${whereStr}
      ORDER BY n.created_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(limitNum, offset);

    const notes = db.prepare(sql).all(...params);

    res.json({
      success: true,
      data: {
        notes,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/notes/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const note = db.prepare('SELECT id FROM notes WHERE id = ?').get(id);
    if (!note) {
      res.status(404).json({ success: false, error: '笔记不存在' });
      return;
    }

    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '笔记已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/comments', (req: Request, res: Response): void => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM comments').get() as any;
    const total = countResult.total;

    const comments = db.prepare(`
      SELECT c.*, u.username, u.email, n.title as note_title
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN notes n ON c.note_id = n.id
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `).all(limitNum, offset);

    res.json({
      success: true,
      data: {
        comments,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/comments/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const comment = db.prepare('SELECT id FROM comments WHERE id = ?').get(id);
    if (!comment) {
      res.status(404).json({ success: false, error: '评论不存在' });
      return;
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '评论已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/forum', (req: Request, res: Response): void => {
  try {
    const { search, category, page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    let whereClauses: string[] = [];
    let params: any[] = [];

    if (search) {
      whereClauses.push('(p.title LIKE ? OR p.content LIKE ?)');
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    if (category) {
      whereClauses.push('p.category = ?');
      params.push(category);
    }

    const whereStr = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    const countSql = `SELECT COUNT(*) as total FROM forum_posts p ${whereStr}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult.total;

    const sql = `
      SELECT p.*, u.username, u.email
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      ${whereStr}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(limitNum, offset);

    const posts = db.prepare(sql).all(...params);

    res.json({
      success: true,
      data: {
        posts,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/forum/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT id FROM forum_posts WHERE id = ?').get(id);
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    db.prepare('DELETE FROM forum_posts WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '帖子已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/forum/:id/pin', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    const newPinned = post.is_pinned ? 0 : 1;
    db.prepare('UPDATE forum_posts SET is_pinned = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newPinned, id);

    const updatedPost = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id);
    res.json({ success: true, data: updatedPost });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// 管理员重置用户密码
router.put('/users/:id/reset-password', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      res.status(400).json({ success: false, error: '新密码长度至少为6位' });
      return;
    }

    const user = db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    if (user.role === 'admin') {
      res.status(400).json({ success: false, error: '无法重置管理员密码' });
      return;
    }

    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash(newPassword, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(passwordHash, id);

    res.json({ success: true, data: { message: `用户 ${user.username} 的密码已重置` } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/forum/:id/lock', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    const newLocked = post.is_locked ? 0 : 1;
    db.prepare('UPDATE forum_posts SET is_locked = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newLocked, id);

    const updatedPost = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id);
    res.json({ success: true, data: updatedPost });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
