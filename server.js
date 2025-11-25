require('dotenv').config();

const express = require('express');
const axios = require('axios');
const cors = require('cors');
const querystring = require('querystring');
const cookieParser = require('cookie-parser');
const path = require('path');
const https = require('https');
const fs = require('fs');
const { HttpsProxyAgent } = require('https-proxy-agent');
const { SocksProxyAgent } = require('socks-proxy-agent');

const app = express();
const PORT = process.env.PORT || 8888;
const HTTPS_PORT = process.env.HTTPS_PORT || 8443;

let SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID || '';
let SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET || '';

const REDIRECT_URIS = {
    localhost: 'http://localhost:8888/callback',
    localhost_https: 'https://localhost:8443/callback',
    ip_local: 'http://127.0.0.1:8888/callback',
    ip_local_https: 'https://127.0.0.1:8443/callback'
};

const PROXY_URL = process.env.PROXY_URL || process.env.HTTP_PROXY || process.env.HTTPS_PROXY;

function getProxyAgent(targetUrl) {
    if (!PROXY_URL) return undefined;

    const url = new URL(targetUrl);

    if (PROXY_URL.startsWith('socks://') || PROXY_URL.startsWith('socks5://') || PROXY_URL.startsWith('socks4://')) {
        console.log(`Using SOCKS proxy: ${PROXY_URL}`);
        return new SocksProxyAgent(PROXY_URL);
    } else {
        console.log(`Using HTTP/HTTPS proxy: ${PROXY_URL}`);
        return new HttpsProxyAgent(PROXY_URL);
    }
}

function getAxiosConfig(targetUrl) {
    const agent = getProxyAgent(targetUrl);
    return agent ? { httpsAgent: agent, proxy: false } : {};
}

app.use(cors());
app.use(express.json());
app.use(cookieParser());

const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    console.log('Serving React build from dist/');
} else {
    app.use(express.static('.'));
    console.log('dist/ not found, serving static files from root');
}

const sessions = new Map();

app.get('/api/spotify/config', (req, res) => {
    res.json({
        clientId: SPOTIFY_CLIENT_ID,
        hasCredentials: !!(SPOTIFY_CLIENT_ID && SPOTIFY_CLIENT_SECRET),
        redirectUri: REDIRECT_URIS.ip_local
    });
});

app.get('/api/spotify/login', (req, res) => {
    const state = generateRandomString(16);
    const scope = 'user-read-private user-read-email playlist-modify-public playlist-modify-private user-library-read user-library-modify';

    let redirectUri = REDIRECT_URIS.ip_local;

    if (req.query.redirect_type === 'https') {
        redirectUri = REDIRECT_URIS.ip_local_https;
    }

    res.redirect('https://accounts.spotify.com/authorize?' +
        querystring.stringify({
            response_type: 'code',
            client_id: SPOTIFY_CLIENT_ID,
            scope: scope,
            redirect_uri: redirectUri,
            state: state
        }));
});

