import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { isValidYouTubeUrl } from '../utils/validator.js';
import {
    getVideoInfo,
    downloadAudio,
    getDownloadStatus,
    cleanupFile
} from '../services/youtubeService.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Store for SSE connections (Server-Sent Events for progress)
const progressConnections = new Map();

/**
 * POST /api/video/info
 * Get video information from YouTube URL
 */
router.post('/video/info', async (req, res) => {
    try {
        const { url } = req.body;

        if (!url) {
            return res.status(400).json({
                error: true,
                message: 'YouTube URL is required'
            });
        }

        if (!isValidYouTubeUrl(url)) {
            return res.status(400).json({
                error: true,
                message: 'Invalid YouTube URL'
            });
        }

        const videoInfo = await getVideoInfo(url);

        res.json({
            success: true,
            data: videoInfo
        });
    } catch (error) {
        console.error('Error getting video info:', error);
        res.status(500).json({
            error: true,
            message: error.message || 'Failed to fetch video information'
        });
    }
});

/**
 * POST /api/download
 * Start downloading audio from YouTube video
 */
router.post('/download', async (req, res) => {
    try {
        const { url, duration } = req.body;

        if (!url) {
            return res.status(400).json({
                error: true,
                message: 'YouTube URL is required'
            });
        }

        if (!isValidYouTubeUrl(url)) {
            return res.status(400).json({
                error: true,
                message: 'Invalid YouTube URL'
            });
        }

        // Start download with progress callback
        const progressCallback = (progress) => {
            console.log(`Download progress: ${progress.percent}%`);
        };

        // Pass duration to downloadAudio (default to 'full')
        const result = await downloadAudio(url, progressCallback, duration || 'full');

        res.json({
            success: true,
            data: {
                downloadId: result.downloadId,
                filename: result.filename,
                title: result.title,
                size: result.size,
                message: 'Download completed successfully'
            }
        });
    } catch (error) {
        console.error('Error downloading audio:', error);
        res.status(500).json({
            error: true,
            message: error.message || 'Failed to download audio'
        });
    }
});

/**
 * GET /api/download/:id
 * Get download status or serve the file
 */
router.get('/download/:id', (req, res) => {
    try {
        const { id } = req.params;
        const download = getDownloadStatus(id);

        if (!download) {
            return res.status(404).json({
                error: true,
                message: 'Download not found'
            });
        }

        if (download.status === 'downloading') {
            return res.json({
                success: true,
                data: {
                    status: 'downloading',
                    message: 'Download in progress'
                }
            });
        }

        if (download.status === 'completed' && download.filepath) {
            // Serve the file
            res.download(download.filepath, download.filename, (err) => {
                if (err) {
                    console.error('Error sending file:', err);
                    if (!res.headersSent) {
                        res.status(500).json({
                            error: true,
                            message: 'Error downloading file'
                        });
                    }
                } else {
                    // Clean up file after download
                    setTimeout(() => {
                        cleanupFile(download.filepath);
                    }, 1000);
                }
            });
        } else {
            res.status(500).json({
                error: true,
                message: 'Download file not found'
            });
        }
    } catch (error) {
        console.error('Error serving download:', error);
        res.status(500).json({
            error: true,
            message: 'Failed to serve download'
        });
    }
});

export default router;
