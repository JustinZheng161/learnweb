import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { search, category, tags, page = '1', limit = '10', sort = 'newest' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string) || 10));
    const offset = (pageNum - 1) * limitNum;

    let whereClause = '';
    let params: any[] = [];

    if (req.user) {
      whereClause = 'WHERE (n.is_public = 1 OR n.user_id = ?)';
      params.push(req.user.id);
    } else {
      whereClause = 'WHERE n.is_public = 1';
    }

    if (search) {
      whereClause += " AND (n.title LIKE ? ESCAPE '!' OR n.content LIKE ? ESCAPE '!')";
      const searchTerm = `%${String(search).replace(/[!%_]/g, character => `!${character}`)}%`;
      params.push(searchTerm, searchTerm);
    }

    if (category) {
      whereClause += ' AND n.category = ?';
      params.push(category);
    }

    if (tags) {
      whereClause += ' AND n.tags LIKE ?';
      params.push(`%${tags}%`);
    }

    let orderBy = 'ORDER BY n.created_at DESC, n.id ASC';
    if (sort === 'popular') {
      orderBy = 'ORDER BY n.view_count DESC, n.created_at DESC, n.id ASC';
    } else if (sort === 'oldest') {
      orderBy = 'ORDER BY n.created_at ASC, n.id ASC';
    }

    const countSql = `SELECT COUNT(*) as total FROM notes n ${whereClause}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult.total;

    const sql = `
      SELECT n.*, u.username, u.avatar
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      ${whereClause}
      ${orderBy}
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

router.get('/popular', (req: Request, res: Response): void => {
  try {
    const { limit = '10' } = req.query;
    const limitNum = parseInt(limit as string) || 10;

    const notes = db.prepare(`
      SELECT n.*, u.username, u.avatar
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.is_public = 1
      ORDER BY n.view_count DESC
      LIMIT ?
    `).all(limitNum);

    res.json({ success: true, data: notes });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/user/:userId', (req: Request, res: Response): void => {
  try {
    const { userId } = req.params;
    const { page = '1', limit = '10' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 10;
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM notes WHERE user_id = ? AND is_public = 1').get(userId) as any;
    const total = countResult.total;

    const notes = db.prepare(`
      SELECT n.*, u.username, u.avatar
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.user_id = ? AND n.is_public = 1
      ORDER BY n.created_at DESC
      LIMIT ? OFFSET ?
    `).all(userId, limitNum, offset);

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

router.get('/:id', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const note = db.prepare(`
      SELECT n.*, u.username, u.avatar, u.bio as author_bio
      FROM notes n
      LEFT JOIN users u ON n.user_id = u.id
      WHERE n.id = ?
    `).get(id) as any;

    if (!note) {
      res.status(404).json({ success: false, error: '笔记不存在' });
      return;
    }

    if (!note.is_public && (!req.user || req.user.id !== note.user_id)) {
      res.status(403).json({ success: false, error: '无权访问此笔记' });
      return;
    }

    db.prepare('UPDATE notes SET view_count = view_count + 1 WHERE id = ?').run(id);
    note.view_count += 1;

    res.json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { title, content, category, tags, file_type, file_url, cover_image, is_public } = req.body;

    if (!title) {
      res.status(400).json({ success: false, error: '标题为必填项' });
      return;
    }

    const noteId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO notes (id, user_id, title, content, category, tags, file_type, file_url, cover_image, is_public, view_count, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
    `).run(
      noteId,
      req.user!.id,
      title,
      content || '',
      category || '',
      tags || '',
      file_type || 'markdown',
      file_url || '',
      cover_image || '',
      is_public !== undefined ? (is_public ? 1 : 0) : 1,
      now,
      now
    );

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(noteId);

    res.status(201).json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { title, content, category, tags, file_type, file_url, cover_image, is_public } = req.body;

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as any;
    if (!note) {
      res.status(404).json({ success: false, error: '笔记不存在' });
      return;
    }

    if (note.user_id !== req.user!.id) {
      res.status(403).json({ success: false, error: '无权修改此笔记' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE notes SET
        title = COALESCE(?, title),
        content = COALESCE(?, content),
        category = COALESCE(?, category),
        tags = COALESCE(?, tags),
        file_type = COALESCE(?, file_type),
        file_url = COALESCE(?, file_url),
        cover_image = COALESCE(?, cover_image),
        is_public = COALESCE(?, is_public),
        updated_at = ?
      WHERE id = ?
    `).run(
      title ?? null,
      content ?? null,
      category ?? null,
      tags ?? null,
      file_type ?? null,
      file_url ?? null,
      cover_image ?? null,
      is_public !== undefined ? (is_public ? 1 : 0) : null,
      now,
      id
    );

    const updatedNote = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
    res.json({ success: true, data: updatedNote });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as any;
    if (!note) {
      res.status(404).json({ success: false, error: '笔记不存在' });
      return;
    }

    if (note.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '无权删除此笔记' });
      return;
    }

    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '笔记已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
