const RosApi = require('node-routeros').RouterOSAPI;
const settings = require('./settings.json'); // Ambil config

async function getMikrotikConn() {
    const conn = new RosApi({
        host: settings.mikrotik.host,
        user: settings.mikrotik.user,
        password: settings.mikrotik.password,
        port: settings.mikrotik.port, // Menggunakan port custom
        keepalive: true
    });

    try {
        await conn.connect();
        return conn;
    } catch (err) {
        console.error("? Gagal konek ke Mikrotik:", err.message);
        return null;
    }
}

module.exports = { getMikrotikConn }; // Harus dibungkus kurung kurawal