const mongoose = require('mongoose');

const favouriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

favouriteSchema.index({ user: 1, property: 1 }, { unique: true });

module.exports = mongoose.model('Favourite', favouriteSchema);