app.get('/callback', async (req, res) => {
    const code = req.query.code || null;
    const state = req.query.state || null;

    if (state === null) {
        res.redirect('/#' +
            querystring.stringify({
                error: 'state_mismatch'
            }));
    } else {
        const isHttps = req.protocol === 'https';
        const host = req.hostname;
        let redirectUri = REDIRECT_URIS.ip_local;

        if (isHttps) {
            redirectUri = host === 'localhost' ? REDIRECT_URIS.localhost_https : REDIRECT_URIS.ip_local_https;
        } else {
            redirectUri = host === 'localhost' ? REDIRECT_URIS.localhost : REDIRECT_URIS.ip_local;
        }

        const authOptions = {
            method: 'post',
            url: 'https://accounts.spotify.com/api/token',
            data: querystring.stringify({
                code: code,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code'
            }),
            headers: {
                'Authorization': 'Basic ' + Buffer.from(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        };

        try {
            const proxyConfig = getAxiosConfig('https://accounts.spotify.com');
            const response = await axios({
                ...authOptions,
                ...proxyConfig
            });
            const { access_token, refresh_token, expires_in } = response.data;

            const sessionId = generateRandomString(32);
            sessions.set(sessionId, {
                access_token,
                refresh_token,
                expires_at: Date.now() + (expires_in * 1000)
            });

            res.redirect('/#' +
                querystring.stringify({
                    session: sessionId,
                    success: true
                }));
        } catch (error) {
            console.error('Token exchange error:', error.response?.data || error);
            res.redirect('/#' +
                querystring.stringify({
                    error: 'invalid_token'
                }));
        }
    }
});

app.post('/api/spotify/search', async (req, res) => {
    const sessionId = req.headers['session-id'];
    const session = sessions.get(sessionId);
    const { query, type = 'track' } = req.body;

    if (!session) {
        return res.status(401).json({ error: 'No session found' });
    }

    // Auto-refresh token if expired
    if (session.expires_at && Date.now() >= session.expires_at) {
        try {
            const proxyConfig = getAxiosConfig('https://accounts.spotify.com');
            const refreshResponse = await axios.post(
                'https://accounts.spotify.com/api/token',
                querystring.stringify({
                    grant_type: 'refresh_token',
                    refresh_token: session.refresh_token
                }),
                {
                    headers: {
                        'Authorization': 'Basic ' + Buffer.from(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET).toString('base64'),
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    ...proxyConfig
                }
            );

            session.access_token = refreshResponse.data.access_token;
            session.expires_at = Date.now() + (refreshResponse.data.expires_in * 1000);
        } catch (refreshError) {
            console.error('Token refresh failed:', refreshError.message);
            return res.status(401).json({ error: 'Token expired and refresh failed' });
        }
    }

    try {
        const proxyConfig = getAxiosConfig('https://api.spotify.com');
        const response = await axios.get('https://api.spotify.com/v1/search', {
            params: { q: query, type: type, limit: 10 },
            headers: { 'Authorization': 'Bearer ' + session.access_token },
            ...proxyConfig
        });
        res.json(response.data);
    } catch (error) {
        console.error('Search error:', error.message);
        res.status(error.response?.status || 500).json({
            error: 'Search failed',
            details: error.message
        });
    }
});

app.post('/api/spotify/me/tracks', async (req, res) => {
    const sessionId = req.headers['session-id'];
    const session = sessions.get(sessionId);
    const { uris } = req.body;

    if (!session) {
        return res.status(401).json({ error: 'No session found' });
    }

    // Auto-refresh token if expired
    if (session.expires_at && Date.now() >= session.expires_at) {
        try {
            const proxyConfig = getAxiosConfig('https://accounts.spotify.com');
            const refreshResponse = await axios.post(
                'https://accounts.spotify.com/api/token',
                querystring.stringify({
                    grant_type: 'refresh_token',
                    refresh_token: session.refresh_token
                }),
                {
                    headers: {
                        'Authorization': 'Basic ' + Buffer.from(SPOTIFY_CLIENT_ID + ':' + SPOTIFY_CLIENT_SECRET).toString('base64'),
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    ...proxyConfig
                }
            );

            session.access_token = refreshResponse.data.access_token;
            session.expires_at = Date.now() + (refreshResponse.data.expires_in * 1000);
        } catch (refreshError) {
            console.error('Token refresh failed:', refreshError.message);
            return res.status(401).json({ error: 'Token expired and refresh failed' });
        }
    }

    try {
        const proxyConfig = getAxiosConfig('https://api.spotify.com');
        await axios.put(
            'https://api.spotify.com/v1/me/tracks',
            { ids: uris },
            {
                headers: {
                    'Authorization': 'Bearer ' + session.access_token,
                    'Content-Type': 'application/json'
                },
                ...proxyConfig
            }
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error adding tracks:', error.message);
        res.status(error.response?.status || 500).json({
            error: 'Failed to add to liked songs',
            details: error.message
        });
    }
});

app.post('/api/yandex/playlist/resolve', async (req, res) => {
    const { url: playlistUrl } = req.body;

    try {
        const headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/142.0.0.0',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7'
        };

        const response = await axios.get(playlistUrl, { headers });
        const html = response.data;

        // Try iframe regex patterns
        const iframeRegex = /iframe[^>]+src="https:\/\/music\.yandex\.ru\/iframe\/playlist\/([^\/]+)\/(\d+)"/i;
        const match = html.match(iframeRegex);

        if (match) {
            return res.json({ owner: match[1], playlistId: match[2] });
        }

        const altRegex = /iframe[^>]+src=['"]([^'"]*\/iframe\/playlist\/[^'"]+)['"]/i;
        const altMatch = html.match(altRegex);

        if (altMatch) {
            const parts = altMatch[1].split('/');
            return res.json({ owner: parts[parts.length - 2], playlistId: parts[parts.length - 1] });
        }

        // Try embedded JSON data in script tags
        const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
        let scriptMatch;

        while ((scriptMatch = scriptRegex.exec(html)) !== null) {
            const scriptContent = scriptMatch[1];

            if (scriptContent.length < 100) continue;

            if (scriptContent.includes('"kind"') && scriptContent.includes('"owner"')) {
                let ownerMatch = scriptContent.match(/"owner":\s*\{\s*"login":"([^"]+)"/);
                if (!ownerMatch) {
                    ownerMatch = scriptContent.match(/"login":"([^"]+)"/);
                }

                const kindMatch = scriptContent.match(/"kind":(\d+)/);

                if (kindMatch && ownerMatch) {
                    return res.json({ owner: ownerMatch[1], playlistId: kindMatch[1] });
                }

                const playlistMatch = scriptContent.match(/"playlist":\s*\{[^}]*"kind":(\d+)[^}]*"owner":\s*\{[^}]*"login":"([^"]+)"/s);
                if (playlistMatch) {
                    return res.json({ owner: playlistMatch[2], playlistId: playlistMatch[1] });
                }
            }
        }

        // Fallback: search entire HTML
        const htmlKindMatch = html.match(/"kind":(\d+)/);
        const htmlOwnerMatch = html.match(/"owner":\s*\{\s*"login":"([^"]+)"/);

        if (htmlKindMatch && htmlOwnerMatch) {
            return res.json({ owner: htmlOwnerMatch[1], playlistId: htmlKindMatch[1] });
        }

        throw new Error('Could not extract playlist data from HTML');
    } catch (error) {
        console.error('Error resolving playlist:', error.message);
        res.status(500).json({
            error: 'Failed to resolve playlist from link',
            details: error.message
        });
    }
});

app.post('/api/yandex/playlist/public', async (req, res) => {
    const { playlistId, owner } = req.body;

    try {
        const url = playlistId?.startsWith('lk.')
            ? `https://music.yandex.ru/handlers/playlist.jsx?kinds=${playlistId}`
            : `https://music.yandex.ru/handlers/playlist.jsx?owner=${owner}&kinds=${playlistId}`;

        const headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/142.0.0.0',
            'Accept': '*/*',
            'Referer': 'https://music.yandex.ru/',
            'X-Requested-With': 'XMLHttpRequest'
        };

        const response = await axios.get(url, { headers });
        const playlist = response.data.playlist;

        if (!playlist) {
            throw new Error('Playlist not found in response');
        }

        res.json({
            title: playlist.title,
            trackCount: playlist.trackCount,
            owner: playlist.owner,
            tracks: playlist.tracks || []
        });
    } catch (error) {
        console.error('Error loading playlist:', error.message);
        res.status(error.response?.status || 500).json({
            error: 'Failed to get public playlist',
            details: error.message
        });
    }
});

