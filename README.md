# 🎵 YouTube Audio Downloader

A simple, modern web application for downloading audio from YouTube videos with **duration selection** support. Built with vanilla HTML/JS frontend and Node.js backend.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/Node-18.x+-339933.svg)

## ✨ Features

- 🔗 **Simple URL Input** - Just paste a YouTube URL
- 📺 **Video Preview** - See thumbnail, title, duration and views
- ⏱️ **Duration Selection** - Download 5, 10, 15, 20, 30 min or full video
- 📊 **Progress Tracking** - Real-time download progress
- 🎵 **High-Quality MP3** - 192kbps audio quality
- 📜 **Download History** - Keep track of recent downloads
- 🎨 **Modern UI** - Beautiful dark theme with animations
- 📱 **Responsive** - Works on desktop and mobile

## 🛠️ Tech Stack

- **Frontend:** Vanilla HTML, CSS, JavaScript (no framework!)
- **Backend:** Node.js, Express
- **Audio Processing:** yt-dlp, ffmpeg

## 📋 Prerequisites

- **Node.js** v18 or higher
- **yt-dlp** - YouTube download tool
- **ffmpeg** - Audio processing

### Installing yt-dlp (Windows)

```bash
winget install yt-dlp.yt-dlp
```

### Installing ffmpeg (Windows)

```bash
winget install ffmpeg
```

## 🚀 Quick Start

```bash
# 1. Clone the repository
git clone <repository-url>
cd youtubedownloader

# 2. Install server dependencies
cd server
npm install

# 3. Start the server
npm run dev

# 4. Open browser
# Go to http://localhost:3001
```

## 📁 Project Structure

```
youtubedownloader/
├── public/
│   └── index.html      # Complete frontend (HTML + CSS + JS)
│
├── server/
│   ├── app.js          # Express server
│   ├── routes/
│   │   └── download.js # API routes
│   ├── services/
│   │   └── youtubeService.js  # yt-dlp integration
│   ├── utils/
│   │   └── validator.js       # URL validation
│   ├── downloads/      # Temporary download folder
│   └── package.json
│
├── .gitignore
├── package.json
└── README.md
```

## 🎯 Usage

1. Open **http://localhost:3001** in your browser
2. Paste a YouTube URL
3. Click **"GET VIDEO INFO"**
4. Select duration: **5 min**, **10 min**, **15 min**, **20 min**, **30 min**, or **Full Video**
5. Click **"DOWNLOAD AUDIO (MP3)"**
6. Wait for download to complete
7. MP3 file saves automatically!

## ⚙️ Configuration

Edit `server/.env`:

```env
PORT=3001
NODE_ENV=development
DOWNLOAD_QUALITY=192
```

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/video/info` | Get video metadata |
| POST | `/api/download` | Start download with duration |
| GET | `/api/download/:id` | Get download file |

## ⚠️ Legal Notice

**For personal use only!**

- Only download content you have rights to
- Respect YouTube's Terms of Service
- Not for commercial use
- Be aware of copyright laws

## 📝 Changelog

### v2.0.0 (Vanilla JS Edition)
- ✨ Complete rewrite with vanilla HTML/JS
- ✨ Added duration selection (5, 10, 15, 20, 30 min)
- ✨ Single server architecture (port 3001 only)
- ✨ No npm/build step required for frontend
- ✨ Simplified project structure

### v1.0.0 (React Edition)
- Initial release with React.js frontend

## 🤝 Contributing

Contributions welcome! Please open an issue or PR.

## 📄 License

MIT License - See LICENSE file for details.

---

**Made with ❤️ - Simple, Fast, No Framework**
