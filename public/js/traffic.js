// Inisialisasi variabel global untuk grafik
let trafficChart;
const ctx = document.getElementById('trafficChart').getContext('2d');

// 1. Fungsi untuk membuat kerangka grafik pertama kali
function initChart() {
    trafficChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // Akan diisi label waktu (jam:menit:detik)
            datasets: [
                { 
                    label: 'Download (RX)', 
                    borderColor: '#0ea5e9', // Warna biru sky
                    data: [], 
                    fill: true, 
                    backgroundColor: 'rgba(14, 165, 233, 0.1)', // Efek bayangan biru
                    tension: 0.4 // Membuat garis melengkung halus (smooth)
                },
                { 
                    label: 'Upload (TX)', 
                    borderColor: '#a855f7', // Warna ungu
                    data: [], 
                    fill: true, 
                    backgroundColor: 'rgba(168, 85, 247, 0.1)', // Efek bayangan ungu
                    tension: 0.4 
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, grid: { color: '#1e293b' } }, // Garis horizontal gelap
                x: { display: false } // Sembunyikan label X agar tidak penuh
            },
            plugins: {
                legend: { display: false } // Sembunyikan kotak keterangan di atas
            }
        }
    });
}

// 2. Fungsi utama untuk mengambil data dari MikroTik melalui API Node.js
async function updateTraffic() {
    // Ambil nama interface yang sedang dipilih di dropdown (misal: ether1)
    const iface = document.getElementById('interface-selector').value;
    
    try {
        // Kirim permintaan ke backend dengan parameter interface
        const response = await fetch(`/admin/api/traffic/${iface}`);
        const result = await response.json();

        if (result.success) {
            // Update teks angka RX dan TX di dashboard
            document.getElementById('rx-val').innerText = `RX: ${result.rx} Mbps`;
            document.getElementById('tx-val').innerText = `TX: ${result.tx} Mbps`;

            // Tambahkan data baru ke dalam grafik
            const now = new Date().toLocaleTimeString();
            trafficChart.data.labels.push(now); // Tambah label waktu
            trafficChart.data.datasets[0].data.push(result.rx); // Tambah poin RX
            trafficChart.data.datasets[1].data.push(result.tx); // Tambah poin TX

            // Batasi jumlah titik di grafik (maksimal 20 titik) agar tidak berat
            if (trafficChart.data.labels.length > 20) {
                trafficChart.data.labels.shift(); // Hapus data paling lama
                trafficChart.data.datasets[0].data.shift();
                trafficChart.data.datasets[1].data.shift();
            }
            
            // Perbarui tampilan grafik tanpa animasi (agar performa ringan)
            trafficChart.update('none');
        }
    } catch (e) {
        console.error("Traffic Error:", e);
    }
}

// Jalankan inisialisasi dan set interval
initChart();
setInterval(updateTraffic, 2000); // Ambil data setiap 2 detik
