const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const CommentSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "posts",
      required: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: 500,
    },
    likes: [{
        type: Schema.Types.ObjectId,
        ref: "users" 
    }],
      comments: [
          {
              type: mongoose.Schema.Types.ObjectId,
              ref: "comments"
          }
      ],
    date: {
      type: Date,
      default: Date.now,
    },
    parentComment: {
        type: Schema.Types.ObjectId,
        ref: "comments",
        default: null
    }
  },
  { strict: false,
    timestamps: true},
);

module.exports = Comment = mongoose.model("comments", CommentSchema);
