const { model, Schema } = require('mongoose');

const requestSchema = new Schema({
  clothId: {
    type: String,
    required: true,
    index: true
  },
  clothName: {
    type: String,
    default: ''
  },
  donorId: {
    type: String,
    required: true,
    index: true
  },
  requesterId: {
    type: String,
    required: true,
    index: true
  },
  requesterName: {
    type: String,
    default: ''
  },
  requesterEmail: {
    type: String,
    default: ''
  },
  message: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Accepted', 'Declined'],
    default: 'Pending'
  }
}, { timestamps: true });

module.exports = model('DonationRequest', requestSchema, 'requests');
