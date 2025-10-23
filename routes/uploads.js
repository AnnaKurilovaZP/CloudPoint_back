const express = require("express");
const router = express.Router();
const multer = require('multer');
const {v2: cloudinary} = require('cloudinary');
const fs = require('fs').promises;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // Вказуємо папку для тимчасового зберігання
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Створюємо унікальне ім'я файлу
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const filename = `${file.fieldname}-${uniqueSuffix}-${file.originalname}`;
        cb(null, filename);
    },
});

const upload = multer({ storage: storage });

// @route   POST /api/upload
// @desc    Upload image to Cloudinary (Public, for registration/guests)
// @access  Public
router.post(
    "/", // Маршрут буде /api/upload, коли підключений в server.js
    upload.single("image"), // Очікуємо поле 'image' з фронтенду
    async (req, res) => {
        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded." });
        }

        try {
            // Завантаження файлу на Cloudinary
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: "guest_avatars", // Окрема папка для аватарів
            });

            // Видалення тимчасового файлу з локального диска
            await fs.unlink(req.file.path);

            return res.json({ url: result.secure_url });
        } catch (error) {
            console.error("Помилка завантаження на Cloudinary:", error);

            // Спроба видалити локальний файл навіть у разі помилки Cloudinary
            try {
                await fs.unlink(req.file.path);
            } catch (unlinkError) {
                console.error("Помилка видалення тимчасового файлу:", unlinkError);
            }
            return res.status(500).json({ message: "File upload failed." });
        }
    }
);

module.exports = router;