// app.js - app state, rendering, and event wiring.

const state = {
  currentUser: null, // { id, username, email, bio, avatar }
  feedScope: 'all',
  viewingProfile: null, // username currently shown in profile view
};

const el = {
  authScreen: document.getElementById('auth-screen'),
  app: document.getElementById('app'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  loginError: document.getElementById('login-error'),
  registerError: document.getElementById('register-error'),
  postForm: document.getElementById('post-form'),
  postContent: document.getElementById('post-content'),
  charCount: document.getElementById('char-count'),
  feedList: document.getElementById('feed-list'),
  viewFeed: document.getElementById('view-feed'),
  viewProfile: document.getElementById('view-profile'),
  viewPeople: document.getElementById('view-people'),
  toast: document.getElementById('toast'),
};

/* ---------------- Utilities ---------------- */

function initials(username) {
  return (username || '?').slice(0, 2).toUpperCase();
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add('hidden'), 2600);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function setActiveNav(view) {
  document.querySelectorAll('.nav-link[data-view]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
}

function switchView(viewName) {
  el.viewFeed.classList.toggle('hidden', viewName !== 'feed');
  el.viewProfile.classList.toggle('hidden', viewName !== 'profile');
  el.viewPeople.classList.toggle('hidden', viewName !== 'people');
}

/* ---------------- Auth ---------------- */

function persistSession(token, user) {
  localStorage.setItem('postmark_token', token);
  localStorage.setItem('postmark_user', JSON.stringify(user));
  state.currentUser = user;
}

function clearSession() {
  localStorage.removeItem('postmark_token');
  localStorage.removeItem('postmark_user');
  state.currentUser = null;
}

function enterApp() {
  el.authScreen.classList.add('hidden');
  el.app.classList.remove('hidden');
  loadFeed();
}

function showAuthScreen() {
  el.app.classList.add('hidden');
  el.authScreen.classList.remove('hidden');
}

document.querySelectorAll('.auth-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    const isLogin = tab.dataset.tab === 'login';
    el.loginForm.classList.toggle('hidden', !isLogin);
    el.registerForm.classList.toggle('hidden', isLogin);
  });
});

el.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.loginError.textContent = '';
  const formData = new FormData(el.loginForm);
  try {
    const data = await api.login({
      username: formData.get('username'),
      password: formData.get('password'),
    });
    persistSession(data.token, data.user);
    enterApp();
  } catch (err) {
    el.loginError.textContent = err.message;
  }
});

el.registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.registerError.textContent = '';
  const formData = new FormData(el.registerForm);
  try {
    const data = await api.register({
      username: formData.get('username'),
      email: formData.get('email'),
      password: formData.get('password'),
      bio: formData.get('bio'),
    });
    persistSession(data.token, data.user);
    enterApp();
  } catch (err) {
    el.registerError.textContent = err.message;
  }
});

document.getElementById('logout-btn').addEventListener('click', () => {
  clearSession();
  showAuthScreen();
});

/* ---------------- Feed ---------------- */

document.querySelectorAll('.nav-link[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setActiveNav(btn.dataset.view);
    switchView('feed');
    state.feedScope = btn.dataset.view === 'feed-following' ? 'following' : 'all';
    loadFeed();
  });
});

el.postContent.addEventListener('input', () => {
  const left = 500 - el.postContent.value.length;
  el.charCount.textContent = `${left} left`;
});

el.postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const content = el.postContent.value.trim();
  if (!content) return;
  try {
    await api.createPost(content);
    el.postContent.value = '';
    el.charCount.textContent = '500 left';
    loadFeed();
  } catch (err) {
    showToast(err.message);
  }
});

async function loadFeed() {
  el.feedList.innerHTML = '<p class="empty-state">Loading posts…</p>';
  try {
    const posts = await api.getFeed(state.feedScope);
    renderPosts(posts, el.feedList, {
      emptyMessage:
        state.feedScope === 'following'
          ? "No posts yet from people you follow. Try the All posts tab to find people."
          : 'No posts yet. Be the first to write something!',
    });
  } catch (err) {
    el.feedList.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
  }
}

