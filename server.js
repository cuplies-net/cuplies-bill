const express = require('express');
const path = require('path');
const session = require('express-session');
const settings = require('./config/settings.json');
const adminAuth = require('./admin/adminAuth');
const { adminUtama } = require('./admin/adminUtama');

/** * ==========================================
 * 0. KONFIGURASI MIKROTIK (REVISI FIX)
 * ==========================================
 * Menggunakan .RouterOSAPI untuk menghindari "Not a constructor" error.
 */
const RouterOSClient = require('node-routeros').RouterOSAPI; 

const conn = new RouterOSClient({
    host: settings.mikrotik.host,
    user: settings.mikrotik.user,
    password: settings.mikrotik.password,
    port: settings.mikrotik.port,
    keepalive: true
});

// Fungsi koneksi otomatis agar 'conn' siap digunakan oleh API
async function connectToRouter() {
    try {
        if (conn.connected) return;
        await conn.connect();
        console.log(`? API DASHBOARD SIAP: ${settings.mikrotik.host}`);
    } catch (err) {
        // INI PENTING: Baca pesan ini di terminal Anda!
        console.error("? PENYEBAB API GAGAL:", err.message);
        setTimeout(connectToRouter, 5000); 
    }
}
connectToRouter();

const app = express();

/** * ==========================================
 * 1. MIDDLEWARE & SECURITY
 * ==========================================
 */
app.use((req, res, next) => {
    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data:; connect-src 'self' *; media-src 'self' data:;"
    );
    next();
});

app.set('view engine', 'ejs');
app.set('views', [
    path.join(__dirname, 'admin'),
    path.join(__dirname, 'teknisi'),
    path.join(__dirname, 'agen'),
    path.join(__dirname, 'pelanggan')
]);

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/** * ==========================================
 * 2. SESSION SETUP
 * ==========================================
 */
app.use(session({
    secret: settings.app.secret || 'cuplies-secret-key',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

const isAdmin = (req, res, next) => {
    if (req.session.role === 'admin') return next();
    if (req.xhr) return res.status(401).json({ success: false, message: 'Unauthorized' });
    res.redirect('/admin/login');
};

/** * ==========================================
 * 3. API ROUTES (MIKROTIK)
 * ==========================================
 */

// API: Daftar Interface
app.get('/admin/api/interfaces', isAdmin, async (req, res) => {
    if (!conn || !conn.connected) {
        return res.status(503).json({ success: false, message: "Router Offline" });
    }
    try {
        const interfaces = await conn.write('/interface/print');
        const activeInterfaces = interfaces.map(i => ({
            name: i.name,
            running: i.running
        }));
        res.json({ success: true, data: activeInterfaces });
    } catch (error) {
        console.error("Error MikroTik:", error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// API: Live Traffic Monitor
app.get('/admin/api/traffic/:interface', isAdmin, async (req, res) => {
    if (!conn || !conn.connected) return res.status(503).json({ success: false });
    const iface = req.params.interface;
    try {
        const data = await conn.write('/interface/monitor-traffic', [
            '=interface=' + iface,
            '=once='
        ]);
        if (data && data[0]) {
            const rx = (parseInt(data[0]['rx-bits-per-second']) / 1024 / 1024).toFixed(2);
            const tx = (parseInt(data[0]['tx-bits-per-second']) / 1024 / 1024).toFixed(2);
            res.json({ success: true, rx, tx });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// API: Dashboard Stats (CPU, Uptime, Resource)
app.get('/admin/api/dashboard-stats', isAdmin, async (req, res) => {
    if (!conn || !conn.connected) return res.status(503).json({ success: false });
    try {
        const stats = await conn.write('/system/resource/print');
        if (stats && stats[0]) {
            const s = stats[0];
            res.json({
                success: true,
                data: {
                    system: {
                        cpu_load: (s['cpu-load'] || 0) + "%",
                        uptime: s['uptime'] || "0-00:00:00",
                        free_memory: s['free-memory'] ? (parseInt(s['free-memory']) / 1024 / 1024).toFixed(1) + " MiB" : "0 MiB",
                        free_hdd: s['free-hdd-space'] ? (parseInt(s['free-hdd-space']) / 1024 / 1024).toFixed(1) + " MiB" : "0 MiB"
                    },
                    sales: { today_rp: "0", today_vcr: "0", month_rp: "0", month_vcr: "0" }
                }
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

/** * ==========================================
 * 4. PAGE ROUTES
 * ==========================================
 */

app.get('/', (req, res) => res.redirect('/admin/login'));

app.get('/admin/login', (req, res) => {
    if (req.session.role === 'admin') return res.redirect('/admin/dashboard');
    res.render('login', { settings }); 
});

app.post('/admin/login', async (req, res) => {
    const { username, password } = req.body;
    if (adminAuth.validate(username, password)) {
        req.session.role = 'admin';
        req.session.user = username;
        console.log(`? Admin [${username}] login dari IP: ${req.ip}`);
        return res.redirect('/admin/dashboard');
    } else {
        return res.send('<script>alert("Kredensial Salah!"); window.location="/admin/login";</script>');
    }
});

app.get('/admin/dashboard', isAdmin, adminUtama);

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/admin/login');
});

/** * ==========================================
 * 5. SERVER START
 * ==========================================
 */
const PORT = settings.app.port || 3000;
app.listen(PORT, () => {
    console.log(`\n?? CUPLIES-BILL SECURE MODE ACTIVE`);
    console.log(`?? Dashboard: http://localhost:${PORT}/admin/dashboard`);
    console.log(`?? Login: http://localhost:${PORT}/admin/login\n`);
});