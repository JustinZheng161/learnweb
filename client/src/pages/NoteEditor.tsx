import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MDEditor from '@uiw/react-md-editor';
import { notes, upload } from '../services/api';
import { Note } from '../types';
import VoiceRecorder from '../components/VoiceRecorder';
import {
  Save,
  Eye,
  EyeOff,
  Upload,
  Image,
  Tag,
  FolderOpen,
  FileText,
  X,
  Loader2,
} from 'lucide-react';

const CATEGORIES = [
  '学习笔记',
  '课堂笔记',
  '读书笔记',
  '考试复习',
  '实验报告',
  '项目文档',
  '其他',
];

const FILE_TYPES = [
  { value: 'markdown', label: 'Markdown' },
  { value: 'word', label: 'Word 文档' },
  { value: 'pdf', label: 'PDF' },
  { value: 'latex', label: 'LaTeX' },
] as const;

export default function NoteEditor() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditing = !!id;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [fileType, setFileType] = useState<'markdown' | 'word' | 'pdf' | 'latex'>('markdown');
  const [isPublic, setIsPublic] = useState(true);
  const [coverImage, setCoverImage] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEditing);
  const [error, setError] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);

  useEffect(() => {
    if (id) {
      fetchNote(id);
    }
  }, [id]);

  const fetchNote = async (noteId: string) => {
    try {
      const note = await notes.getNote(noteId);
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category || '');
      setTags(Array.isArray(note.tags) ? note.tags.join(', ') : (note.tags || ''));
      setFileType(note.file_type);
      setIsPublic(note.is_public === true || note.is_public === 1);
      setCoverImage(note.cover_image || '');
      setFileUrl(note.file_url || '');
    } catch (err: any) {
      setError(err.message || '加载笔记失败');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const result = await upload.uploadImage(file);
      setCoverImage(result.url);
    } catch (err: any) {
      alert(err.message || '上传封面失败');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const result = await upload.uploadFile(file);
      setFileUrl(result.url);

      if (file.name.endsWith('.md')) {
        setFileType('markdown');
        const text = await file.text();
        setContent(text);
      } else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
        setFileType('word');
      } else if (file.name.endsWith('.pdf')) {
        setFileType('pdf');
      } else if (file.name.endsWith('.tex')) {
        setFileType('latex');
        const text = await file.text();
        setContent(text);
      }
    } catch (err: any) {
      alert(err.message || '上传文件失败');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    try {
      const result = await upload.uploadImage(file);
      const imageMarkdown = `\n![${file.name}](${result.url})\n`;
      setContent(prev => prev + imageMarkdown);
    } catch (err: any) {
      alert(err.message || '图片上传失败');
    } finally {
      setUploadingInline(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('请输入标题');
      return;
    }
    if (!content.trim() && !fileUrl) {
      setError('请输入内容或上传文件');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const data: Partial<Note> = {
        title: title.trim(),
        content,
        category: category || undefined,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .join(','),
        file_type: fileType,
        file_url: fileUrl || undefined,
        cover_image: coverImage || undefined,
        is_public: isPublic,
      };

      if (isEditing) {
        await notes.updateNote(id!, data);
      } else {
        await notes.createNote(data);
      }
      navigate('/profile');
    } catch (err: any) {
      setError(err.message || '保存失败');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isEditing ? '编辑笔记' : '新建笔记'}
      </h1>

      {error && (
        <div className="mb-6 p-3 bg-red-50 border border-red-100 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="输入笔记标题..."
            className="w-full text-2xl font-bold border-0 border-b-2 border-gray-200 pb-3 focus:outline-none focus:border-primary-500 transition-colors bg-transparent"
          />
        </div>

        {/* Metadata row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
              <FolderOpen className="h-4 w-4" />
              <span>分类</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            >
              <option value="">选择分类</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
              <Tag className="h-4 w-4" />
              <span>标签</span>
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="用逗号分隔多个标签"
              className="input-field"
            />
          </div>

          <div>
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
              <FileText className="h-4 w-4" />
              <span>文件类型</span>
            </label>
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value as any)}
              className="input-field"
            >
              {FILE_TYPES.map((ft) => (
                <option key={ft.value} value={ft.value}>
                  {ft.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Cover image */}
        <div>
          <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
            <Image className="h-4 w-4" />
            <span>封面图片</span>
          </label>
          {coverImage ? (
            <div className="relative inline-block">
              <img
                src={coverImage}
                alt="封面"
                className="h-32 rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => setCoverImage('')}
                className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <label className="inline-flex items-center space-x-2 px-4 py-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-colors">
              {uploadingCover ? (
                <Loader2 className="h-4 w-4 animate-spin text-primary-500" />
              ) : (
                <Upload className="h-4 w-4 text-gray-400" />
              )}
              <span className="text-sm text-gray-500">上传封面</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* Content editor */}
        {fileType === 'markdown' ? (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg cursor-pointer transition-colors">
                {uploadingInline ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary-500" />
                ) : (
                  <Image className="h-4 w-4" />
                )}
                <span>插入图片</span>
                <input type="file" accept="image/*" onChange={handleInlineImageUpload} className="hidden" />
              </label>
              <span className="text-xs text-gray-400">图片将插入到编辑器光标位置</span>
            </div>
            <div data-color-mode="light">
              <MDEditor
                value={content}
                onChange={(val) => setContent(val || '')}
                height={500}
                preview="live"
              />
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-4">
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Upload className="h-4 w-4" />
                <span>上传文件</span>
              </label>
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-colors">
                {uploadingFile ? (
                  <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
                ) : (
                  <>
                    <Upload className="h-10 w-10 text-gray-400 mb-3" />
                    <span className="text-sm text-gray-500">点击或拖拽上传文件</span>
                    <span className="text-xs text-gray-400 mt-1">
                      支持 {fileType === 'word' ? 'DOCX' : fileType.toUpperCase()} 格式
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept={
                    fileType === 'word'
                      ? '.doc,.docx'
                      : fileType === 'pdf'
                      ? '.pdf'
                      : '.tex'
                  }
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {fileUrl && (
                <p className="mt-2 text-sm text-green-600">文件已上传</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                备注内容（可选）
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="添加一些说明文字..."
                className="input-field"
                rows={6}
              />
            </div>
          </div>
        )}

        {/* Visibility toggle */}
        <div className="flex items-center space-x-3">
          <button
            type="button"
            role="switch"
            aria-label="公开笔记"
            aria-checked={isPublic}
            onClick={() => setIsPublic(value => !value)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isPublic ? 'bg-primary-500' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isPublic ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="flex items-center space-x-1 text-sm text-gray-700">
            {isPublic ? (
              <>
                <Eye className="h-4 w-4" />
                <span>公开</span>
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" />
                <span>私密</span>
              </>
            )}
          </span>
        </div>

        {/* Voice Recorder */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">语音笔记</h3>
          <VoiceRecorder />
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex items-center space-x-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{isEditing ? '保存修改' : '发布笔记'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
