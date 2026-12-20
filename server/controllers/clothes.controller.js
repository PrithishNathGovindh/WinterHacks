const mongoose = require('mongoose');
const Cloth = require('../models/cloth.model');
const User = require('../models/user.model');
const DonationRequest = require('../models/request.model');
const sendMail = require('../services/email.service');

const VALID_STATUSES = ['Pending', 'Accepted', 'Declined'];

const addCloth = async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const category = typeof req.body.category === 'string' && req.body.category.trim()
      ? req.body.category.trim()
      : 'Other';
    const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
    const link = typeof req.body.link === 'string' ? req.body.link.trim() : '';
    const latNum = Number(req.body.latitude);
    const lngNum = Number(req.body.longitude);

    if (!name || !description) {
      return res.status(400).json({
        success: false,
        msg: 'Please enter both an item name and a description.'
      });
    }

    if (
      req.body.latitude === '' ||
      req.body.longitude === '' ||
      req.body.latitude === undefined ||
      req.body.longitude === undefined ||
      Number.isNaN(latNum) ||
      Number.isNaN(lngNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lngNum < -180 ||
      lngNum > 180
    ) {
      return res.status(400).json({
        success: false,
        msg: 'Please provide valid coordinates (latitude between -90 and 90, longitude between -180 and 180).'
      });
    }

    const newCloth = new Cloth({
      createdBy: req.user._id.toString(),
      name,
      category,
      location: {
        latitude: String(latNum),
        longitude: String(lngNum)
      },
      description,
      link
    });

    const cloth = await newCloth.save();
    return res.status(201).json({
      success: true,
      msg: 'Donation added successfully!',
      cloth
    });
  } catch (err) {
    console.error('[addCloth] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not save your donation. Please try again.'
    });
  }
};

const fetchClothes = async (req, res) => {
  try {
    const clothes = await Cloth.find({}).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      clothes
    });
  } catch (err) {
    console.error('[fetchClothes] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not load donations. Please try again.'
    });
  }
};

const deleteCloth = async (req, res) => {
  try {
    const { clothId } = req.body;
    if (!clothId || !mongoose.Types.ObjectId.isValid(clothId)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid donation ID.'
      });
    }

    const cloth = await Cloth.findById(clothId);
    if (!cloth) {
      return res.status(404).json({
        success: false,
        msg: 'Donation not found.'
      });
    }

    if (cloth.createdBy !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        msg: 'You can only delete your own donations.'
      });
    }

    await Cloth.findByIdAndDelete(clothId);
    await DonationRequest.deleteMany({ clothId: cloth._id.toString() });
    return res.status(200).json({
      success: true,
      msg: 'Donation removed successfully.'
    });
  } catch (err) {
    console.error('[deleteCloth] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not delete donation. Please try again.'
    });
  }
};

const requestCloth = async (req, res) => {
  try {
    const { clothId, reqMessage } = req.body;
    const messageText = typeof reqMessage === 'string' ? reqMessage.trim() : '';
    const requesterId = req.user._id.toString();

    if (!clothId || !mongoose.Types.ObjectId.isValid(clothId)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid donation ID.'
      });
    }

    if (!messageText) {
      return res.status(400).json({
        success: false,
        msg: 'Please include a short message for the donor.'
      });
    }

    const cloth = await Cloth.findById(clothId);
    if (!cloth) {
      return res.status(404).json({
        success: false,
        msg: 'Donation not found.'
      });
    }

    if (cloth.createdBy === requesterId) {
      return res.status(400).json({
        success: false,
        msg: 'You cannot request your own donation.'
      });
    }

    const existing = await DonationRequest.findOne({
      clothId: cloth._id.toString(),
      requesterId,
      status: 'Pending'
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        msg: 'You already have a pending request for this donation.',
        request: existing
      });
    }

    const newRequest = new DonationRequest({
      clothId: cloth._id.toString(),
      clothName: cloth.name,
      donorId: cloth.createdBy,
      requesterId,
      requesterName: req.user.fullname || '',
      requesterEmail: req.user.email || '',
      message: messageText,
      status: 'Pending'
    });

    const savedRequest = await newRequest.save();

    // Optional best-effort email notification only if SMTP is configured
    if (sendMail.isEmailConfigured() && mongoose.Types.ObjectId.isValid(cloth.createdBy)) {
      const donor = await User.findById(cloth.createdBy);
      if (donor && donor.email) {
        const htmlMessage = `Someone on Sharity requested your <b>${cloth.name}</b>.<br/>From: ${req.user.fullname} (${req.user.email})<br/>Message: ${messageText}`;
        sendMail(donor.email, `Sharity Request for ${cloth.name}`, htmlMessage).catch(() => {});
      }
    }

    return res.status(201).json({
      success: true,
      msg: 'Request saved! The donor can now view and respond to it in the app.',
      request: savedRequest
    });
  } catch (err) {
    console.error('[requestCloth] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not save your request. Please try again.'
    });
  }
};

const fetchMyRequests = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const [sentRequests, receivedRequests] = await Promise.all([
      DonationRequest.find({ requesterId: userId }).sort({ createdAt: -1 }),
      DonationRequest.find({ donorId: userId }).sort({ createdAt: -1 })
    ]);

    return res.status(200).json({
      success: true,
      sentRequests,
      receivedRequests
    });
  } catch (err) {
    console.error('[fetchMyRequests] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not load requests. Please try again.'
    });
  }
};

const fetchClothRequests = async (req, res) => {
  try {
    const { clothId } = req.params;
    const userId = req.user._id.toString();

    if (!clothId || !mongoose.Types.ObjectId.isValid(clothId)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid donation ID.'
      });
    }

    const cloth = await Cloth.findById(clothId);
    if (!cloth) {
      return res.status(404).json({
        success: false,
        msg: 'Donation not found.'
      });
    }

    if (cloth.createdBy === userId) {
      const incomingRequests = await DonationRequest.find({ clothId: cloth._id.toString() }).sort({ createdAt: -1 });
      return res.status(200).json({
        success: true,
        isOwner: true,
        incomingRequests,
        myRequest: null
      });
    }

    const myRequest = await DonationRequest.findOne({
      clothId: cloth._id.toString(),
      requesterId: userId
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      isOwner: false,
      incomingRequests: [],
      myRequest
    });
  } catch (err) {
    console.error('[fetchClothRequests] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not load request status.'
    });
  }
};

const updateRequestStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status } = req.body;
    const userId = req.user._id.toString();

    if (!requestId || !mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid request ID.'
      });
    }

    if (!VALID_STATUSES.includes(status) || status === 'Pending') {
      return res.status(400).json({
        success: false,
        msg: 'Status must be Accepted or Declined.'
      });
    }

    const donationRequest = await DonationRequest.findById(requestId);
    if (!donationRequest) {
      return res.status(404).json({
        success: false,
        msg: 'Request not found.'
      });
    }

    if (donationRequest.donorId !== userId) {
      return res.status(403).json({
        success: false,
        msg: 'Only the donor can update this request status.'
      });
    }

    donationRequest.status = status;
    await donationRequest.save();

    return res.status(200).json({
      success: true,
      msg: `Request marked as ${status}.`,
      request: donationRequest
    });
  } catch (err) {
    console.error('[updateRequestStatus] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not update request status. Please try again.'
    });
  }
};

module.exports = {
  addCloth,
  fetchClothes,
  deleteCloth,
  requestCloth,
  fetchMyRequests,
  fetchClothRequests,
  updateRequestStatus
};