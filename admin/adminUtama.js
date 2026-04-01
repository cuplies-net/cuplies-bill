// /root/cuplies-bill/admin/adminUtama.js
const { getDashboardData } = require('./adminUtamaLogic'); 

async function adminUtama(req, res) {
    try {
        // Ambil data dari logic
        const dashboardData = await getDashboardData(); 
        
        // Pastikan settings tidak undefined untuk mencegah error di <title>
        const settings = req.app.locals.settings || { app: { name: 'CUPLIES-BILL' } };

        res.render('adminUtama', { 
            user: req.session.user || 'Admin',
            settings: settings,
            // Jika dashboardData gagal/null, kirim object kosong agar EJS tidak crash
            data: dashboardData || { system: {}, sales: {} }, 
            req: req 
        });
    } catch (error) {
        console.error("? Render Error:", error);
        res.status(500).send(`Terjadi kesalahan pada server: ${error.message}`);
    }
}

module.exports = { adminUtama };