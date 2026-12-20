const { model, Schema } = require('mongoose');

// Schema for cloths
const clothSchema = new Schema({
  createdBy: String,
  name: String,
  category: {
    type: String,
    default: 'Other'
  },
  location: {
    latitude: String,
    longitude: String
  },
  link: String,
  description: String
}, { timestamps: true });

module.exports = model('Cloth', clothSchema, 'cloths');