app.get('*', (req, res) => {
    if (fs.existsSync(distPath)) {
        res.sendFile(path.join(distPath, 'index.html'));
    } else {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

function generateRandomString(length) {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < length; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

app.listen(PORT, '0.0.0.0', () => {
    console.log(`
    🎵 MusicBridge Server is running!

    HTTP Server: http://localhost:${PORT}
    Alternative: http://127.0.0.1:${PORT}

    ${SPOTIFY_CLIENT_ID ? `✅ Spotify credentials: Configured` : `⚠️  Spotify credentials: NOT configured - set in .env file`}

    📌 Redirect URI для Spotify:
    http://127.0.0.1:8888/callback (рекомендуется)

    ${PROXY_URL ? `🌐 Прокси включен: ${PROXY_URL}\n    ✅ Все запросы к Spotify будут через прокси` : `⚠️  Прокси не настроен\n    Для работы Spotify через VPN установите PROXY_URL в .env файле\n    Пример: PROXY_URL=http://127.0.0.1:7890`}

    Press Ctrl+C to stop the server
    `);
});

try {
    const privateKey = fs.readFileSync('server.key', 'utf8');
    const certificate = fs.readFileSync('server.cert', 'utf8');

    const httpsServer = https.createServer({
        key: privateKey,
        cert: certificate
    }, app);

    httpsServer.listen(HTTPS_PORT, () => {
        console.log(`
        🔒 HTTPS Server: https://localhost:${HTTPS_PORT}
        Alternative: https://127.0.0.1:${HTTPS_PORT}
        `);
    });
} catch (error) {
    console.log('HTTPS server not started (certificates not found)');
}