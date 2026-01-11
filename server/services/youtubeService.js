import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import { sanitizeFilename, formatDuration } from '../utils/validator.js';

const execAsync = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to yt-dlp executable - uses environment variable or defaults to 'yt-dlp' in PATH
const YT_DLP_PATH = process.env.YT_DLP_PATH || 'yt-dlp';

// Store for active downloads
const activeDownloads = new Map();

/**
 * Get video information from YouTube using yt-dlp
 * @param {string} url - YouTube video URL
 * @returns {Promise<Object>} - Video metadata
 */
export async function getVideoInfo(url) {
    try {
        console.log(`Fetching info for: ${url}`);

        // Use yt-dlp to get video info in JSON format
        const { stdout } = await execAsync(`"${YT_DLP_PATH}" --dump-json --no-playlist "${url}"`);
        const info = JSON.parse(stdout);

        return {
            id: info.id,
            title: info.title,
            thumbnail: info.thumbnail || info.thumbnails?.[0]?.url,
            duration: info.duration,
            durationFormatted: formatDuration(info.duration),
            channel: info.uploader || info.channel,
            viewCount: info.view_count,
            uploadDate: info.upload_date,
            description: info.description?.substring(0, 200) + '...',
            url: url
        };
    } catch (error) {
        console.error('Error fetching video info:', error);
        throw new Error(`Failed to fetch video information: ${error.message}`);
    }
}

/**
 * Download audio from YouTube video using yt-dlp
 * @param {string} url - YouTube video URL
 * @param {Function} progressCallback - Progress callback function
 * @param {string} duration - Duration limit ('full', '5', '10', '15', '20', '30')
 * @returns {Promise<Object>} - Download result with file path
 */
export async function downloadAudio(url, progressCallback, duration = 'full') {
    const downloadId = uuidv4();
    const downloadsDir = path.join(__dirname, '..', 'downloads');

    try {
        // Get video info first
        const videoInfo = await getVideoInfo(url);
        const safeTitle = sanitizeFilename(videoInfo.title);
        const durationSuffix = duration !== 'full' ? `_${duration}min` : '';
        const filename = `${safeTitle}${durationSuffix}_${downloadId}.mp3`;
        const outputPath = path.join(downloadsDir, filename);
        const outputTemplate = path.join(downloadsDir, `${safeTitle}${durationSuffix}_${downloadId}.%(ext)s`);

        console.log(`Starting download: ${videoInfo.title} (Duration: ${duration})`);

        // Download options
        const args = [
            '--extract-audio',
            '--audio-format', 'mp3',
            '--audio-quality', process.env.DOWNLOAD_QUALITY || '192',
            '--output', outputTemplate,
            '--no-playlist',
            '--no-warnings',
            '--progress',
            '--newline'
        ];

        // Add duration limit if not full
        if (duration !== 'full') {
            const durationSeconds = parseInt(duration) * 60;
            args.push('--download-sections', `*0-${durationSeconds}`);
            args.push('--force-keyframes-at-cuts');
        }

        args.push(url);

        // Create download promise
        const downloadPromise = new Promise((resolve, reject) => {
            const ytDlpProcess = spawn(YT_DLP_PATH, args);

            let lastProgress = 0;

            ytDlpProcess.stdout.on('data', (data) => {
                const output = data.toString();
                console.log('yt-dlp:', output);

                // Try to parse progress
                const progressMatch = output.match(/(\d+\.?\d*)%/);
                if (progressMatch) {
                    const percent = parseFloat(progressMatch[1]);
                    if (percent > lastProgress) {
                        lastProgress = percent;
                        if (progressCallback) {
                            progressCallback({
                                downloadId,
                                percent: Math.round(percent),
                                status: 'downloading'
                            });
                        }
                    }
                }
            });

            ytDlpProcess.stderr.on('data', (data) => {
                console.error('yt-dlp error:', data.toString());
            });

            ytDlpProcess.on('error', (error) => {
                console.error('Download process error:', error);
                activeDownloads.delete(downloadId);
                reject(new Error(`Download failed: ${error.message}`));
            });

            ytDlpProcess.on('close', (code) => {
                if (code === 0) {
                    console.log('Download completed successfully');

                    // Find the downloaded file
                    const files = fs.readdirSync(downloadsDir);
                    const downloadedFile = files.find(file => file.includes(downloadId) && file.endsWith('.mp3'));

                    if (downloadedFile) {
                        const filePath = path.join(downloadsDir, downloadedFile);
                        const fileStats = fs.statSync(filePath);

                        const result = {
                            downloadId,
                            filename: downloadedFile,
                            filepath: filePath,
                            size: fileStats.size,
                            title: videoInfo.title,
                            status: 'completed'
                        };

                        activeDownloads.set(downloadId, result);

                        if (progressCallback) {
                            progressCallback({
                                downloadId,
                                percent: 100,
                                status: 'completed',
                                filename: downloadedFile
                            });
                        }

                        resolve(result);
                    } else {
                        reject(new Error('Downloaded file not found'));
                    }
                } else {
                    activeDownloads.delete(downloadId);
                    reject(new Error(`Download process exited with code ${code}`));
                }
            });
        });

        activeDownloads.set(downloadId, { status: 'downloading', videoInfo });

        return await downloadPromise;

    } catch (error) {
        console.error('Download error:', error);
        activeDownloads.delete(downloadId);
        throw error;
    }
}

/**
 * Get download status
 * @param {string} downloadId - Download ID
 * @returns {Object|null} - Download status or null
 */
export function getDownloadStatus(downloadId) {
    return activeDownloads.get(downloadId) || null;
}

/**
 * Clean up downloaded file
 * @param {string} filepath - File path to delete
 */
export function cleanupFile(filepath) {
    try {
        if (fs.existsSync(filepath)) {
            fs.unlinkSync(filepath);
            console.log(`Cleaned up file: ${filepath}`);
        }
    } catch (error) {
        console.error('Error cleaning up file:', error);
    }
}

/**
 * Clean up old downloads (older than specified time)
 * @param {number} maxAge - Maximum age in milliseconds
 */
export function cleanupOldDownloads(maxAge = 5 * 60 * 1000) {
    const downloadsDir = path.join(__dirname, '..', 'downloads');

    try {
        const files = fs.readdirSync(downloadsDir);
        const now = Date.now();

        files.forEach(file => {
            const filepath = path.join(downloadsDir, file);
            if (file === '.gitkeep') return; // Skip gitkeep

            const stats = fs.statSync(filepath);
            const age = now - stats.mtimeMs;

            if (age > maxAge) {
                cleanupFile(filepath);
            }
        });
    } catch (error) {
        console.error('Error during cleanup:', error);
    }
}

// Auto cleanup every 5 minutes
if (process.env.AUTO_CLEANUP === 'true') {
    setInterval(() => {
        const delay = parseInt(process.env.CLEANUP_DELAY) || 300000;
        cleanupOldDownloads(delay);
    }, 5 * 60 * 1000);
}
