import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notes, users } from '../services/api';
import { Note } from '../types';
import DocumentViewer from '../components/DocumentViewer';
import CommentSection from '../components/CommentSection';
import ShareModal from '../components/ShareModal';
import {
  Eye,
  Calendar,
  Tag,
  FolderOpen,
  User,
  Edit,
  Trash2,
  ArrowLeft,
  Share2,
  Bookmark,
} from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function NoteDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [note, setNote] = useState<Note | null>(null);
  const [relatedNotes, setRelatedNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [togglingFavorite, setTogglingFavorite] = useState(false);

  useEffect(() => {
    if (id) {
      fetchNote(id);
    }
  }, [id]);

  useEffect(() => {
    if (user && note) {
      users.checkFavorite(user.id, note.id, 'note')
        .then(data => {
          setIsFavorited(data?.favorited || false);
        })
        .catch(() => {
          setIsFavorited(false);
        });
    }
  }, [user, note]);

  const fetchNote = async (noteId: string) => {
    try {
      setLoading(true);
      const data = await notes.getNote(noteId);
      setNote(data);

      try {
        const related = await notes.getNotes({
          category: data.category,
          limit: 4,
        });
        setRelatedNotes((related.data || []).filter((n) => n.id !== noteId).slice(0, 3));
      } catch {
        // Ignore related notes error
      }
    } catch (err: any) {
      setError(err.message || '加载笔记失败');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!note || !window.confirm('确定要删除这篇笔记吗？此操作不可撤销。')) return;
    try {
      await notes.deleteNote(note.id);
      navigate('/');
    } catch (err: any) {
      alert(err.message || '删除失败');
    }
  };

  const handleShare = () => {
    setShareModalOpen(true);
  };

  const handleToggleFavorite = async () => {
    if (!user || !note) {
      alert('请先登录');
      return;
    }
    setTogglingFavorite(true);
    try {
      const result = await users.toggleFavorite(user.id, { item_id: note.id, item_type: 'note' });
      setIsFavorited(result.favorited);
    } catch (err: any) {
      alert(err.message || '操作失败，请重试');
    } finally {
      setTogglingFavorite(false);
    }
  };

  const parseTags = (tags: string[] | string | undefined): string[] => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags;
    try {
      return JSON.parse(tags);
    } catch {
      return tags.split(',').map(t => t.trim()).filter(Boolean);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-4 bg-gray-200 rounded w-1/4" />
          <div className="h-8 bg-gray-200 rounded w-3/4" />
          <div className="h-4 bg-gray-200 rounded w-1/3" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-4 bg-gray-200 rounded" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">笔记不存在</h2>
        <p className="text-gray-500 mb-8">{error || '未找到该笔记'}</p>
        <Link to="/" className="btn-primary">
          返回首页
        </Link>
      </div>
    );
  }

  const isOwner = user && user.id === note.user_id;
  const isAdmin = user && user.role === 'admin';
  const tags = parseTags(note.tags);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-primary-500">首页</Link>
        <span>/</span>
        <Link to="/search" className="hover:text-primary-500">笔记</Link>
        <span>/</span>
        <span className="text-gray-900">{note.title}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main content */}
        <div className="lg:col-span-3">
          <article className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="p-6 md:p-8 border-b border-gray-100">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{note.title}</h1>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center space-x-1">
                  <Calendar className="h-4 w-4" />
                  <span>{format(new Date(note.created_at), 'yyyy年MM月dd日', { locale: zhCN })}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Eye className="h-4 w-4" />
                  <span>{note.view_count} 次浏览</span>
                </span>
                {note.category && (
                  <span className="flex items-center space-x-1">
                    <FolderOpen className="h-4 w-4" />
                    <span>{note.category}</span>
                  </span>
                )}
              </div>
              {tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 bg-primary-50 text-primary-600 text-xs font-medium rounded-full flex items-center space-x-1"
                    >
                      <Tag className="h-3 w-3" />
                      <span>{tag}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-4 flex items-center space-x-3">
                <button
                  onClick={handleShare}
                  className="flex items-center space-x-1 text-sm text-gray-500 hover:text-primary-500 transition-colors"
                >
                  <Share2 className="h-4 w-4" />
                  <span>分享</span>
                </button>
                <button
                  onClick={handleToggleFavorite}
                  disabled={!user || togglingFavorite}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    isFavorited ? 'bg-yellow-50 text-yellow-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  } disabled:opacity-50`}
                >
                  <Bookmark className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
                  <span>{isFavorited ? '已收藏' : '收藏'}</span>
                </button>
                {(isOwner || isAdmin) && (
                  <>
                    <Link
                      to={`/notes/${note.id}/edit`}
                      className="flex items-center space-x-1 text-sm text-gray-500 hover:text-primary-500 transition-colors"
                    >
                      <Edit className="h-4 w-4" />
                      <span>编辑</span>
                    </Link>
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

            {/* Content */}
            <div className="p-6 md:p-8">
              <DocumentViewer
                content={note.content}
                fileType={note.file_type}
                fileUrl={note.file_url}
              />
            </div>
          </article>

          {/* Comments */}
          <div className="mt-8 bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
            <CommentSection noteId={note.id} />
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* Author info */}
          {note.author && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">作者</h3>
              <Link to={`/profile/${note.author.id}`} className="flex items-center space-x-3">
                {note.author.avatar ? (
                  <img
                    src={note.author.avatar}
                    alt={note.author.username}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-primary-100 flex items-center justify-center">
                    <User className="h-6 w-6 text-primary-600" />
                  </div>
                )}
                <div>
                  <p className="font-medium text-gray-900">{note.author.username}</p>
                  {note.author.bio && (
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{note.author.bio}</p>
                  )}
                </div>
              </Link>
            </div>
          )}

          {/* Related notes */}
          {relatedNotes.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">相关笔记</h3>
              <div className="space-y-4">
                {relatedNotes.map((related) => (
                  <Link
                    key={related.id}
                    to={`/notes/${related.id}`}
                    className="block group"
                  >
                    <h4 className="text-sm font-medium text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-2">
                      {related.title}
                    </h4>
                    <div className="mt-1 flex items-center space-x-2 text-xs text-gray-400">
                      <Eye className="h-3 w-3" />
                      <span>{related.view_count}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-sm text-gray-500 hover:text-primary-500 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回上一页</span>
          </button>
        </div>
      </div>

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title={note.title}
      />
    </div>
  );
}
