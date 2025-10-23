const Post = require("../models/Post");
const Flavor = require("../models/Flavor");
const BowlType = require("../models/BowlType");
const TobaccoFirm = require("../models/TobaccoFirm");

const queryCreator = require("../commonHelpers/queryCreator");
const filterParser = require("../commonHelpers/filterParser");
const _ = require("lodash");

// Збереження фото
const multer = require('multer');
const cloudinary = require('cloudinary');
const mongoose = require('mongoose')
const { CloudinaryStorage } = require('multer-storage-cloudinary'); //движок

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: "Dynamic folders",
        allowed_formats: ["png", "jpg", "jpeg", "gif", "webp"],
    }
});

const upload = multer({ storage: storage });

exports.uploadImage = [
    upload.single("image"),
    (req, res) => {
        if (req.file && req.file.path) {
            return res.json({url: req.file.path});
        }
        return res.status(400).json({message: "No file uploaded."})
    }
];


exports.createPost = async (req, res) => {
    try {
        const { content, imageUrls, options } = req.body;
        const { firm: firmId, flavor: flavorId, bowlType: bowlTypeId, strength } = options;

        // Перевірка, чи існують обрані ID
        const firm = await TobaccoFirm.findById(options.firm);
        const flavor = await Flavor.findById(options.flavor);
        const bowlType = await BowlType.findById(options.bowlType);

        if (!firm || !flavor || !bowlType) {
            return res.status(400).json({ message: "Invalid selected options." });
        }

        const newPost = new Post({
            user: req.user.id,
            content,
            imageUrls,
            options: {
                firm: firm._id,
                flavor: flavor._id,
                bowlType: bowlType._id,
                strength: strength,
            },
        });

        const savedPost = await newPost.save();

        // Після збереження поста, може знадобитися його "популяція" для коректного відображення на фронті
        const populatedPost = await Post.findById(savedPost._id)
            .populate('options.firm', 'name')
            .populate('options.flavor', 'name')
            .populate('options.bowlType', 'name');

        res.status(201).json(savedPost);
    } catch (err) {
        res.status(500).json({ message: "Server error", error: err.message });
    }
};


exports.updatePost = (req, res, next) => {
    Post.findOne({ _id: req.params.id })
        .then((post) => {
            if (!post) {
                return res.status(404).json({
                    message: `Post with id "${req.params.id}" is not found.`,
                });
            }
            if (!(req.user.isAdmin || req.user.id.toString() === post.user.toString())) {
                return res.status(403).json({
                    message: `You don't have permission to perform this action.`,
                });
            }

            const postData = _.cloneDeep(req.body);
            const updatedPost = queryCreator(postData);

            Post.findOneAndUpdate(
                { user: req.user.id, _id: req.params.id },
                { $set: updatedPost },
                { new: true },
            )
                .populate("user", "firstName lastName email avatarUrl")
                .then((post) => res.json(post))
                .catch((err) =>
                    res.status(400).json({
                        message: `Error happened on server: "${err}" `,
                    }),
                );
        })
        .catch((err) =>
            res.status(400).json({
                message: `Error happened on server: "${err}" `,
            }),
        );
};


exports.updatePostLikes = async (req, res, next) => {
    const userId = req.user.id;
    const postId = req.params.id;

    if (!userId) {
        // Ця перевірка лише для діагностики, Passport повинен обробити це
        return res.status(401).json({ message: "User not authenticated." });
    }


    try {
        // Знаходимо пост, щоб перевірити, чи користувач вже лайкнув його
        const post = await Post.findById(postId);

        if (!post) {
            return res.status(404).json({
                message: `Post with id "${postId}" is not found.`,
            });
        }

        if (post.user.toString() === userId) {
            return res.status(403).json({
                message: "Ви не можете ставити лайк власному допису.",
            });
        }

        const isLiked = post.likes.includes(userId);
        let updateQuery;

        if (isLiked) {
            // Якщо лайк є, використовуємо $pull (видаляємо лайк)
            updateQuery = { $pull: { likes: userId } };
        } else {
            // Якщо лайку немає, використовуємо $push (додаємо лайк)
            updateQuery = { $push: { likes: userId } };
        }

        // 2. Атомарно оновлюємо пост
        const updatedPost = await Post.findOneAndUpdate(
            { _id: postId },
            updateQuery, // Використовуємо $push або $pull
            { new: true } // Обов'язково, щоб отримати оновлений документ
        )

            .populate("user", "firstName lastName email avatarUrl")
            .populate({
                path: "options.firm",
                select: "name",
                options: { strictPopulate: false }
            })
            .populate({
                path: "options.flavor",
                select: "name strength firm",
                options: { strictPopulate: false },
                populate: {
                    path: "firm",
                    select: "name",
                    options: { strictPopulate: false }
                }
            })
            .populate({
                path: "options.bowlType",
                select: "name",
                options: { strictPopulate: false }
            })
            .populate({
                path: "comments",
                populate: {
                    path: "user",
                    model: 'users',
                    select: "firstName lastName avatarUrl username"
                },
                options: { sort: { date: -1 } }
            })

        res.json(updatedPost);
    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: `Error happened on server: "${err.message}"`,
        });
    }
};


