const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const BowlTypeSchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true
    }
});

module.exports = BowlType = mongoose.model("bowl_types", BowlTypeSchema);