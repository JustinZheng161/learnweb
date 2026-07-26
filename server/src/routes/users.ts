import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const user = db.prepare('SELECT id, username, avatar, bio, role, created_at FROM users WHERE id = ?').get(id) as any;
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    const noteCount = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id = ? AND is_public = 1').get(id) as any;
    const commentCount = db.prepare('SELECT COUNT(*) as count FROM comments WHERE user_id = ?').get(id) as any;
    const forumPostCount = db.prepare('SELECT COUNT(*) as count FROM forum_posts WHERE user_id = ?').get(id) as any;

    res.json({
      success: true,
      data: {
        ...user,
        stats: {
          note_count: noteCount.count,
          comment_count: commentCount.count,
          forum_post_count: forumPostCount.count
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/profile', authenticate, (req: Request, res: Response): void => {
  try {
    const { username, bio, avatar } = req.body;

    if (username) {
      const existing = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, req.user!.id);
      if (existing) {
        res.status(400).json({ success: false, error: '用户名已被占用' });
        return;
      }
    }

    db.prepare(`
      UPDATE users SET
        username = COALESCE(?, username),
        bio = COALESCE(?, bio),
        avatar = COALESCE(?, avatar),
        updated_at = datetime('now')
      WHERE id = ?
    `).run(
      username ?? null,
      bio ?? null,
      avatar ?? null,
      req.user!.id
    );

    const user = db.prepare('SELECT id, username, email, avatar, bio, role, created_at, updated_at FROM users WHERE id = ?').get(req.user!.id);

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/password', authenticate, async (req: Request, res: Response): Promise<void> => {
  try {
    const { old_password, new_password } = req.body;

    if (!old_password || !new_password) {
      res.status(400).json({ success: false, error: '旧密码和新密码为必填项' });
      return;
    }

    if (new_password.length < 6) {
      res.status(400).json({ success: false, error: '新密码长度至少为6位' });
      return;
    }

    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as any;
    const isValid = await bcrypt.compare(old_password, user.password_hash);
    if (!isValid) {
      res.status(400).json({ success: false, error: '旧密码错误' });
      return;
    }

    const newHash = await bcrypt.hash(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?').run(newHash, req.user!.id);

    res.json({ success: true, data: { message: '密码修改成功' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/:id/notes', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM notes WHERE user_id = ? AND is_public = 1').get(id) as any;
    const total = countResult.total;

    const notes = db.prepare(`
      SELECT n.*, u.username, u.avatar
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.user_id = ? AND n.is_public = 1
      ORDER BY n.created_at DESC
      LIMIT ? OFFSET ?
    `).all(id, limitNum, offset);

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

router.get('/:id/stats', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
    if (!user) {
      res.status(404).json({ success: false, error: '用户不存在' });
      return;
    }

    const noteCount = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id = ?').get(id) as any;
    const commentCount = db.prepare('SELECT COUNT(*) as count FROM comments WHERE user_id = ?').get(id) as any;
    const forumPostCount = db.prepare('SELECT COUNT(*) as count FROM forum_posts WHERE user_id = ?').get(id) as any;

    res.json({
      success: true,
      data: {
        note_count: noteCount.count,
        comment_count: commentCount.count,
        forum_post_count: forumPostCount.count
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user's comments
router.get('/:id/comments', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(50, parseInt(limit as string) || 20);
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM comments WHERE user_id = ?').get(id) as any;
    const total = countResult.total;

    const comments = db.prepare(`
      SELECT c.*, n.title as note_title
      FROM comments c
      LEFT JOIN notes n ON c.note_id = n.id
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC
      LIMIT ? OFFSET ?
    `).all(id, limitNum, offset);

    res.json({
      success: true,
      data: {
        comments,
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user's forum posts
router.get('/:id/forum-posts', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(50, parseInt(limit as string) || 20);
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM forum_posts WHERE user_id = ?').get(id) as any;
    const total = countResult.total;

    const posts = db.prepare(`
      SELECT fp.*
      FROM forum_posts fp
      WHERE fp.user_id = ?
      ORDER BY fp.created_at DESC
      LIMIT ? OFFSET ?
    `).all(id, limitNum, offset);

    res.json({
      success: true,
      data: {
        posts,
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user's voice notes
router.get('/:id/voice-notes', (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(50, parseInt(limit as string) || 20);
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM voice_notes WHERE user_id = ?').get(id) as any;
    const total = countResult.total;

    const voiceNotes = db.prepare(`
      SELECT vn.*, n.title as note_title
      FROM voice_notes vn
      LEFT JOIN notes n ON vn.note_id = n.id
      WHERE vn.user_id = ?
      ORDER BY vn.created_at DESC
      LIMIT ? OFFSET ?
    `).all(id, limitNum, offset);

    res.json({
      success: true,
      data: {
        voice_notes: voiceNotes,
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Toggle favorite (add/remove)
router.post('/:id/favorites', authenticate, (req: Request, res: Response): void => {
  try {
    const { item_id, item_type = 'note' } = req.body;
    const userId = req.params.id;
    const authUser = (req as any).user;

    if (authUser.userId !== userId && authUser.id !== userId) {
      res.status(403).json({ success: false, error: '无权操作' });
      return;
    }

    const existing = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND item_id = ? AND item_type = ?').get(userId, item_id, item_type);

    if (existing) {
      db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_id = ? AND item_type = ?').run(userId, item_id, item_type);
      res.json({ success: true, data: { favorited: false } });
    } else {
      const id = uuidv4();
      db.prepare('INSERT INTO favorites (id, user_id, item_id, item_type) VALUES (?, ?, ?, ?)').run(id, userId, item_id, item_type);
      res.json({ success: true, data: { favorited: true } });
    }
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Get user's favorites
router.get('/:id/favorites', authenticate, (req: Request, res: Response): void => {
  try {
    const userId = req.params.id;
    const { type = 'note', page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(50, parseInt(limit as string) || 20);
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM favorites WHERE user_id = ? AND item_type = ?').get(userId, type) as any;
    const total = countResult.total;

    let items: any[];
    if (type === 'note') {
      items = db.prepare(`
        SELECT f.id as favorite_id, f.created_at as favorited_at, n.*
        FROM favorites f
        JOIN notes n ON f.item_id = n.id
        WHERE f.user_id = ? AND f.item_type = 'note'
        ORDER BY f.created_at DESC
        LIMIT ? OFFSET ?
      `).all(userId, limitNum, offset);
    } else {
      items = db.prepare(`
        SELECT f.id as favorite_id, f.created_at as favorited_at, fp.*
        FROM favorites f
        JOIN forum_posts fp ON f.item_id = fp.id
        WHERE f.user_id = ? AND f.item_type = 'forum'
        ORDER BY f.created_at DESC
        LIMIT ? OFFSET ?
      `).all(userId, limitNum, offset);
    }

    res.json({
      success: true,
      data: {
        items,
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) }
      }
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

// Check if item is favorited
router.get('/:id/favorites/check', authenticate, (req: Request, res: Response): void => {
  try {
    const userId = req.params.id;
    const { item_id, item_type = 'note' } = req.query;

    const existing = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND item_id = ? AND item_type = ?').get(userId, item_id, item_type);

    res.json({
      success: true,
      data: { favorited: !!existing }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
