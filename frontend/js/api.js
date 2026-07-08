// api.js - thin wrapper around fetch for the backend REST API.
const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('postmark_token');
}

async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (auth && token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

const api = {
  register: (payload) => apiRequest('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => apiRequest('/auth/login', { method: 'POST', body: payload, auth: false }),

  getProfile: (username) => apiRequest(`/users/${encodeURIComponent(username)}`),
  updateBio: (bio) => apiRequest('/users/me/update', { method: 'PUT', body: { bio } }),
  toggleFollow: (username) => apiRequest(`/users/${encodeURIComponent(username)}/follow`, { method: 'POST' }),
  getFollowers: (username) => apiRequest(`/users/${encodeURIComponent(username)}/followers`),
  getFollowing: (username) => apiRequest(`/users/${encodeURIComponent(username)}/following`),

  getFeed: (scope, username) => {
    const params = new URLSearchParams();
    if (scope) params.set('scope', scope);
    if (username) params.set('username', username);
    const qs = params.toString();
    return apiRequest(`/posts${qs ? `?${qs}` : ''}`);
  },
  createPost: (content) => apiRequest('/posts', { method: 'POST', body: { content } }),
  deletePost: (id) => apiRequest(`/posts/${id}`, { method: 'DELETE' }),
  toggleLike: (id) => apiRequest(`/posts/${id}/like`, { method: 'POST' }),

  getComments: (postId) => apiRequest(`/posts/${postId}/comments`, { auth: false }),
  addComment: (postId, content) => apiRequest(`/posts/${postId}/comments`, { method: 'POST', body: { content } }),
  deleteComment: (id) => apiRequest(`/comments/${id}`, { method: 'DELETE' }),
};
