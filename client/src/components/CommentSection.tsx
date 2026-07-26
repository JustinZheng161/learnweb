import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { comments, upload } from '../services/api';
import { Comment } from '../types';
import { Heart, MessageCircle, Send, User, Trash2, Image, X, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface CommentSectionProps {
  noteId: string;
}

export default function CommentSection({ noteId }: CommentSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const [commentList, setCommentList] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [attachedImage, setAttachedImage] = useState('');

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const result = await upload.uploadImage(file);
      setAttachedImage(result.url);
    } catch (err) {
      alert('图片上传失败');
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [noteId]);

  const mapCommentAuthor = (c: any): Comment => ({
    ...c,
    author: c.author || (c.username ? { id: c.user_id, username: c.username, avatar: c.avatar, email: '', role: '', created_at: '' } : undefined),
    replies: c.replies?.map(mapCommentAuthor),
  });

  const fetchComments = async () => {
    try {
      setLoading(true);
      const data = await comments.getComments(noteId);
      setCommentList((data as any[]).map(mapCommentAuthor));
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() && !attachedImage) return;

    try {
      const comment = await comments.createComment({
        note_id: noteId,
        content: newComment.trim() + (attachedImage ? `\n\n![图片](${attachedImage})` : ''),
      });
      setCommentList(prev => [comment, ...prev]);
      setNewComment('');
      setAttachedImage('');
    } catch (error) {
      console.error('Failed to create comment:', error);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyContent.trim()) return;

    try {
      const reply = await comments.createComment({
        note_id: noteId,
        content: replyContent.trim(),
        parent_id: parentId,
      });
      setCommentList(prev =>
        prev.map((c) => {
          if (c.id === parentId) {
            return { ...c, replies: [...(c.replies || []), reply] };
          }
          return c;
        })
      );
      setReplyTo(null);
      setReplyContent('');
    } catch (error) {
      console.error('Failed to create reply:', error);
    }
  };

  const handleLike = async (commentId: string) => {
    if (!isAuthenticated) return;
    try {
      const result = await comments.likeComment(commentId);
      setCommentList(
        commentList.map((c) => {
          if (c.id === commentId) {
            return { ...c, like_count: result.like_count, isLiked: !c.isLiked };
          }
          if (c.replies) {
            return {
              ...c,
              replies: c.replies.map((r) =>
                r.id === commentId
                  ? { ...r, like_count: result.like_count, isLiked: !r.isLiked }
                  : r
              ),
            };
          }
          return c;
        })
      );
    } catch (error) {
      console.error('Failed to like comment:', error);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!window.confirm('确定要删除这条评论吗？')) return;
    try {
      await comments.deleteComment(commentId);
      setCommentList(prev =>
        prev
          .filter((c) => c.id !== commentId)
          .map((c) => ({
            ...c,
            replies: c.replies?.filter((r) => r.id !== commentId),
          }))
      );
    } catch (error) {
      console.error('Failed to delete comment:', error);
    }
  };

  const renderComment = (comment: Comment, isReply = false) => (
    <div
      key={comment.id}
      className={`${isReply ? 'ml-12 mt-3' : 'py-4 border-b border-gray-100 last:border-b-0'}`}
    >
      <div className="flex items-start space-x-3">
        {comment.author?.avatar ? (
          <img
            src={comment.author.avatar}
            alt={comment.author.username}
            className="h-8 w-8 rounded-full object-cover flex-shrink-0"
          />
        ) : (
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center flex-shrink-0">
            <span className="text-sm font-bold text-white">{(comment.author?.username || 'U')[0].toUpperCase()}</span>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-900">
              {comment.author?.username || '匿名用户'}
            </span>
            <span className="text-xs text-gray-400">
              {formatDistanceToNow(new Date(comment.created_at), {
                addSuffix: true,
                locale: zhCN,
              })}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-700 whitespace-pre-wrap">{comment.content}</p>
          {comment.content.includes('![') && (
            <div className="mt-2">
              {comment.content.match(/!\[.*?\]\((.*?)\)/g)?.map((img, i) => {
                const url = img.match(/\((.*?)\)/)?.[1];
                return url ? (
                  <img key={i} src={url} alt="评论图片" className="max-w-xs rounded-lg border border-gray-200 mt-1 cursor-pointer hover:opacity-90" onClick={() => window.open(url, '_blank')} />
                ) : null;
              })}
            </div>
          )}
          <div className="mt-2 flex items-center space-x-4">
            <button
              onClick={() => handleLike(comment.id)}
              className={`flex items-center space-x-1 text-xs transition-colors ${
                comment.isLiked
                  ? 'text-red-500'
                  : 'text-gray-400 hover:text-red-500'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${comment.isLiked ? 'fill-current' : ''}`} />
              <span>{comment.like_count || 0}</span>
            </button>
            {!isReply && (
              <button
                onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
                className="flex items-center space-x-1 text-xs text-gray-400 hover:text-primary-500 transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>回复</span>
              </button>
            )}
            {user && (user.id === comment.user_id || user.role === 'admin') && (
              <button
                onClick={() => handleDelete(comment.id)}
                className="flex items-center space-x-1 text-xs text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>删除</span>
              </button>
            )}
          </div>

          {/* Reply form */}
          {replyTo === comment.id && (
            <div className="mt-3">
              <div className="flex items-start space-x-2">
                <textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="写下你的回复..."
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={2}
                />
                <button
                  onClick={() => handleSubmitReply(comment.id)}
                  disabled={!replyContent.trim()}
                  className="p-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Nested replies (max 2 levels) */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-2">
              {comment.replies.map((reply) => renderComment(reply, true))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-start space-x-3 animate-pulse">
            <div className="h-8 w-8 rounded-full bg-gray-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-gray-200 rounded w-1/4" />
              <div className="h-3 bg-gray-200 rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        评论 ({commentList.length})
      </h3>

      {/* New comment form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmitComment} className="mb-6">
          <div className="flex items-start space-x-3">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="h-8 w-8 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                <User className="h-4 w-4 text-primary-600" />
              </div>
            )}
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="写下你的评论..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={3}
              />
              {attachedImage && (
                <div className="relative inline-block mt-2">
                  <img src={attachedImage} alt="附件" className="max-h-32 rounded-lg border border-gray-200" />
                  <button
                    type="button"
                    onClick={() => setAttachedImage('')}
                    className="absolute -top-2 -right-2 p-0.5 bg-red-500 text-white rounded-full"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
              <div className="mt-2 flex items-center justify-between">
                <label className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 hover:text-primary-500 cursor-pointer transition-colors">
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Image className="h-4 w-4" />
                  )}
                  <span>图片</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                <button
                  type="submit"
                  disabled={!newComment.trim() && !attachedImage}
                  className="px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                >
                  <Send className="h-4 w-4" />
                  <span>发表评论</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center">
          <p className="text-sm text-gray-500">
            请先 <Link to="/login" className="text-primary-500 hover:underline">登录</Link> 后发表评论
          </p>
        </div>
      )}

      {/* Comments list */}
      <div>
        {commentList.length === 0 ? (
          <div className="text-center py-8">
            <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">暂无评论，快来发表第一条评论吧！</p>
          </div>
        ) : (
          commentList.map((comment) => renderComment(comment))
        )}
      </div>
    </div>
  );
}
