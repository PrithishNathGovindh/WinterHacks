const mongoose = require('mongoose');
const User = require('../models/user.model');
const sendMail = require('../services/email.service');
const utils = require('../services/auth.service');

const { configClient } = require('../configs/client.config');
const CLIENT_URL = configClient();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Creates a new user document in MongoDB
const registerUser = async (fullname, password, email, status) => {
  const { salt, hash } = utils.createPassword(password);

  const newUser = new User({
    fullname,
    email,
    hash,
    salt,
    status
  });

  return await newUser.save();
};

// Registers a user profile; auto-verifies in local demo mode when SMTP is not configured
const registerProfile = async ({ fullname, password, email }) => {
  const emailConfigured = sendMail.isEmailConfigured();
  const user = await registerUser(fullname, password, email, !emailConfigured);

  if (emailConfigured) {
    const message = `Thank you for registering at Sharity. Have a great day ahead.
    Please confirm your email using the given link to continue to the site: ${CLIENT_URL}/confirm?userId=${user._id}`;
    const mailResult = await sendMail(email, 'Thank you for registering at Sharity', message);
    return { user, emailSent: mailResult.sent, autoVerified: false };
  }

  return { user, emailSent: false, autoVerified: true };
};

// Called when registering a new account
const register = async (req, res) => {
  try {
    const fullname = typeof req.body.fullname === 'string' ? req.body.fullname.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!fullname || !email || !password) {
      return res.status(400).json({
        success: false,
        msg: 'Please fill in your full name, email address, and password.'
      });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        msg: 'Please enter a valid email address.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        msg: 'Password must be at least 6 characters long.'
      });
    }

    const currUser = await User.findOne({ email });
    if (currUser) {
      return res.status(409).json({
        success: false,
        msg: 'An account with this email already exists. Please log in instead.'
      });
    }

    const { autoVerified, emailSent } = await registerProfile({ fullname, email, password });

    if (autoVerified) {
      return res.status(201).json({
        success: true,
        autoVerified: true,
        msg: 'Registered successfully! Email verification is skipped in local demo mode — you can log in now.'
      });
    }

    return res.status(201).json({
      success: true,
      autoVerified: false,
      msg: emailSent
        ? 'Registered successfully! Please confirm your email to start exploring.'
        : 'Account created, but we could not send the verification email. Please check server email settings.'
    });
  } catch (err) {
    console.error('[register] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Registration failed due to a server error. Please try again.'
    });
  }
};

// Called when signing in
const login = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        msg: 'Please enter both your email address and password.'
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        msg: 'Invalid email or password.'
      });
    }

    if (!user.status) {
      return res.status(422).json({
        success: false,
        msg: 'Please verify your email and try again.'
      });
    }

    const isPasswordValid = utils.checkPassword(password, user.hash, user.salt);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        msg: 'Invalid email or password.'
      });
    }

    const tokenObject = utils.issueJWT(user);
    return res.status(200).json({
      success: true,
      msg: 'Logged in successfully!',
      token: tokenObject.token,
      expiresIn: tokenObject.expires,
      fullname: user.fullname,
      email: user.email,
      _id: user._id
    });
  } catch (err) {
    console.error('[login] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Login failed due to a server error. Please try again.'
    });
  }
};

// Verifies user via registered email
const confirm = async (req, res) => {
  try {
    const id = req.body.userId;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        msg: 'Invalid or missing verification link.'
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        msg: 'Account not found for this verification link.'
      });
    }

    if (user.status) {
      return res.status(200).json({
        success: true,
        msg: 'Your email is already verified.'
      });
    }

    await User.findByIdAndUpdate(id, { status: true });
    return res.status(200).json({
      success: true,
      msg: 'Email verified successfully! You can now log in.'
    });
  } catch (err) {
    console.error('[confirm] Error:', err.message);
    return res.status(500).json({
      success: false,
      msg: 'Could not verify email due to a server error.'
    });
  }
};

module.exports = {
  login,
  register,
  confirm
};
