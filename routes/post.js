const express = require("express");
const router = express.Router();
const passport = require("passport");
const multer = require('multer');
const {v2: cloudinary} = require('cloudinary');
const fs = require('fs').promises; // Використовуємо promises для асинхронних операцій з файлами
const postController = require("../controllers/post");

console.log("Модулі express, passport, multer, cloudinary, fs, postController успішно завантажено.");

// Конфігурація Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});
console.log("Cloudinary налаштовано.");

// Використовуємо локальне дискове сховище Multer для тимчасового зберігання файлів
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        console.log("Multer: Встановлюю папку для тимчасового зберігання: 'uploads/'");
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // Створюємо унікальне ім'я файлу
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const filename = `${file.fieldname}-${uniqueSuffix}-${file.originalname}`;
        console.log(`Multer: Створено ім'я файлу: ${filename}`);
        cb(null, filename);
    },
});

const upload = multer({ storage: storage });

// @route   OPTIONS /api/posts/upload
// @desc    Handle CORS preflight request
// @access  Public (handled by CORS middleware)
router.options("/upload", (req, res) => {
    res.status(200).send();
});

// @route   POST /api/posts/upload
// @desc    Upload image to Cloudinary
// @access  Private
router.post(
    "/upload",
    passport.authenticate("jwt", { session: false }),
    upload.single("image"), // Multer завантажує файл на локальний диск
    async (req, res) => {
        console.log("Оброник маршруту /upload викликано.");
        if (!req.file) {
            console.log("Помилка: Немає завантаженого файлу.");
            return res.status(400).json({ message: "No file uploaded." });
        }

        try {
            console.log(`Крок 1: Файл успішно збережено на локальному диску за шляхом: ${req.file.path}`);
            console.log("Розпочинаю завантаження на Cloudinary...");
            const result = await cloudinary.uploader.upload(req.file.path, {
                folder: "user_uploads",
                // Ви можете додати інші параметри Cloudinary тут
            });

            // Видаляємо тимчасовий файл після завантаження
            console.log("Завантаження на Cloudinary успішно. Видаляю тимчасовий файл...");
            await fs.unlink(req.file.path);

            console.log("Крок 2: Файл успішно завантажено на Cloudinary. Відправляю URL.");
            return res.json({ url: result.secure_url });
        } catch (error) {
            console.error("Помилка завантаження на Cloudinary:", error);
            // Спроба видалити локальний файл, навіть якщо Cloudinary видав помилку
            try {
                await fs.unlink(req.file.path);
                console.log("Тимчасовий файл успішно видалено після помилки.");
            } catch (unlinkError) {
                console.error("Помилка видалення тимчасового файлу:", unlinkError);
            }
            return res.status(500).json({ message: "File upload to Cloudinary failed." });
        }
    }
);


// @route   POST /api/posts
// @desc    Create new post
// @access  Private
router.post(
    "/",
    passport.authenticate("jwt", { session: false }),
    postController.createPost
);

// @route   GET /api/posts
// @desc    Get all posts
// @access  Public
router.get("/", postController.getPostsFilterParams);

// @route   GET /api/posts/:id
// @desc    Get post by id
// @access  Public
router.get("/:id", postController.getPostById);

// @route   PUT /api/posts/:id
// @desc    Update post by id
// @access  Private
router.put(
    "/:id",
    passport.authenticate("jwt", { session: false }),
    postController.updatePost
);

// @route   PUT /api/posts/likes/:id
// @desc    Like/Unlike a post
// @access  Private
router.put(
    "/likes/:id",
    passport.authenticate("jwt", { session: false }),
    postController.updatePostLikes
);

// @route   DELETE /api/posts/:id
// @desc    Delete post
// @access  Private
router.delete(
    "/:id",
    passport.authenticate("jwt", { session: false }),
    postController.deletePost
);

module.exports = router;



// const express = require("express");
// const router = express.Router();
// const passport = require("passport");
// const multer = require('multer');
// const cloudinary = require('cloudinary');
// const { CloudinaryStorage } = require('multer-storage-cloudinary');
// const postController = require("../controllers/post");
//
// // Конфігурація Cloudinary тут, де вона використовується
// cloudinary.config({
//     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//     api_key: process.env.CLOUDINARY_API_KEY,
//     api_secret: process.env.CLOUDINARY_API_SECRET
// });
//
// const storage = new CloudinaryStorage({
//     cloudinary: cloudinary,
//     params: (req, file) => {
//         return {
//             folder: "user_uploads",
//             allowed_formats: ["png", "jpg", "jpeg", "gif", "webp"],
//         };
//     },
// });
//
// const upload = multer({ storage: storage });
//
// // @route   OPTIONS /api/posts/upload
// // @desc    Handle CORS preflight request
// // @access  Public (handled by CORS middleware)
// router.options("/upload", (req, res) => {
//     res.status(200).send();
// });
//
// // @route   POST /api/posts/upload
// // @desc    Upload image to Cloudinary
// // @access  Private
// router.post(
//     "/upload",
//     passport.authenticate("jwt", { session: false }),
//     upload.single("image"),
//     (req, res) => {
//         if (req.file && req.file.path) {
//             return res.json({ url: req.file.path });
//         }
//         return res.status(400).json({ message: "No file uploaded." });
//     }
// );
//
//
// // @route   POST /api/posts
// // @desc    Create new post
// // @access  Private
// router.post(
//     "/",
//     passport.authenticate("jwt", { session: false }),
//     postController.createPost
// );
//
// // @route   GET /api/posts
// // @desc    Get all posts
// // @access  Public
// router.get("/", postController.getPostsFilterParams);
//
// // @route   GET /api/posts/:id
// // @desc    Get post by id
// // @access  Public
// router.get("/:id", postController.getPostById);
//
// // @route   PUT /api/posts/:id
// // @desc    Update post by id
// // @access  Private
// router.put(
//     "/:id",
//     passport.authenticate("jwt", { session: false }),
//     postController.updatePost
// );
//
// // @route   PUT /api/posts/likes/:id
// // @desc    Like/Unlike a post
// // @access  Private
// router.put(
//     "/likes/:id",
//     passport.authenticate("jwt", { session: false }),
//     postController.updatePostLikes
// );
//
// // @route   DELETE /api/posts/:id
// // @desc    Delete post
// // @access  Private
// router.delete(
//     "/:id",
//     passport.authenticate("jwt", { session: false }),
//     postController.deletePost
// );
//
// module.exports = router;