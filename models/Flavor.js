const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const FlavorSchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true
    },
    strength: {
        type: String,
        required: true,
        enum: ['Низька', 'Середня', 'Висока'] // Обмежуємо вибір міцності
    },
    firm: {
        type: Schema.Types.ObjectId,
        ref: "tobacco_firms", // Посилання на модель TobaccoFirm
        required: true
    }
});

module.exports = Flavor = mongoose.model("flavors", FlavorSchema);