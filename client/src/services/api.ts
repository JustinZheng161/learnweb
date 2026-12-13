import { User, Note, Comment, ForumPost, ForumReply, VoiceNote, PaginatedResponse } from '../types';

const BASE_URL = '/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '请求失败' }));
    throw new Error(error.error || error.message || '请求失败');
  }

  const json = await response.json();
  // Backend wraps responses in { success: true, data: ... }
  if (json && typeof json === 'object' && 'success' in json) {
    if (!json.success) {
      throw new Error(json.error || '请求失败');
    }
    return json.data !== undefined ? json.data : json;
  }
  return json;
}

async function uploadFile(endpoint: string, file: File): Promise<{ url: string }> {
  const token = localStorage.getItem('token');
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '上传失败' }));
    throw new Error(error.error || '上传失败');
  }

  const json = await response.json();
  if (json && typeof json === 'object' && 'success' in json && json.data) {
    return json.data;
  }
  return json;
}

// Auth API
export const auth = {
  login: (account: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ account, password }),
    }),

  register: (username: string, email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    }),

  getMe: () => request<User>('/auth/me'),

  refreshToken: () => request<{ token: string }>('/auth/refresh'),
};

// Helper to transform backend pagination format
function transformPaginated<T>(data: any, key: string): PaginatedResponse<T> {
  if (data && data[key] && data.pagination) {
    return {
      data: data[key],
      total: data.pagination.total,
      page: data.pagination.page,
      limit: data.pagination.limit,
    };
  }
  if (data && Array.isArray(data[key])) {
    return { data: data[key], total: data[key].length, page: 1, limit: data[key].length };
  }
  return { data: [], total: 0, page: 1, limit: 10 };
}