exports.deletePost = (req, res, next) => {
    Post.findOne({ _id: req.params.id }).then((post) => {
        if (!post) {
            return res.status(404).json({
                message: `Post with id "${req.params.id}" is not found.`,
            });
        }

        if (!(req.user.isAdmin || req.user.id.toString() === post.user.toString())) {
            return res.status(403).json({
                message: `You don't have permission to perform this action.`,
            });
        }

        Post.deleteOne({ _id: req.params.id })
            .then((deletedCount) =>
                res.status(200).json({
                    message: `Post is successfully deleted from DB`,
                }),
            )
            .catch((err) =>
                res.status(400).json({
                    message: `Error happened on server: "${err}" `,
                }),
            );
    });
};

//

exports.getPostById = (req, res, next) => {
    Post.findOne({ _id: req.params.id })
        // Підтягуємо пов'язані дані
        .populate("user", "firstName lastName email avatarUrl")
        .populate({
            path: "options.firm",
            select: "name"
        })
        .populate({
            path: "options.flavor",
            select: "name strength firm",
            populate: { path: "firm", select: "name" }
        })
        .populate({
            path: "options.bowlType",
            select: "name"
        })
        .then((post) => {
            if (!post) {
                return res.status(404).json({
                    message: `Post with id "${req.params.id}" is not found.`,
                });
            } else {
                res.json(post);
            }
        })
        .catch((err) =>
            res.status(400).json({
                message: `Error happened on server: "${err}" `,
            }),
        );
};


exports.getPostsFilterParams = async (req, res, next) => {
    try {

        const mongooseQuery = filterParser(req.query) || {};
        

        if (req.query.user) {
            try {
                mongooseQuery.user = new mongoose.Types.ObjectId(req.query.user);
            } catch (err) {
                console.error("Invalid User ID in query:", req.query.user);
                return res.status(400).json({
                    message: "Недійсний ідентифікатор користувача (Invalid User ID).",
                });
            }
        }

        const perPage = Number(req.query.perPage) || 50;
        const startPage = Number(req.query.startPage) || 1;
        const sort = req.query.sort || '-date';
        

        const posts = await Post.find(mongooseQuery)

            .setOptions({ strictPopulate: false })
            .skip(startPage * perPage - perPage)
            .limit(perPage)
            .sort(sort)
            .populate("user", "firstName lastName email avatarUrl username")
            .populate({
                path: "options.firm",
                select: "name",
                options: { strictPopulate: false }
            })
            .populate({
                path: "options.flavor",
                select: "name strength firm",
                options: { strictPopulate: false },
                populate: {
                    path: "firm",
                    select: "name",
                    options: { strictPopulate: false }
                }
            })
            .populate({
                path: "options.bowlType",
                select: "name",
                options: { strictPopulate: false }
            })
            .populate({
                path: "comments",
                model: "comments",
                select: "content createdAt date user likes",
                options: { skipInvalidIds: true, strictPopulate: false, sort: { date: -1 } },
                populate: {
                    path: "user",
                    model: "users",
                    select: "firstName lastName avatarUrl username",
                    options: { skipInvalidIds: true, strictPopulate: false }
                }
            });

        const postsQuantity = await Post.countDocuments(mongooseQuery);

        res.json({ posts, postsQuantity });
    } catch (err) {
        console.error("GET POSTS ERROR:", err);
        res.status(400).json({
            message: `Error happened on server: "${err.message || err}"`,
        });
    }
};