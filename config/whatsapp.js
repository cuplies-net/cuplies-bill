const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const qrcode = require('qrcode-terminal');

async function connectToWhatsApp() {
    // 1. Ambil versi Baileys terbaru agar tidak out-of-date
    const { version, isLatest } = await fetchLatestBaileysVersion();
    console.log(`Menggunakan WA v${version.join('.')}, terbaru: ${isLatest}`);

    const { state, saveCreds } = await useMultiFileAuthState('whatsapp_auth');

    const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: ["Cuplies-Bill", "Chrome", "1.0.0"],
        printQRInTerminal: false, // Kita handle manual di bawah
        patchMessageBeforeSending: (message) => {
            const requiresPatch = !!(
                message.buttonsMessage ||
                message.templateMessage ||
                message.listMessage
            );
            if (requiresPatch) {
                message = {
                    viewOnceMessage: {
                        message: {
                            messageContextInfo: {
                                deviceListMetadata: {},
                                deviceListMetadataVersion: 2
                            },
                            ...message
                        }
                    }
                };
            }
            return message;
        }
    });

    // Simpan kredensial setiap ada perubahan
    sock.ev.on('creds.update', saveCreds);

    // Monitoring Koneksi
    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        // Tampilkan QR Code jika muncul
        if (qr) {
            console.log('\n--- SCAN QR DI BAWAH INI ---');
            qrcode.generate(qr, { small: true });
        }

        if (connection === 'close') {
            const statusCode = (lastDisconnect.error instanceof Boom)?.output?.statusCode;
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

            console.log(`Koneksi terputus (Status: ${statusCode}). Reconnect: ${shouldReconnect}`);

            if (shouldReconnect) {
                // Beri jeda 3 detik sebelum mencoba lagi agar tidak loop cepat
                setTimeout(() => {
                    connectToWhatsApp();
                }, 3000);
            } else {
                console.log('❌ Anda telah Logout. Silakan hapus folder whatsapp_auth dan scan ulang.');
            }
        } else if (connection === 'open') {
            console.log('✅ WHATSAPP BERHASIL TERHUBUNG!');
        }
    });

    return sock;
}

module.exports = connectToWhatsApp;