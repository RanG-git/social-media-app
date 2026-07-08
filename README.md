# Postmark — Mini Social Media App

A small full-stack social media app built for learning/demo purposes.

- **Frontend:** plain HTML, CSS, JavaScript (no framework, no build step)
- **Backend:** Express.js (Node.js)
- **Database:** a JSON file (`backend/data/db.json`) acting as a lightweight database —
  no separate database server to install. (See "Using a real database" below if you
  want to swap in MongoDB/PostgreSQL/SQLite later.)

## Features

- **User profiles** — register/login (JWT auth, hashed passwords), bio editing, avatar initials
- **Posts & comments** — create posts, view a feed, comment on any post
- **Like / follow system** — like/unlike posts, follow/unfollow users, "All posts" vs "Following" feed, followers/following lists

## Project structure

```
social-media-app/
├── backend/
│   ├── server.js          # Express app entry point
│   ├── db.js               # tiny JSON-file "database" helper
│   ├── data/db.json         # the actual data file (auto-created content)
│   ├── middleware/auth.js   # JWT auth middleware
│   ├── routes/
│   │   ├── auth.js          # /api/auth/register, /api/auth/login
│   │   ├── users.js         # profiles, follow/unfollow, followers/following
│   │   ├── posts.js         # feed, create/delete post, like/unlike
│   │   └── comments.js      # list/add/delete comments
│   └── package.json
└── frontend/
    ├── index.html
    ├── css/style.css
    └── js/
        ├── api.js           # fetch wrapper for the backend API
        └── app.js           # UI state + rendering + event wiring
```

## How to run it in VS Code

### 1. Requirements
Install **Node.js** (v18 or later recommended) from https://nodejs.org if you don't have it.
Check it's installed by opening a terminal and running:
```bash
node -v
npm -v
```

### 2. Open the project in VS Code
- Unzip this project.
- In VS Code: `File > Open Folder…` → select the `social-media-app` folder.

### 3. Install backend dependencies
Open a terminal in VS Code (`` Ctrl+` `` / `` Cmd+` ``), then:
```bash
cd backend
npm install
```
This downloads Express, bcryptjs, jsonwebtoken, cors, etc. into `backend/node_modules`.

### 4. Start the server
Still inside `backend/`:
```bash
npm start
```
You should see:
```
🚀 Mini Social Media server running at http://localhost:5000
```

(Optional, for auto-restart on file changes during development:
```bash
npm run dev
```
this uses `nodemon`, already listed as a dev dependency.)

### 5. Open the app
Go to **http://localhost:5000** in your browser. The backend also serves the
frontend files directly, so you only need this one server running — no separate
frontend server or build step required.

### 6. Try it out
- Click **Create account**, sign up a user, and you'll be logged in automatically.
- Write a post from the composer at the top of the feed.
- Open a second browser (or an incognito window) and register a second user to
  test following, liking, and commenting between two accounts.

## API overview

| Method | Endpoint | Auth? | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Create an account |
| POST | `/api/auth/login` | – | Log in, get a JWT |
| GET | `/api/users/:username` | optional | Public profile + stats |
| PUT | `/api/users/me/update` | required | Update your bio/avatar |
| POST | `/api/users/:username/follow` | required | Toggle follow/unfollow |
| GET | `/api/users/:username/followers` | – | List of followers |
| GET | `/api/users/:username/following` | – | List of people they follow |
| GET | `/api/posts?scope=all\|following&username=` | optional | Feed |
| POST | `/api/posts` | required | Create a post |
| DELETE | `/api/posts/:id` | required | Delete your own post |
| POST | `/api/posts/:id/like` | required | Toggle like/unlike |
| GET | `/api/posts/:id/comments` | – | List comments on a post |
| POST | `/api/posts/:id/comments` | required | Add a comment |
| DELETE | `/api/comments/:id` | required | Delete your own comment |

Auth uses a `Bearer <token>` header. The frontend stores the token in
`localStorage` after login/register and attaches it automatically.

## Using a real database instead of the JSON file

The app is intentionally structured so the JSON-file storage is isolated in
`backend/db.js` (just `readDB()` / `writeDB()` / `getNextId()`). To swap in a
real database:

- **MongoDB:** replace `db.js` with a Mongoose connection and models for
  `User`, `Post`, `Comment`, `Follow`, `Like`; update the routes to use
  `await Model.find()/create()` etc. instead of array filtering.
- **PostgreSQL/MySQL:** same idea, using an ORM like Prisma or Sequelize with
  tables mirroring the collections above.
- **Django instead of Express:** the REST endpoints listed above map directly
  onto Django REST Framework viewsets (`User`/`Profile`, `Post`, `Comment`,
  `Follow`, `Like` models) if you'd rather use Django.

## Notes

- This is a learning/demo project: the JSON-file storage is fine for trying
  things out but isn't meant for concurrent production traffic.
- Change `JWT_SECRET` in `backend/middleware/auth.js` (or set the `JWT_SECRET`
  environment variable) before deploying anywhere real.
