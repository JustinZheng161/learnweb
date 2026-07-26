import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/note/:noteId', optionalAuth, (req: Request, res: Response): void => {
  try {
    const { noteId } = req.params;

    const comments = db.prepare(`
      SELECT c.*, u.username, u.avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.note_id = ? AND c.parent_id IS NULL
      ORDER BY c.created_at DESC
    `).all(noteId) as any[];

    const commentsWithReplies = comments.map((comment: any) => {
      const replies = db.prepare(`
        SELECT c.*, u.username, u.avatar
        FROM comments c
        LEFT JOIN users u ON c.user_id = u.id
        WHERE c.parent_id = ?
        ORDER BY c.created_at ASC
      `).all(comment.id);

      let userLiked = false;
      if (req.user) {
        const like = db.prepare('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?').get(comment.id, req.user.id);
        userLiked = !!like;
      }

      const repliesWithLikeStatus = replies.map((reply: any) => {
        let replyLiked = false;
        if (req.user) {
          const like = db.prepare('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?').get(reply.id, req.user.id);
          replyLiked = !!like;
        }
        return { ...reply, isLiked: replyLiked };
      });

      return { ...comment, isLiked: userLiked, replies: repliesWithLikeStatus };
    });

    res.json({ success: true, data: commentsWithReplies });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { note_id, content, parent_id } = req.body;

    if (!note_id || !content) {
      res.status(400).json({ success: false, error: '笔记ID和内容为必填项' });
      return;
    }

    const note = db.prepare('SELECT id FROM notes WHERE id = ?').get(note_id);
    if (!note) {
      res.status(404).json({ success: false, error: '笔记不存在' });
      return;
    }

    if (parent_id) {
      const parentComment = db.prepare('SELECT id, note_id FROM comments WHERE id = ?').get(parent_id) as any;
      if (!parentComment) {
        res.status(404).json({ success: false, error: '父评论不存在' });
        return;
      }
      if (parentComment.note_id !== note_id) {
        res.status(400).json({ success: false, error: '父评论不属于该笔记' });
        return;
      }
    }

    const commentId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO comments (id, note_id, user_id, parent_id, content, like_count, created_at)
      VALUES (?, ?, ?, ?, ?, 0, ?)
    `).run(commentId, note_id, req.user!.id, parent_id || null, content, now);

    const comment = db.prepare(`
      SELECT c.*, u.username, u.avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(commentId);

    res.status(201).json({ success: true, data: comment });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.put('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content) {
      res.status(400).json({ success: false, error: '内容为必填项' });
      return;
    }

    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(id) as any;
    if (!comment) {
      res.status(404).json({ success: false, error: '评论不存在' });
      return;
    }

    if (comment.user_id !== req.user!.id) {
      res.status(403).json({ success: false, error: '无权修改此评论' });
      return;
    }

    db.prepare('UPDATE comments SET content = ? WHERE id = ?').run(content, id);

    const updatedComment = db.prepare(`
      SELECT c.*, u.username, u.avatar
      FROM comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(id);

    res.json({ success: true, data: updatedComment });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(id) as any;
    if (!comment) {
      res.status(404).json({ success: false, error: '评论不存在' });
      return;
    }

    if (comment.user_id !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, error: '无权删除此评论' });
      return;
    }

    db.prepare('DELETE FROM comments WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '评论已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/:id/like', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(id) as any;
    if (!comment) {
      res.status(404).json({ success: false, error: '评论不存在' });
      return;
    }

    const existingLike = db.prepare('SELECT id FROM comment_likes WHERE comment_id = ? AND user_id = ?').get(id, req.user!.id);

    if (existingLike) {
      db.prepare('DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?').run(id, req.user!.id);
      db.prepare('UPDATE comments SET like_count = MAX(0, like_count - 1) WHERE id = ?').run(id);
      const updated = db.prepare('SELECT like_count FROM comments WHERE id = ?').get(id) as any;
      res.json({ success: true, data: { liked: false, like_count: updated.like_count } });
    } else {
      const likeId = uuidv4();
      const now = new Date().toISOString();
      db.prepare('INSERT INTO comment_likes (id, comment_id, user_id, created_at) VALUES (?, ?, ?, ?)').run(likeId, id, req.user!.id, now);
      db.prepare('UPDATE comments SET like_count = like_count + 1 WHERE id = ?').run(id);
      const updated = db.prepare('SELECT like_count FROM comments WHERE id = ?').get(id) as any;
      res.json({ success: true, data: { liked: true, like_count: updated.like_count } });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
