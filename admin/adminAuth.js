const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const userFilePath = path.join(__dirname, '../data/user.json');

const adminAuth = {
    validate: (inputUser, inputPass) => {
        try {
            const rawData = fs.readFileSync(userFilePath);
            const userData = JSON.parse(rawData);
            const admin = userData.admins.find(u => u.username === inputUser);
            
            if (!admin) {
                console.log("? User tidak ditemukan di JSON");
                return false;
            }

            const match = bcrypt.compareSync(inputPass, admin.password);
            if (!match) {
                console.log("? Password tidak cocok dengan Hash");
            }
            return match;

        } catch (error) {
            console.error("? Error membaca file user.json:", error.message);
            return false;
        }
    }
};

module.exports = adminAuth;