function renderPosts(posts, container, { emptyMessage }) {
  if (!posts.length) {
    container.innerHTML = `<p class="empty-state">${escapeHtml(emptyMessage)}</p>`;
    return;
  }
  container.innerHTML = '';
  posts.forEach((post) => container.appendChild(buildPostCard(post)));
}

function buildPostCard(post) {
  const card = document.createElement('article');
  card.className = 'post-card';
  card.dataset.postId = post.id;

  const authorName = post.author ? post.author.username : '[deleted user]';

  card.innerHTML = `
    <div class="post-header">
      <div class="avatar-circle">${initials(authorName)}</div>
      <span class="post-author">${escapeHtml(authorName)}</span>
      <span class="post-time">${timeAgo(post.createdAt)}</span>
    </div>
    <p class="post-content">${escapeHtml(post.content)}</p>
    <div class="post-actions">
      <button class="action-btn like-btn ${post.likedByViewer ? 'liked' : ''}">
        ${post.likedByViewer ? '♥' : '♡'} <span class="like-count">${post.likeCount}</span>
      </button>
      <button class="action-btn comment-toggle-btn">💬 <span class="comment-count">${post.commentCount}</span></button>
      ${post.isOwner ? '<button class="action-btn delete-btn">Delete</button>' : ''}
    </div>
    <div class="comments-block">
      <div class="comments-list"></div>
      ${state.currentUser ? `
      <form class="comment-form">
        <input type="text" placeholder="Write a comment…" maxlength="300" required />
        <button type="submit" class="btn btn-primary">Send</button>
      </form>` : ''}
    </div>
  `;

  card.querySelector('.post-author').addEventListener('click', () => openProfile(authorName));

  card.querySelector('.like-btn').addEventListener('click', async () => {
    try {
      const { liked, likeCount } = await api.toggleLike(post.id);
      const btn = card.querySelector('.like-btn');
      btn.classList.toggle('liked', liked);
      btn.innerHTML = `${liked ? '♥' : '♡'} <span class="like-count">${likeCount}</span>`;
    } catch (err) {
      showToast(err.message);
    }
  });

  const commentsBlock = card.querySelector('.comments-block');
  card.querySelector('.comment-toggle-btn').addEventListener('click', async () => {
    const opening = !commentsBlock.classList.contains('open');
    commentsBlock.classList.toggle('open');
    if (opening) await loadComments(post.id, commentsBlock.querySelector('.comments-list'));
  });

  const deleteBtn = card.querySelector('.delete-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', async () => {
      if (!confirm('Delete this post?')) return;
      try {
        await api.deletePost(post.id);
        card.remove();
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  const commentForm = card.querySelector('.comment-form');
  if (commentForm) {
    commentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = commentForm.querySelector('input');
      const content = input.value.trim();
      if (!content) return;
      try {
        await api.addComment(post.id, content);
        input.value = '';
        await loadComments(post.id, commentsBlock.querySelector('.comments-list'));
        const countEl = card.querySelector('.comment-count');
        countEl.textContent = parseInt(countEl.textContent, 10) + 1;
      } catch (err) {
        showToast(err.message);
      }
    });
  }

  return card;
}

async function loadComments(postId, listEl) {
  listEl.innerHTML = '<p class="empty-state">Loading…</p>';
  try {
    const comments = await api.getComments(postId);
    if (!comments.length) {
      listEl.innerHTML = '<p class="empty-state">No comments yet.</p>';
      return;
    }
    listEl.innerHTML = '';
    comments.forEach((c) => {
      const item = document.createElement('div');
      item.className = 'comment-item';
      const authorName = c.author ? c.author.username : '[deleted]';
      item.innerHTML = `
        <div class="avatar-circle">${initials(authorName)}</div>
        <div><span class="comment-author">${escapeHtml(authorName)}</span>${escapeHtml(c.content)}</div>
      `;
      listEl.appendChild(item);
    });
  } catch (err) {
    listEl.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
  }
}

/* ---------------- Profile ---------------- */

document.getElementById('profile-btn').addEventListener('click', () => {
  setActiveNav(null);
  openProfile(state.currentUser.username);
});

document.getElementById('bio-save-btn').addEventListener('click', async () => {
  const bio = document.getElementById('bio-edit-input').value;
  try {
    await api.updateBio(bio);
    state.currentUser.bio = bio;
    localStorage.setItem('postmark_user', JSON.stringify(state.currentUser));
    document.getElementById('profile-bio').textContent = bio || '';
    document.getElementById('bio-edit').classList.add('hidden');
    showToast('Bio updated');
  } catch (err) {
    showToast(err.message);
  }
});

async function openProfile(username) {
  switchView('profile');
  state.viewingProfile = username;
  document.getElementById('bio-edit').classList.add('hidden');

  try {
    const profile = await api.getProfile(username);
    document.getElementById('profile-avatar').textContent = initials(profile.username);
    document.getElementById('profile-username').textContent = profile.username;
    document.getElementById('profile-bio').textContent = profile.bio || 'No bio yet.';
    document.getElementById('profile-postcount').textContent = profile.postCount;
    document.getElementById('profile-followercount').textContent = profile.followerCount;
    document.getElementById('profile-followingcount').textContent = profile.followingCount;

    const actions = document.getElementById('profile-actions');
    actions.innerHTML = '';
    if (profile.isSelf) {
      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-ghost';
      editBtn.textContent = 'Edit bio';
      editBtn.addEventListener('click', () => {
        document.getElementById('bio-edit-input').value = profile.bio || '';
        document.getElementById('bio-edit').classList.remove('hidden');
      });
      actions.appendChild(editBtn);
    } else {
      const followBtn = document.createElement('button');
      followBtn.className = profile.isFollowing ? 'btn btn-ghost' : 'btn btn-primary';
      followBtn.textContent = profile.isFollowing ? 'Following' : 'Follow';
      followBtn.addEventListener('click', async () => {
        try {
          const { following, followerCount } = await api.toggleFollow(username);
          followBtn.textContent = following ? 'Following' : 'Follow';
          followBtn.className = following ? 'btn btn-ghost' : 'btn btn-primary';
          document.getElementById('profile-followercount').textContent = followerCount;
        } catch (err) {
          showToast(err.message);
        }
      });
      actions.appendChild(followBtn);
    }

    document.getElementById('profile-followercount-wrap').onclick = () => openPeopleList(username, 'followers');
    document.getElementById('profile-followingcount-wrap').onclick = () => openPeopleList(username, 'following');

    const postsContainer = document.getElementById('profile-posts');
    postsContainer.innerHTML = '<p class="empty-state">Loading posts…</p>';
    const posts = await api.getFeed(null, username);
    renderPosts(posts, postsContainer, { emptyMessage: 'No posts yet.' });
  } catch (err) {
    showToast(err.message);
  }
}

document.getElementById('people-back').addEventListener('click', () => switchView('profile'));

async function openPeopleList(username, kind) {
  switchView('people');
  document.getElementById('people-title').textContent = kind === 'followers' ? `People following ${username}` : `People ${username} follows`;
  const list = document.getElementById('people-list');
  list.innerHTML = '<p class="empty-state">Loading…</p>';
  try {
    const people = kind === 'followers' ? await api.getFollowers(username) : await api.getFollowing(username);
    if (!people.length) {
      list.innerHTML = '<p class="empty-state">Nobody here yet.</p>';
      return;
    }
    list.innerHTML = '';
    people.forEach((p) => {
      const item = document.createElement('div');
      item.className = 'people-item';
      item.innerHTML = `
        <div class="avatar-circle">${initials(p.username)}</div>
        <div>
          <div class="username">${escapeHtml(p.username)}</div>
          <div class="bio">${escapeHtml(p.bio || '')}</div>
        </div>
      `;
      item.querySelector('.username').addEventListener('click', () => openProfile(p.username));
      list.appendChild(item);
    });
  } catch (err) {
    list.innerHTML = `<p class="empty-state">${escapeHtml(err.message)}</p>`;
  }
}

/* ---------------- Boot ---------------- */

(function boot() {
  const token = localStorage.getItem('postmark_token');
  const userJson = localStorage.getItem('postmark_user');
  if (token && userJson) {
    state.currentUser = JSON.parse(userJson);
    enterApp();
  } else {
    showAuthScreen();
  }
})();
