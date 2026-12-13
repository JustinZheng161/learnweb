export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category?: string;
  tags?: string[] | string;
  file_type: 'markdown' | 'word' | 'pdf' | 'latex';
  file_url?: string;
  cover_image?: string;
  is_public: boolean | number;
  view_count: number;
  created_at: string;
  updated_at: string;
  username?: string | null;
  author?: User;
}

export interface Comment {
  id: string;
  note_id: string;
  user_id: string;
  parent_id?: string;
  content: string;
  like_count: number;
  created_at: string;
  author?: User;
  replies?: Comment[];
  isLiked?: boolean;
}

export interface ForumPost {
  id: string;
  user_id: string;
  title: string;
  content: string;
  category?: string;
  tags?: string[] | string;
  view_count: number;
  reply_count: number;
  is_pinned: boolean | number;
  is_locked: boolean | number;
  created_at: string;
  updated_at: string;
  username?: string | null;
  author?: User;
}

export interface ForumReply {
  id: string;
  post_id: string;
  user_id: string;
  parent_id?: string;
  content: string;
  like_count: number;
  created_at: string;
  author?: User;
  replies?: ForumReply[];
  isLiked?: boolean;
}

export interface VoiceNote {
  id: string;
  note_id?: string;
  user_id: string;
  title: string;
  audio_url: string;
  transcription?: string;
  duration?: number;
  created_at: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
