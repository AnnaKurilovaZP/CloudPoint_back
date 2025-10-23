const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AwardSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true
        },
        description: {
            type: String,
            required: true
        },
        imageUrl: {
            type: String,
            required: true
        },
        unearnedImageUrl: {
            type: String,
            required: true
        },
        conditionType: {
            type: String,
            required: true,
            enum: ['likes', 'followers', 'following', 'tastes', 'bowls_used', 'avatar_set']
        },
        conditionValue: {
            type: mongoose.Schema.Types.Mixed,
            required: true
        },
        // Додаємо рівень нагороди для покрокового прогресу
        level: {
            type: Number,
            required: true
        }
    },
    { strict: false }
);

module.exports = Award = mongoose.model("awards", AwardSchema);