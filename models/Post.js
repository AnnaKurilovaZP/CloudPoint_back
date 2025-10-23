const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const OptionsSchema = new Schema({
    firm: {
        type: Schema.Types.ObjectId,
        ref: "tobacco_firms",
        required: true,
    },
    flavor: {
        type: Schema.Types.ObjectId,
        ref: "flavors",
        required: true,
    },
    bowlType: {
        type: Schema.Types.ObjectId,
        ref: "bowl_types",
        required: true,
    },
    strength: { type: String },
});

const PostSchema = new Schema(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "users",
            required: true,
        },
        imageUrls: [
            {
                type: String,
            },
        ],
        content: {
            type: String,
            required: true,
        },
        enabled: {
            type: Boolean,
            required: true,
            default: true,
        },
        likes: [
            {
                type: String,
                default: [],
            },
        ],
        comments: [
            {
                type: Schema.Types.ObjectId,
                ref: 'comments',
            },
        ],
        options: {
            type: OptionsSchema,
            required: true,
        },
        date: {
            type: Date,
            default: Date.now,
        },
    },
    { strict: false },
);

module.exports = Post = mongoose.model("posts", PostSchema);