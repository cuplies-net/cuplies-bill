function updateClock() {
    const now = new Date();
    const clockElement = document.getElementById('live-clock');
    
    if (clockElement) {
        const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                        now.getMinutes().toString().padStart(2, '0') + ':' + 
                        now.getSeconds().toString().padStart(2, '0');
        
        const dateStr = now.toLocaleDateString('id-ID', { 
            weekday: 'short', 
            day: 'numeric', 
            month: 'short',
            year: 'numeric' 
        });
        
        clockElement.innerText = dateStr.toUpperCase() + ' | ' + timeStr;
    }
}

// Jalankan segera setelah file dimuat
setInterval(updateClock, 1000);
updateClock();

// Tambahkan juga fungsi fetch data Anda di sini jika perlu
