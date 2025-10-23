const Comment = require("../models/Comment");
const Post = require("../models/Post");
const queryCreator = require("../commonHelpers/queryCreator");
const _ = require("lodash");

exports.addComment = async (req, res, next) => {

    const postId = req.params.postId;

    // Перевірка наявності postId (якщо маршрут /api/comments/:postId)
    if (!postId) {
        return res.status(400).json({ message: "Post ID is missing from the route." });
    }

    const commentData = _.cloneDeep(req.body);
    const userId = req.user.id;
    
    commentData.post = postId;
    commentData.user = userId;

    if (req.body.parentCommentId) {
        commentData.parentComment = req.body.parentCommentId;
    }

    // Переконайтеся, що content також знаходиться в req.body
    if (!commentData.content) {
        return res.status(400).json({ message: "Comment content is required." });
    }

    const newComment = new Comment(queryCreator(commentData));

    try {
        const savedComment = await newComment.save();

        if (commentData.parentComment) {
            // Якщо це відповідь — додаємо її в масив comments батьківського коментаря
            await Comment.findByIdAndUpdate(commentData.parentComment, {
                $push: { comments: savedComment._id }
            });
        } else {
            // Якщо це звичайний коментар — додаємо його до поста
            await Post.findByIdAndUpdate(postId, {
                $push: { comments: savedComment._id }
            });
        }

        const finalComment = await Comment.findById(savedComment._id)
            .populate("user", "firstName lastName email avatarUrl");

        res.status(200).json(finalComment);
    } catch (err) {
        console.error("Error saving comment or updating post:", err);
        res.status(400).json({
            message: `Error happened on server: "${err}" `,
        })
    }
};

exports.updateComment = (req, res, next) => {
    Comment.findOne({ _id: req.params.id })
        .then((comment) => {
            if (!comment) {
                return res.status(404).json({
                    message: `Comment with id "${req.params.id}" is not found.`,
                });
            }
            
            const commentUserId = comment.user.toString();

            if (!(req.user.isAdmin || req.user.id === commentUserId)) {
                return res.status(403).json({
                    message: `You don't have permission to perform this action.`,
                });
            }

            const commentData = _.cloneDeep(req.body);
            const updatedComment = queryCreator(commentData);

            Comment.findOneAndUpdate(
                { _id: req.params.id },
                { $set: updatedComment },
                { new: true },
            )
                .populate("user", "firstName lastName email avatarUrl")
                .then((comment) => res.json(comment))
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

exports.deleteComment = (req, res, next) => {
    Comment.findOne({ _id: req.params.id }).then(async (comment) => {
        if (!comment) {
            return res.status(404).json({
                message: `Comment with id "${req.params.id}" is not found.`,
            });
        }
        
        const commentUserId = comment.user.toString();

        if (!(req.user.isAdmin || req.user.id === commentUserId)) {
            return res.status(403).json({
                message: `You don't have permission to perform this action.`,
            });
        }

        // Видалення ID коментаря з масиву Post
        await Post.findOneAndUpdate(
            { comments: req.params.id },
            { $pull: { comments: req.params.id } }
        );

        Comment.deleteOne({ _id: req.params.id })
            .then(() =>
                res.status(200).json({
                    message: `Comment is successfully deleted from DB.`,
                }),
            )
            .catch((err) =>
                res.status(400).json({
                    message: `Error happened on server: "${err}" `,
                }),
            );
    });
};

exports.getAllComments = (req, res, next) => {
    Comment.find()
        .populate("user", "firstName lastName email avatarUrl")
        .then((comments) => res.status(200).json(comments))
        .catch((err) =>
            res.status(400).json({
                message: `Error happened on server: "${err}" `,
            }),
        );
};

exports.getUserComments = (req, res, next) => {
    Comment.find({ user: req.params.userId })
        .populate("user", "firstName lastName email avatarUrl")
        .then((comments) => res.status(200).json(comments))
        .catch((err) =>
            res.status(400).json({
                message: `Error happened on server: "${err}" `,
            }),
        );
};

exports.getPostComments = async (req, res, next) => {
    try {
        // 1. Отримуємо всі коментарі цього поста
        const comments = await Comment.find({ post: req.params.postId })
            .populate("user", "firstName lastName email avatarUrl username")
            .lean();

        // 2. Створюємо карту для швидкого доступу
        const map = {};
        comments.forEach(c => {
            map[c._id.toString()] = { ...c, replies: [] };
        });

        // 3. Формуємо дерево
        const rootComments = [];
        comments.forEach(c => {
            if (c.parentComment) {
                const parent = map[c.parentComment.toString()];
                if (parent) {
                    parent.replies.push(map[c._id.toString()]);
                }
            } else {
                rootComments.push(map[c._id.toString()]);
            }
        });

        // 4. Сортування (нові зверху)
        const sortDesc = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
        rootComments.sort(sortDesc);
        rootComments.forEach(c => c.replies.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)));

        res.status(200).json(rootComments);
    } catch (err) {
        console.error("getPostComments error:", err);
        res.status(500).json({ message: `Error: ${err.message}` });
    }
};

exports.updateCommentLikes = async (req, res, next) => {
    try {
        const commentId = req.params.id;
        const userId = req.user.id;

        const comment = await Comment.findById(commentId);

        if (!comment) {
            return res.status(404).json({
                message: "Comment not found."
            })
        }


        if (comment.user.toString() === userId) {
            return res.status(403).json({
                message: "You don't have permission to perform this action.",
            })
        }

        const isLiked = comment.likes.includes(userId);

        if (isLiked) {
            await Comment.updateOne({ _id: commentId }, { $pull: { likes: userId } });
        } else {
            await Comment.updateOne({ _id: commentId }, { $push: { likes: userId } });
        }

        const updatedComment = await Comment.findById(commentId)
            .populate("user", "firstName lastName avatarUrl username");
            res.status(200).json(updatedComment);
    } catch (error) {
        res.status(400).json({
            message: `Error happened on server: "${error}" `,
        })
    }
}