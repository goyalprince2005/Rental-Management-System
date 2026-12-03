const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    propertyName: {
        type: String,
        required: true,
        trim: true,
    },

    propertyType: {
        type: String,
        trim: true,
    },

    address: {
        street: {
            type: String,
            required: true,
            trim: true,
        },

        city: {
            type: String,
            required: true,
            trim: true,
        },

        state: {
            type: String,
            required: true,
            trim: true,
        },

        pincode: {
            type: String,
            required: true,
            trim: true,
        },
    },

    description: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

const Property = mongoose.model("Property", propertySchema);

module.exports = Property;