// Notes API
export const notes = {
  getNotes: async (params?: { page?: number; limit?: number; category?: string; search?: string; sort?: string }, signal?: AbortSignal) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/notes?${query.toString()}`, { signal });
    return transformPaginated<Note>(data, 'notes');
  },

  getNote: (id: string) => request<Note>(`/notes/${id}`),

  createNote: (data: Partial<Note>) =>
    request<Note>('/notes', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateNote: (id: string, data: Partial<Note>) =>
    request<Note>(`/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteNote: (id: string) =>
    request<void>(`/notes/${id}`, {
      method: 'DELETE',
    }),

  getUserNotes: async (userId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/users/${userId}/notes?${query.toString()}`);
    return transformPaginated<Note>(data, 'notes');
  },

  getPopularNotes: () => request<Note[]>('/notes/popular'),
};

// Comments API
export const comments = {
  getComments: (noteId: string) => request<Comment[]>(`/comments/note/${noteId}`),

  createComment: (data: { note_id: string; content: string; parent_id?: string }) =>
    request<Comment>('/comments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateComment: (id: string, data: { content: string }) =>
    request<Comment>(`/comments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteComment: (id: string) =>
    request<void>(`/comments/${id}`, {
      method: 'DELETE',
    }),

  likeComment: (id: string) =>
    request<{ like_count: number }>(`/comments/${id}/like`, {
      method: 'POST',
    }),
};

// Forum API
export const forum = {
  getPosts: async (params?: { page?: number; limit?: number; category?: string; search?: string; sort?: string }, signal?: AbortSignal) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/forum?${query.toString()}`, { signal });
    return transformPaginated<ForumPost>(data, 'posts');
  },

  getCategories: (signal?: AbortSignal) => request<string[]>('/forum/categories', { signal }),

  getPost: (id: string) => request<ForumPost>(`/forum/${id}`),

  createPost: (data: Partial<ForumPost>) =>
    request<ForumPost>('/forum', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updatePost: (id: string, data: Partial<ForumPost>) =>
    request<ForumPost>(`/forum/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deletePost: (id: string) =>
    request<void>(`/forum/${id}`, {
      method: 'DELETE',
    }),

  getReplies: (postId: string) => request<ForumReply[]>(`/forum/${postId}/replies`),

  createReply: (postId: string, data: { content: string; parent_id?: string }) =>
    request<ForumReply>(`/forum/${postId}/replies`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  likeReply: (replyId: string) =>
    request<{ like_count: number }>(`/forum/replies/${replyId}/like`, {
      method: 'POST',
    }),

  pinPost: (id: string) =>
    request<ForumPost>(`/forum/${id}/pin`, {
      method: 'PUT',
    }),

  lockPost: (id: string) =>
    request<ForumPost>(`/forum/${id}/lock`, {
      method: 'PUT',
    }),
};

// Users API
export const users = {
  getUser: (id: string) => request<User>(`/users/${id}`),

  updateProfile: (data: Partial<User>) =>
    request<User>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    request<void>('/users/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  getUserNotes: async (userId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/users/${userId}/notes?${query.toString()}`);
    return transformPaginated<Note>(data, 'notes');
  },

  getUserStats: async (userId: string) => {
    const data = await request<{ note_count: number; comment_count: number; forum_post_count: number }>(`/users/${userId}/stats`);
    return {
      notes: data.note_count || 0,
      views: 0, // Not tracked yet
      comments: data.comment_count || 0,
      forumPosts: data.forum_post_count || 0,
    };
  },

  getUserComments: async (userId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return request<any>(`/users/${userId}/comments?${query.toString()}`);
  },

  getUserForumPosts: async (userId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return request<any>(`/users/${userId}/forum-posts?${query.toString()}`);
  },

  getUserVoiceNotes: async (userId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return request<any>(`/users/${userId}/voice-notes?${query.toString()}`);
  },

  toggleFavorite: (userId: string, data: { item_id: string; item_type?: string }) =>
    request<{ favorited: boolean }>(`/users/${userId}/favorites`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  checkFavorite: (userId: string, itemId: string, itemType: string = 'note') =>
    request<{ favorited: boolean }>(`/users/${userId}/favorites/check?item_id=${itemId}&item_type=${itemType}`),

  getFavorites: (userId: string, params?: { type?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    return request<any>(`/users/${userId}/favorites?${query.toString()}`);
  },
};

// Admin API
export const admin = {
  getDashboard: () =>
    request<{
      total_users: number;
      total_notes: number;
      total_comments: number;
      total_posts: number;
      new_users_today: number;
      new_notes_today: number;
    }>('/admin/dashboard'),

  getUsers: async (params?: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/admin/users?${query.toString()}`);
    return transformPaginated<User>(data, 'users');
  },

  changeUserRole: (id: string, role: string) =>
    request<User>(`/admin/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),

  banUser: (id: string) =>
    request<void>(`/admin/users/${id}/ban`, {
      method: 'PUT',
    }),

  deleteUser: (id: string) =>
    request<void>(`/admin/users/${id}`, {
      method: 'DELETE',
    }),

  getNotes: async (params?: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/admin/notes?${query.toString()}`);
    return transformPaginated<Note>(data, 'notes');
  },

  deleteNote: (id: string) =>
    request<void>(`/admin/notes/${id}`, {
      method: 'DELETE',
    }),

  getComments: async (params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/admin/comments?${query.toString()}`);
    return transformPaginated<Comment>(data, 'comments');
  },

  deleteComment: (id: string) =>
    request<void>(`/admin/comments/${id}`, {
      method: 'DELETE',
    }),

  getForumPosts: async (params?: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) query.append(key, String(value));
      });
    }
    const data = await request<any>(`/admin/forum?${query.toString()}`);
    return transformPaginated<ForumPost>(data, 'posts');
  },

  deleteForumPost: (id: string) =>
    request<void>(`/admin/forum/${id}`, {
      method: 'DELETE',
    }),

  resetPassword: (id: string, newPassword: string) =>
    request<{ message: string }>(`/admin/users/${id}/reset-password`, {
      method: 'PUT',
      body: JSON.stringify({ newPassword }),
    }),

  getLogs: async (params?: { page?: number; limit?: number; ip?: string; user_id?: string; method?: string; path?: string }) => {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') query.append(key, String(value));
      });
    }
    return request<any>(`/admin/logs?${query.toString()}`);
  },

  getLogStats: () => request<any>('/admin/logs/stats'),
};

// Upload API
export const upload = {
  uploadFile: (file: File) => uploadFile('/upload/file', file),

  uploadAudio: (file: File) => uploadFile('/upload/audio', file),

  uploadImage: (file: File) => uploadFile('/upload/image', file),
};

// Voice Notes API
export const voice = {
  getVoiceNotes: () => request<VoiceNote[]>('/voice'),

  createVoiceNote: (data: { title: string; audio_url: string; transcription?: string; duration?: number }) =>
    request<VoiceNote>('/voice', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  deleteVoiceNote: (id: string) =>
    request<void>(`/voice/${id}`, {
      method: 'DELETE',
    }),
};
