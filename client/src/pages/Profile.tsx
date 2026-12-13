import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { users, notes, upload } from '../services/api';
import { Note } from '../types';
import {
  User,
  Calendar,
  Edit,
  Eye,
  FileText,
  MessageSquare,
  Mic,
  Lock,
  Save,
  X,
  Loader2,
  BookOpen,
  TrendingUp,
  MessageCircle,
  Bookmark,
  Camera,
} from 'lucide-react';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

export default function Profile() {
  const { userId } = useParams<{ userId: string }>();
  const { user: currentUser, updateProfile } = useAuth();

  const [profileUser, setProfileUser] = useState<any>(null);
  const [userNotes, setUserNotes] = useState<Note[]>([]);
  const [activeTab, setActiveTab] = useState<'notes' | 'comments' | 'forum' | 'voice' | 'favorites'>('notes');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', bio: '', avatar: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [stats, setStats] = useState({ notes: 0, views: 0, comments: 0, forumPosts: 0 });
  const [saving, setSaving] = useState(false);
  const [userComments, setUserComments] = useState<any[]>([]);
  const [userForumPosts, setUserForumPosts] = useState<any[]>([]);
  const [userVoiceNotes, setUserVoiceNotes] = useState<any[]>([]);
  const [favorites, setFavorites] = useState<any[]>([]);

  const isOwnProfile = !userId || (currentUser && currentUser.id === userId);
  const targetUserId = userId || currentUser?.id;

  useEffect(() => {
    if (targetUserId) {
      fetchProfile(targetUserId);
    }
  }, [targetUserId]);

  useEffect(() => {
    if (!targetUserId) return;
    if (activeTab === 'comments' && userComments.length === 0) {
      users.getUserComments(targetUserId, { limit: 20 }).then(data => {
        setUserComments(data?.comments || []);
      }).catch(() => {});
    }
    if (activeTab === 'forum' && userForumPosts.length === 0) {
      users.getUserForumPosts(targetUserId, { limit: 20 }).then(data => {
        setUserForumPosts(data?.posts || []);
      }).catch(() => {});
    }
    if (activeTab === 'voice' && userVoiceNotes.length === 0) {
      users.getUserVoiceNotes(targetUserId, { limit: 20 }).then(data => {
        setUserVoiceNotes(data?.voice_notes || []);
      }).catch(() => {});
    }
    if (activeTab === 'favorites' && favorites.length === 0 && isOwnProfile && targetUserId) {
      users.getFavorites(targetUserId, { limit: 20 }).then(data => {
        setFavorites(data?.items || []);
      }).catch(() => {});
    }
  }, [activeTab, targetUserId]);

  const fetchProfile = async (uid: string) => {
    try {
      setLoading(true);
      const [userData, notesData, statsData] = await Promise.all([
        isOwnProfile ? Promise.resolve(currentUser) : users.getUser(uid),
        notes.getUserNotes(uid, { limit: 20 }).catch(() => ({ data: [], total: 0, page: 1, limit: 20 })),
        users.getUserStats(uid).catch(() => ({ notes: 0, views: 0, comments: 0, forumPosts: 0 })),
      ]);
      setProfileUser(userData);
      setUserNotes(notesData.data || []);
      setStats(statsData);
      if (userData) {
        setEditForm({ username: userData.username || '', bio: userData.bio || '', avatar: userData.avatar || '' });
      }
    } catch (err: any) {
      console.error('Failed to fetch profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await users.updateProfile(editForm);
      await updateProfile();
      setEditing(false);
    } catch (err: any) {
      alert(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('两次输入的密码不一致');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      alert('新密码至少需要6个字符');
      return;
    }
    setSaving(true);
    try {
      await users.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      alert('密码修改成功');
      setShowPasswordForm(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      alert(err.message || '修改密码失败');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm('确定要删除这篇笔记吗？')) return;
    try {
      await notes.deleteNote(noteId);
      setUserNotes(userNotes.filter((n) => n.id !== noteId));
    } catch (err: any) {
      alert(err.message || '删除失败');
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件（jpg, png, gif, webp）');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('图片大小不能超过5MB');
      return;
    }
    
    setUploadingAvatar(true);
    try {
      const result = await upload.uploadImage(file);
      await users.updateProfile({ avatar: result.url });
      await updateProfile();
      alert('头像更新成功！');
    } catch (err: any) {
      alert(err.message || '头像上传失败，请重试');
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center space-x-4">
            <div className="h-20 w-20 rounded-full bg-gray-200" />
            <div className="space-y-2">
              <div className="h-6 bg-gray-200 rounded w-32" />
              <div className="h-4 bg-gray-200 rounded w-48" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">用户不存在</h2>
        <Link to="/" className="btn-primary">返回首页</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Profile header */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 mb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="relative group">
              {profileUser?.avatar ? (
                <img src={profileUser.avatar} alt="" className="w-20 h-20 rounded-full object-cover border-2 border-white shadow" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center border-2 border-white shadow">
                  <span className="text-2xl font-bold text-white">{profileUser?.username?.[0]?.toUpperCase() || 'U'}</span>
                </div>
              )}
              {isOwnProfile && (
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                  {uploadingAvatar ? (
                    <Loader2 className="h-5 w-5 text-white animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5 text-white" />
                  )}
                  <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                </label>
              )}
            </div>
            <div>
              {editing ? (
                <input
                  value={editForm.username}
                  onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                  className="text-xl font-bold border-b-2 border-primary-500 focus:outline-none bg-transparent"
                />
              ) : (
                <h1 className="text-2xl font-bold text-gray-900">{profileUser.username}</h1>
              )}
              <p className="text-sm text-gray-500 mt-1">{profileUser.email}</p>
              <div className="flex items-center space-x-1 text-xs text-gray-400 mt-1">
                <Calendar className="h-3 w-3" />
                <span>加入于 {format(new Date(profileUser.created_at), 'yyyy年MM月', { locale: zhCN })}</span>
              </div>
            </div>
          </div>
          {isOwnProfile && (
            <div className="mt-4 md:mt-0 flex items-center space-x-2">
              {editing ? (
                <>
                  <button onClick={handleSaveProfile} disabled={saving} className="btn-primary flex items-center space-x-1">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>保存</span>
                  </button>
                  <button onClick={() => setEditing(false)} className="btn-secondary flex items-center space-x-1">
                    <X className="h-4 w-4" />
                    <span>取消</span>
                  </button>
                </>
              ) : (
                <button onClick={() => setEditing(true)} className="btn-secondary flex items-center space-x-1">
                  <Edit className="h-4 w-4" />
                  <span>编辑资料</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bio */}
        <div className="mt-4">
          {editing ? (
            <div className="space-y-3">
              <textarea
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="写一句个人简介..."
                className="input-field"
                rows={3}
              />
              <div>
                <label className="text-sm text-gray-500">头像URL</label>
                <input
                  className="input-field mt-1"
                  value={editForm.avatar || ''}
                  onChange={(e) => setEditForm({ ...editForm, avatar: e.target.value })}
                  placeholder="输入头像图片URL"
                />
              </div>
            </div>
          ) : (
            profileUser.bio && <p className="text-gray-600">{profileUser.bio}</p>
          )}
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-xl">
            <BookOpen className="h-5 w-5 text-primary-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{stats.notes}</p>
            <p className="text-xs text-gray-500">笔记</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-xl">
            <TrendingUp className="h-5 w-5 text-green-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{stats.views}</p>
            <p className="text-xs text-gray-500">浏览量</p>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-xl">
            <MessageCircle className="h-5 w-5 text-purple-500 mx-auto mb-1" />
            <p className="text-2xl font-bold text-gray-900">{stats.comments}</p>
            <p className="text-xs text-gray-500">评论</p>
          </div>
        </div>
      </div>

      {/* Change password */}
      {isOwnProfile && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <button
            onClick={() => setShowPasswordForm(!showPasswordForm)}
            className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-primary-500"
          >
            <Lock className="h-4 w-4" />
            <span>修改密码</span>
          </button>
          {showPasswordForm && (
            <div className="mt-4 space-y-3 max-w-md">
              <input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                placeholder="当前密码"
                className="input-field"
              />
              <input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="新密码"
                className="input-field"
              />
              <input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="确认新密码"
                className="input-field"
              />
              <button onClick={handleChangePassword} disabled={saving} className="btn-primary">
                {saving ? '保存中...' : '修改密码'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          {[
            { key: 'notes', label: '我的笔记', icon: FileText },
            { key: 'comments', label: '我的评论', icon: MessageSquare },
            { key: 'forum', label: '论坛帖子', icon: MessageSquare },
            { key: 'voice', label: '语音笔记', icon: Mic },
            { key: 'favorites', label: '收藏', icon: Bookmark },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center space-x-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'notes' && (
            <div>
              {isOwnProfile && (
                <div className="mb-4 flex justify-end">
                  <Link to="/notes/new" className="btn-primary text-sm">
                    新建笔记
                  </Link>
                </div>
              )}
              {userNotes.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无笔记</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {userNotes.map((note) => (
                    <div
                      key={note.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors"
                    >
                      <Link to={`/notes/${note.id}`} className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 hover:text-primary-600 truncate">
                          {note.title}
                        </h3>
                        <div className="flex items-center space-x-3 mt-1 text-xs text-gray-400">
                          <span className="flex items-center space-x-1">
                            <Eye className="h-3 w-3" />
                            <span>{note.view_count}</span>
                          </span>
                          <span>{format(new Date(note.created_at), 'yyyy-MM-dd', { locale: zhCN })}</span>
                          {note.category && (
                            <span className="px-2 py-0.5 bg-gray-100 rounded-full">{note.category}</span>
                          )}
                        </div>
                      </Link>
                      {isOwnProfile && (
                        <div className="flex items-center space-x-2 ml-4">
                          <Link
                            to={`/notes/${note.id}/edit`}
                            className="p-1.5 text-gray-400 hover:text-primary-500 transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDeleteNote(note.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'comments' && (
            <div>
              {userComments.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无评论</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userComments.map((comment: any) => (
                    <div key={comment.id} className="p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                      <p className="text-sm text-gray-700 line-clamp-2">{comment.content}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                        {comment.note_title && (
                          <Link to={`/notes/${comment.note_id}`} className="text-primary-500 hover:underline truncate max-w-[200px]">
                            {comment.note_title}
                          </Link>
                        )}
                        <span>{format(new Date(comment.created_at), 'yyyy-MM-dd HH:mm', { locale: zhCN })}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'forum' && (
            <div>
              {userForumPosts.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无帖子</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userForumPosts.map((post: any) => (
                    <Link key={post.id} to={`/forum/${post.id}`} className="block p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                      <h4 className="font-medium text-gray-900 hover:text-primary-600 truncate">{post.title}</h4>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                        {post.category && <span className="px-2 py-0.5 bg-gray-100 rounded-full">{post.category}</span>}
                        <span>{format(new Date(post.created_at), 'yyyy-MM-dd', { locale: zhCN })}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'voice' && (
            <div>
              {userVoiceNotes.length === 0 ? (
                <div className="text-center py-12">
                  <Mic className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无语音笔记</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {userVoiceNotes.map((vn: any) => (
                    <div key={vn.id} className="p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{vn.title || '未命名语音'}</p>
                          {vn.note_title && (
                            <p className="text-xs text-gray-400 mt-0.5">关联笔记: {vn.note_title}</p>
                          )}
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                            <span>时长: {Math.floor((vn.duration || 0) / 60)}:{String(Math.floor((vn.duration || 0) % 60)).padStart(2, '0')}</span>
                            <span>{format(new Date(vn.created_at), 'yyyy-MM-dd', { locale: zhCN })}</span>
                          </div>
                        </div>
                        {vn.audio_url && (
                          <audio controls className="h-8 ml-3" preload="none">
                            <source src={vn.audio_url} />
                          </audio>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'favorites' && (
            <div>
              {!isOwnProfile ? (
                <div className="text-center py-12">
                  <Bookmark className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">仅自己可见</p>
                </div>
              ) : favorites.length === 0 ? (
                <div className="text-center py-12">
                  <Bookmark className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无收藏</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {favorites.map((item: any) => (
                    <Link key={item.id} to={item.content !== undefined ? `/notes/${item.id}` : `/forum/${item.id}`} className="block p-4 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                      <h4 className="font-medium text-gray-900 hover:text-primary-600 truncate">{item.title}</h4>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                        {item.category && <span className="px-2 py-0.5 bg-gray-100 rounded-full">{item.category}</span>}
                        <span>收藏于 {format(new Date(item.favorited_at), 'yyyy-MM-dd', { locale: zhCN })}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
