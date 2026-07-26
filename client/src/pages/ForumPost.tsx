import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { forum } from '../services/api';
import { ForumPost as ForumPostType, ForumReply } from '../types';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import ShareModal from '../components/ShareModal';
import {
  User,
  Calendar,
  Eye,
  MessageSquare,
  Heart,
  Pin,
  Lock,
  Send,
  ArrowLeft,
  Loader2,
  Trash2,
  Share2,
  Languages,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function ForumPost() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();
  const { locale } = useI18n();
  const navigate = useNavigate();
  const [post, setPost] = useState<ForumPostType | null>(null);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyContent, setReplyContent] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyToContent, setReplyToContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [translatedContent, setTranslatedContent] = useState('');
  const [translating, setTranslating] = useState(false);

  const isNewPost = !id;

  useEffect(() => {
    if (id) {
      fetchPost(id);
      fetchReplies(id);
    } else {
      setIsCreating(true);
      setLoading(false);
    }
  }, [id]);

  const fetchPost = async (postId: string) => {
    try {
      const data = await forum.getPost(postId);
      setPost(data);
    } catch (err: any) {
      setError(err.message || '加载帖子失败');
    }
  };

  const fetchReplies = async (postId: string) => {
    try {
      const data = await forum.getReplies(postId);
      setReplies(data);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReply = async () => {
    if (!replyContent.trim() || !id) return;
    setSubmitting(true);
    try {
      const reply = await forum.createReply(id, {
        content: replyContent.trim(),
      });
      setReplies([...replies, reply]);
      setReplyContent('');
    } catch (err: any) {
      alert(err.message || '回复失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitNestedReply = async (parentId: string) => {
    if (!replyToContent.trim() || !id) return;
    setSubmitting(true);
    try {
      const reply = await forum.createReply(id, {
        content: replyToContent.trim(),
        parent_id: parentId,
      });
      setReplies(
        replies.map((r) => {
          if (r.id === parentId) {
            return { ...r, replies: [...(r.replies || []), reply] };
          }
          return r;
        })
      );
      setReplyTo(null);
      setReplyToContent('');
    } catch (err: any) {
      alert(err.message || '回复失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikeReply = async (replyId: string) => {
    if (!isAuthenticated) return;
    try {
      const result = await forum.likeReply(replyId);
      setReplies(
        replies.map((r) => {
          if (r.id === replyId) {
            return { ...r, like_count: result.like_count, isLiked: !r.isLiked };
          }
          if (r.replies) {
            return {
              ...r,
              replies: r.replies.map((nr) =>
                nr.id === replyId
                  ? { ...nr, like_count: result.like_count, isLiked: !nr.isLiked }
                  : nr
              ),
            };
          }
          return r;
        })
      );
    } catch (err) {
      console.error('Failed to like reply:', err);
    }
  };

  const handlePin = async () => {
    if (!id || !post) return;
    try {
      const updated = await forum.pinPost(id);
      setPost(updated);
    } catch (err: any) {
      alert(err.message || '操作失败');
    }
  };

  const handleLock = async () => {
    if (!id || !post) return;
    try {
      const updated = await forum.lockPost(id);
      setPost(updated);
    } catch (err: any) {
      alert(err.message || '操作失败');
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('确定要删除这个帖子吗？')) return;
    try {
      await forum.deletePost(id);
      navigate('/forum');
    } catch (err: any) {
      alert(err.message || '删除失败');
    }
  };

  const handleTranslate = async () => {
    if (!post) return;
    if (translatedContent) {
      setTranslatedContent('');
      return;
    }
    setTranslating(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/forum/${post.id}/translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ target_lang: locale === 'zh' ? 'en' : 'zh' }),
      });
      const data = await response.json();
      if (data.success) {
        setTranslatedContent(data.data.translated);
      }
    } catch {
      alert('翻译失败');
    } finally {
      setTranslating(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      setError('请填写标题和内容');
      return;
    }
    setSubmitting(true);
    try {
      const created = await forum.createPost({
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory || undefined,
      });
      navigate(`/forum/${created.id}`);
    } catch (err: any) {
      setError(err.message || '发布失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-3/4" />
          <div className="h-4 bg-gray-200 rounded w-1/4" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  // Create new post
  if (isNewPost) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">发布新帖子</h1>
        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
            {error}
          </div>
        )}
        <form onSubmit={handleCreatePost} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="输入帖子标题"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">分类</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="input-field"
            >
              <option value="">选择分类</option>
              <option value="学习交流">学习交流</option>
              <option value="问题求助">问题求助</option>
              <option value="资源分享">资源分享</option>
              <option value="项目合作">项目合作</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">内容</label>
            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="输入帖子内容（支持 Markdown）"
              className="input-field"
              rows={12}
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button type="button" onClick={() => navigate('/forum')} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={submitting} className="btn-primary flex items-center space-x-2">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>发布</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">帖子不存在</h2>
        <Link to="/forum" className="btn-primary">返回论坛</Link>
      </div>
    );
  }

  const isAdmin = user?.role === 'admin';
  const isOwner = user?.id === post.user_id;

  const renderReply = (reply: ForumReply, isNested = false) => (
    <div
      key={reply.id}
      className={`${isNested ? 'ml-12 mt-3' : 'py-4 border-b border-gray-100 last:border-b-0'}`}
    >
      <div className="flex items-start space-x-3">
        {reply.author?.avatar ? (
          <img src={reply.author.avatar} alt="" className="h-8 w-8 rounded-full object-cover flex-shrink-0" />
        ) : (
          <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
            <User className="h-4 w-4 text-gray-500" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-900">
              {reply.author?.username || '匿名'}
            </span>
            <span className="text-xs text-gray-400">
              {formatDistanceToNow(new Date(reply.created_at), { addSuffix: true, locale: zhCN })}
            </span>
          </div>
          <div className="mt-2 prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
              {reply.content}
            </ReactMarkdown>
          </div>
          <div className="mt-2 flex items-center space-x-4">
            <button
              onClick={() => handleLikeReply(reply.id)}
              className={`flex items-center space-x-1 text-xs ${
                reply.isLiked ? 'text-red-500' : 'text-gray-400 hover:text-red-500'
              } transition-colors`}
            >
              <Heart className={`h-3.5 w-3.5 ${reply.isLiked ? 'fill-current' : ''}`} />
              <span>{reply.like_count || 0}</span>
            </button>
            {!isNested && (
              <button
                onClick={() => setReplyTo(replyTo === reply.id ? null : reply.id)}
                className="flex items-center space-x-1 text-xs text-gray-400 hover:text-primary-500 transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>回复</span>
              </button>
            )}
          </div>
          {replyTo === reply.id && (
            <div className="mt-3 flex items-start space-x-2">
              <textarea
                value={replyToContent}
                onChange={(e) => setReplyToContent(e.target.value)}
                placeholder="写下你的回复..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500"
                rows={2}
              />
              <button
                onClick={() => handleSubmitNestedReply(reply.id)}
                disabled={!replyToContent.trim()}
                className="p-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          )}
          {reply.replies && reply.replies.map((nr) => renderReply(nr, true))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back */}
      <button
        onClick={() => navigate('/forum')}
        className="flex items-center space-x-1 text-sm text-gray-500 hover:text-primary-500 mb-6 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>返回论坛</span>
      </button>

      {/* Post */}
      <article className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 md:p-8">
          {/* Status badges */}
          <div className="flex items-center space-x-2 mb-3">
            {post.is_pinned ? (
              <span className="flex items-center space-x-1 text-xs text-orange-500 font-medium bg-orange-50 px-2 py-0.5 rounded-full">
                <Pin className="h-3 w-3" />
                <span>置顶</span>
              </span>
            ) : null}
            {post.is_locked ? (
              <span className="flex items-center space-x-1 text-xs text-gray-400 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
                <Lock className="h-3 w-3" />
                <span>已锁定</span>
              </span>
            ) : null}
            {post.category && (
              <span className="px-2 py-0.5 bg-primary-50 text-primary-600 text-xs rounded-full font-medium">
                {post.category}
              </span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{post.title}</h1>

          {/* Author info */}
          <div className="mt-4 flex items-center space-x-3">
            <Link to={`/profile/${post.author?.id}`} className="flex items-center space-x-2">
              {post.author?.avatar ? (
                <img src={post.author.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary-600" />
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-900">{post.author?.username || '匿名'}</p>
                <p className="text-xs text-gray-400">
                  {format(new Date(post.created_at), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                </p>
              </div>
            </Link>
            <div className="flex-1" />
            <div className="flex items-center space-x-4 text-sm text-gray-400">
              <span className="flex items-center space-x-1">
                <Eye className="h-4 w-4" />
                <span>{post.view_count}</span>
              </span>
              <span className="flex items-center space-x-1">
                <MessageSquare className="h-4 w-4" />
                <span>{post.reply_count}</span>
              </span>
            </div>
          </div>

          {/* Content */}
          <div className="mt-6 prose max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
              {post.content}
            </ReactMarkdown>
          </div>

          {translatedContent && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg">
              <p className="text-xs text-blue-500 mb-2 flex items-center gap-1">
                <Languages className="h-3 w-3" />
                自动翻译
              </p>
              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">{translatedContent}</div>
            </div>
          )}

          {/* Share and Admin actions */}
          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center space-x-3">
            <button
              onClick={handleTranslate}
              disabled={translating}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            >
              {translating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Languages className="h-4 w-4" />
              )}
              <span>{translatedContent ? '显示原文' : (locale === 'zh' ? '翻译为英文' : 'Translate to Chinese')}</span>
            </button>
            <button
              onClick={() => setShareModalOpen(true)}
              className="flex items-center space-x-1 text-sm text-gray-500 hover:text-primary-500 transition-colors"
            >
              <Share2 className="h-4 w-4" />
              <span>分享</span>
            </button>
            {isAdmin && (
              <>
                <button
                  onClick={handlePin}
                  className="flex items-center space-x-1 text-sm text-gray-500 hover:text-orange-500 transition-colors"
                >
                  <Pin className="h-4 w-4" />
                  <span>{post.is_pinned ? '取消置顶' : '置顶'}</span>
                </button>
                <button
                  onClick={handleLock}
                  className="flex items-center space-x-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <Lock className="h-4 w-4" />
                  <span>{post.is_locked ? '解锁' : '锁定'}</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="flex items-center space-x-1 text-sm text-gray-500 hover:text-red-500 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>删除</span>
                </button>
              </>
            )}
          </div>
        </div>
      </article>

      {/* Replies */}
      <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          回复 ({replies.length})
        </h3>

        {/* Reply form */}
        {isAuthenticated && !post.is_locked ? (
          <div className="mb-6">
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="写下你的回复（支持 Markdown）"
              className="w-full px-4 py-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={4}
            />
            <div className="mt-2 flex justify-end">
              <button
                onClick={handleSubmitReply}
                disabled={!replyContent.trim() || submitting}
                className="btn-primary flex items-center space-x-2"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>发表回复</span>
              </button>
            </div>
          </div>
        ) : post.is_locked ? (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center">
            <Lock className="h-5 w-5 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">此帖子已锁定，无法回复</p>
          </div>
        ) : (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center">
            <p className="text-sm text-gray-500">
              请先 <Link to="/login" className="text-primary-500 hover:underline">登录</Link> 后回复
            </p>
          </div>
        )}

        {/* Replies list */}
        {replies.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">暂无回复，快来发表第一条回复吧！</p>
          </div>
        ) : (
          replies.map((reply) => renderReply(reply))
        )}
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title={post?.title || ''}
      />
    </div>
  );
}
