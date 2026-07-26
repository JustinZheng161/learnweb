import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../database';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 20;
    const offset = (pageNum - 1) * limitNum;

    const countResult = db.prepare('SELECT COUNT(*) as total FROM voice_notes WHERE user_id = ?').get(req.user!.id) as any;
    const total = countResult.total;

    const voiceNotes = db.prepare(`
      SELECT vn.*, n.title as linked_note_title
      FROM voice_notes vn
      LEFT JOIN notes n ON vn.note_id = n.id
      WHERE vn.user_id = ?
      ORDER BY vn.created_at DESC
      LIMIT ? OFFSET ?
    `).all(req.user!.id, limitNum, offset);

    res.json({
      success: true,
      data: {
        voice_notes: voiceNotes,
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

router.post('/', authenticate, (req: Request, res: Response): void => {
  try {
    const { title, audio_url, transcription, duration, note_id } = req.body;

    if (!title || !audio_url) {
      res.status(400).json({ success: false, error: '标题和音频URL为必填项' });
      return;
    }

    if (note_id) {
      const note = db.prepare('SELECT id FROM notes WHERE id = ?').get(note_id);
      if (!note) {
        res.status(404).json({ success: false, error: '关联笔记不存在' });
        return;
      }
    }

    const voiceNoteId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO voice_notes (id, note_id, user_id, title, audio_url, transcription, duration, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      voiceNoteId,
      note_id || null,
      req.user!.id,
      title,
      audio_url,
      transcription || null,
      duration || null,
      now
    );

    const voiceNote = db.prepare('SELECT * FROM voice_notes WHERE id = ?').get(voiceNoteId);

    res.status(201).json({ success: true, data: voiceNote });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.delete('/:id', authenticate, (req: Request, res: Response): void => {
  try {
    const { id } = req.params;

    const voiceNote = db.prepare('SELECT * FROM voice_notes WHERE id = ?').get(id) as any;
    if (!voiceNote) {
      res.status(404).json({ success: false, error: '语音笔记不存在' });
      return;
    }

    if (voiceNote.user_id !== req.user!.id) {
      res.status(403).json({ success: false, error: '无权删除此语音笔记' });
      return;
    }

    db.prepare('DELETE FROM voice_notes WHERE id = ?').run(id);
    res.json({ success: true, data: { message: '语音笔记已删除' } });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

router.post('/transcribe', authenticate, (req: Request, res: Response): void => {
  try {
    const { audio_url } = req.body;

    if (!audio_url) {
      res.status(400).json({ success: false, error: '音频URL为必填项' });
      return;
    }

    const mockTranscription = '这是一段模拟的语音转文字结果。实际使用中需要接入语音识别服务（如 Google Speech-to-Text、百度语音识别等）来实现真实的语音转文字功能。';

    res.json({
      success: true,
      data: {
        transcription: mockTranscription,
        confidence: 0.95,
        language: 'zh-CN'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '服务器内部错误' });
  }
});

export default router;
