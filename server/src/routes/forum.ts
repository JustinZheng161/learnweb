import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

const FORUM_CATEGORIES = ['学习交流', '资源共享', '问题求助', '经验分享', '技术讨论', '其他'];

router.get('/categories', (_req: Request, res: Response): void => {
  res.json({ success: true, data: FORUM_CATEGORIES });
});

router.get('/', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { category, search, page = '1', limit = '20', sort = 'newest' } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
    const offset = (pageNum - 1) * limitNum;

    let whereClauses: string[] = [];
    let params: any[] = [];

    if (category) {
      whereClauses.push('p.category = ?');
      params.push(category);
    }

    if (search) {
      whereClauses.push("(p.title LIKE ? ESCAPE '!' OR p.content LIKE ? ESCAPE '!')");
      const searchTerm = `%${String(search).replace(/[!%_]/g, character => `!${character}`)}%`;
      params.push(searchTerm, searchTerm);
    }

    const whereStr = whereClauses.length > 0 ? 'WHERE ' + whereClauses.join(' AND ') : '';

    let orderBy = 'ORDER BY p.is_pinned DESC, p.created_at DESC, p.id ASC';
    if (sort === 'hottest') {
      orderBy = 'ORDER BY p.is_pinned DESC, p.reply_count DESC, p.view_count DESC, p.created_at DESC, p.id ASC';
    }

    const countSql = `SELECT COUNT(*) as total FROM forum_posts p ${whereStr}`;
    const countResult = db.prepare(countSql).get(...params) as any;
    const total = countResult.total;

    const sql = `
      SELECT p.*, u.username, u.avatar
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      ${whereStr}
      ${orderBy}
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

router.get('/:id', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare(`
      SELECT p.*, u.username, u.avatar, u.bio as author_bio
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(id) as any;

    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    db.prepare('UPDATE forum_posts SET view_count = view_count + 1 WHERE id = ?').run(id);
    post.view_count += 1;

    res.json({ success: true, data: post });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { title, content, category, tags } = req.body;

    if (!title || !content) {
      res.status(400).json({ success: false, error: '标题和内容为必填项' });
      return;
    }

    if (category && !FORUM_CATEGORIES.includes(category)) {
      res.status(400).json({ success: false, error: '无效的分类' });
      return;
    }

    const postId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO forum_posts (id, user_id, title, content, category, tags, view_count, reply_count, is_pinned, is_locked, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, ?, ?)
    `).run(postId, req.user!.id, title, content, category || '', tags || '', now, now);

    const post = db.prepare(`
      SELECT p.*, u.username, u.avatar
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(postId);

    res.status(201).json({ success: true, data: post });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { title, content, category, tags } = req.body;

    const post = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    if (post.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '无权修改此帖子' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`
      UPDATE forum_posts SET
        title = COALESCE(?, title),
        content = COALESCE(?, content),
        category = COALESCE(?, category),
        tags = COALESCE(?, tags),
        updated_at = ?
      WHERE id = ?
    `).run(
      title ?? null,
      content ?? null,
      category ?? null,
      tags ?? null,
      now,
      id
    );

    const updatedPost = db.prepare(`
      SELECT p.*, u.username, u.avatar
      FROM forum_posts p
      LEFT JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `).get(id);

    res.json({ success: true, data: updatedPost });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    if (post.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '无权删除此帖子' });
      return;
    }

    db.prepare('DELETE FROM forum_posts WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '帖子已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.get('/:id/replies', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const post = db.prepare('SELECT id FROM forum_posts WHERE id = ?').get(id);
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    const topLevelReplies = db.prepare(`
      SELECT r.*, u.username, u.avatar
      FROM forum_replies r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.post_id = ? AND r.parent_id IS NULL
      ORDER BY r.created_at ASC
    `).all(id) as any[];

    const repliesWithChildren = topLevelReplies.map((reply: any) => {
      const children = db.prepare(`
        SELECT r.*, u.username, u.avatar
        FROM forum_replies r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.parent_id = ?
        ORDER BY r.created_at ASC
      `).all(reply.id);

      let userLiked = false;
      if (req.user) {
        const like = db.prepare('SELECT id FROM forum_reply_likes WHERE reply_id = ? AND user_id = ?').get(reply.id, req.user.id);
        userLiked = !!like;
      }

      const childrenWithLikeStatus = children.map((child: any) => {
        let childLiked = false;
        if (req.user) {
          const like = db.prepare('SELECT id FROM forum_reply_likes WHERE reply_id = ? AND user_id = ?').get(child.id, req.user.id);
          childLiked = !!like;
        }
        return { ...child, isLiked: childLiked };
      });

      return { ...reply, isLiked: userLiked, replies: childrenWithLikeStatus };
    });

    res.json({ success: true, data: repliesWithChildren });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/:id/replies', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { content, parent_id } = req.body;

    if (!content) {
      res.status(400).json({ success: false, error: '内容为必填项' });
      return;
    }

    const post = db.prepare('SELECT id, is_locked FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    if (post.is_locked) {
      res.status(403).json({ success: false, error: '帖子已锁定，无法回复' });
      return;
    }

    if (parent_id) {
      const parentReply = db.prepare('SELECT id, post_id FROM forum_replies WHERE id = ?').get(parent_id) as any;
      if (!parentReply) {
        res.status(404).json({ success: false, error: '父回复不存在' });
        return;
      }
      if (parentReply.post_id !== id) {
        res.status(400).json({ success: false, error: '父回复不属于该帖子' });
        return;
      }
    }

    const replyId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO forum_replies (id, post_id, user_id, parent_id, content, like_count, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(replyId, id, req.user!.id, parent_id || null, content, now);

    db.prepare('UPDATE forum_posts SET reply_count = reply_count + 1, updated_at = ? WHERE id = ?').run(now, id);

    const reply = db.prepare(`
      SELECT r.*, u.username, u.avatar
      FROM forum_replies r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.id = ?
    `).get(replyId);

    res.status(201).json({ success: true, data: reply });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/replies/:replyId/like', authenticate, (req: Request, res: Response): void => {
  try {
    const { replyId } = req.params;

    const reply = db.prepare('SELECT * FROM forum_replies WHERE id = ?').get(replyId) as any;
    if (!reply) {
      res.status(404).json({ success: false, error: '回复不存在' });
      return;
    }

    const existingLike = db.prepare('SELECT id FROM forum_reply_likes WHERE reply_id = ? AND user_id = ?').get(replyId, req.user!.id);

    if (existingLike) {
      db.prepare('DELETE FROM forum_reply_likes WHERE reply_id = ? AND user_id = ?').run(replyId, req.user!.id);
      db.prepare('UPDATE forum_replies SET like_count = MAX(0, like_count - 1) WHERE id = ?').run(replyId);
      const updated = db.prepare('SELECT like_count FROM forum_replies WHERE id = ?').get(replyId) as any;
      res.json({ success: true, data: { liked: false, like_count: updated.like_count } });
    } else {
      const likeId = uuidv4();
      const now = new Date().toISOString();
      db.prepare('INSERT INTO forum_reply_likes (id, reply_id, user_id, created_at) VALUES (?, ?, ?, ?)').run(likeId, replyId, req.user!.id, now);
      db.prepare('UPDATE forum_replies SET like_count = like_count + 1 WHERE id = ?').run(replyId);
      const updated = db.prepare('SELECT like_count FROM forum_replies WHERE id = ?').get(replyId) as any;
      res.json({ success: true, data: { liked: true, like_count: updated.like_count } });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/:id/pin', authenticate, (req: Request, res: Response): void => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '需要管理员权限' });
      return;
    }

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

router.put('/:id/lock', authenticate, (req: Request, res: Response): void => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '需要管理员权限' });
      return;
    }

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

router.post('/:id/translate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { target_lang = 'en' } = req.body;

    const post = db.prepare('SELECT content FROM forum_posts WHERE id = ?').get(id) as any;
    if (!post) {
      res.status(404).json({ success: false, error: '帖子不存在' });
      return;
    }

    const text = post.content.substring(0, 1000);

    const langPair = target_lang === 'en' ? 'zh|en' : 'en|zh';
    const encodedText = encodeURIComponent(text);
    const url = `https://api.mymemory.translated.net/get?q=${encodedText}&langpair=${langPair}`;

    const https = require('https');
    const fetchTranslation = () => new Promise((resolve, reject) => {
      https.get(url, (response: any) => {
        let data = '';
        response.on('data', (chunk: any) => { data += chunk; });
        response.on('end', () => {
          try {
            const result = JSON.parse(data);
            resolve(result.responseData?.translatedText || text);
          } catch {
            resolve(text);
          }
        });
      }).on('error', () => resolve(text));
    });

    const translated = await fetchTranslation();

    res.json({
      success: true,
      data: { translated }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '翻译失败' });
  }
});

export default router;
