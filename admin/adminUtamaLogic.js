// admin/adminUtamaLogic.js

// 1. WAJIB IMPORT: Pastikan path ini benar sesuai lokasi file config mikrotik Anda
const { getMikrotikConn } = require('../config/mikrotik'); 

async function getDashboardData() {
    let conn;
    try {
        conn = await getMikrotikConn();
        
        // 2. Ambil data secara paralel. 
        // Gunakan default value [] agar destructuring tidak error jika conn null
        const [pppActive, pppSecret, hsActive, resource, health, clock] = conn ? await Promise.all([
            conn.write('/ppp/active/print'),
            conn.write('/ppp/secret/print'),
            conn.write('/ip/hotspot/active/print'),
            conn.write('/system/resource/print'),
            conn.write('/system/health/print'), 
            conn.write('/system/clock/print')
        ]) : [[], [], [], [], [], []];

        // Ambil elemen pertama dari array hasil print
        const res = (resource && resource.length > 0) ? resource[0] : {};
        const clk = (clock && clock.length > 0) ? clock[0] : {};

        // Data Income (Placeholder)
        const incomeData = { 
            today_vcr: "224", 
            today_rp: "348.500", 
            month_vcr: "224", 
            month_rp: "348.500" 
        };

        // Kalkulasi konversi satuan (Byte ke GiB/MiB)
        const toGiB = (bytes) => bytes ? (parseInt(bytes) / (1024 * 1024 * 1024)).toFixed(2) + " GiB" : "0 GiB";

        return {
            // Data Network
            online_pppoe: pppActive.length || 0,
            total_pppoe: pppSecret.length || 0,
            offline_pppoe: Math.max(0, (pppSecret.length || 0) - (pppActive.length || 0)),
            online_hotspot: hsActive.length || 0,
            
            // Data System
            system: {
                // Perbaikan: Cek jika clk.date ada sebelum digabung
                date_time: clk.date ? `${clk.date} ${clk.time}` : "-",
                uptime: res.uptime || "0s",
                board_name: res['board-name'] || "N/A",
                model: res.model || "N/A",
                ros_version: res.version || "Offline",
                cpu_load: res['cpu-load'] ? res['cpu-load'] + "%" : "0%",
                free_memory: toGiB(res['free-memory']),
                free_hdd: toGiB(res['free-hdd-space'])
            },
            
            // Data Sales & ACS Placeholder
            sales: incomeData,
            total_devices: 0, 
            online_devices: 0, 
            offline_devices: 0 
        };

    } catch (err) {
        console.error("❌ Logic Error:", err.message);
        // Kembalikan struktur object yang sama agar EJS tidak error 'undefined'
        return { 
            online_pppoe: 0, total_pppoe: 0, offline_pppoe: 0, online_hotspot: 0,
            system: { 
                uptime: "Offline", 
                cpu_load: "0%", 
                free_memory: "0 GiB", 
                free_hdd: "0 GiB", 
                board_name: "Error",
                ros_version: "Offline",
                date_time: "-"
            },
            sales: { today_rp: "0", today_vcr: "0", month_rp: "0", month_vcr: "0" },
            total_devices: 0, online_devices: 0, offline_devices: 0
        };
    } finally {
        // Tutup koneksi agar tidak memory leak/session limit di Mikrotik
        if (conn && conn.connected) {
            try {
                await conn.close();
            } catch (e) {
                // ignore close error
            }
        }
    }
}

module.exports = { getDashboardData };