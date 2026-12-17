import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../../models/User.js';
import { getOrCreateWallet } from '../../services/walletService.js';
import { ensureMatrixEntry } from '../../services/settingsService.js';

const generateTokens = (id) => {
  const accessToken = jwt.sign({ id }, process.env.JWT_ACCESS_SECRET || 'fallback_access_secret', { expiresIn: '2h' });
  const refreshToken = jwt.sign({ id }, process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret', { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

const formatUserResponse = (user) => ({
  _id: user._id,
  userCode: user.userCode,
  name: user.name,
  mobile: user.mobile,
  email: user.email,
  role: user.role,
  designation: user.designation,
  isSuperAdmin: user.isSuperAdmin,
  referralCode: user.referralCode,
  permissions: user.permissions,
  profile: user.profile,
  bankDetails: user.bankDetails,
  kyc: user.kyc,
  hasTransactionPin: Boolean(user.transactionPasswordHash),
  createdAt: user.createdAt
});

export const register = async (req, res) => {
  try {
    const { name, mobile, email, password, role, designation, uplineId, profile } = req.body;

    const userExists = await User.findOne({ mobile });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User with this mobile already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password || 'password123', salt);
    const userCode = `u_${Date.now().toString(36)}`;

    const user = await User.create({
      userCode,
      referralCode: userCode,
      name,
      mobile,
      email,
      passwordHash,
      role,
      designation: designation || role,
      uplineId: uplineId || req.user._id,
      profile
    });

    await getOrCreateWallet(user._id);
    await ensureMatrixEntry(user._id);

    res.status(201).json({ success: true, data: formatUserResponse(user) });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during registration', error: error.message });
  }
};

export const signup = async (req, res) => {
  try {
    const { name, mobile, password, sponsorIdentifier, role } = req.body;

    if (!name || !mobile || !password || !sponsorIdentifier) {
      return res.status(400).json({ success: false, message: 'Name, mobile, password, and sponsor ID are required' });
    }

    if (!['SHOWROOM', 'TAILOR'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Signup role must be SHOWROOM or TAILOR' });
    }

    const existing = await User.findOne({ mobile });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Mobile number is already registered' });
    }

    const sponsor = await User.findOne({
      $or: [
        { userCode: sponsorIdentifier.trim() },
        { referralCode: sponsorIdentifier.trim() },
        { mobile: sponsorIdentifier.trim() }
      ]
    });

    if (!sponsor) {
      return res.status(404).json({ success: false, message: 'Sponsor ID or mobile number not found' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userCode = `u_${Math.floor(10000 + Math.random() * 90000)}`;

    const user = await User.create({
      userCode,
      referralCode: userCode,
      name: name.trim(),
      mobile: mobile.trim(),
      passwordHash,
      role,
      designation: role === 'SHOWROOM' ? 'Showroom Partner' : 'Tailor Artisan',
      uplineId: sponsor._id
    });

    await getOrCreateWallet(user._id);
    await ensureMatrixEntry(user._id);

    const tokens = generateTokens(user._id);
    res.status(201).json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: formatUserResponse(user)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during signup', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { mobile, password } = req.body;
    const identifier = (mobile || '').trim();

    const user = await User.findOne({
      $or: [{ mobile: identifier }, { userCode: identifier }]
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.status !== 'active' || user.permissions?.blocked) {
      return res.status(403).json({ success: false, message: 'Account is suspended or blocked' });
    }

    const tokens = generateTokens(user._id);
    res.json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: formatUserResponse(user)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
  }
};

export const quickLogin = async (req, res) => {
  try {
    const { userCode } = req.body;
    const user = await User.findOne({ userCode });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Demo account not found' });
    }
    if (user.status !== 'active' || user.permissions?.blocked) {
      return res.status(403).json({ success: false, message: 'Account is suspended or blocked' });
    }

    const tokens = generateTokens(user._id);
    res.json({
      success: true,
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: formatUserResponse(user)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Quick login failed', error: error.message });
  }
};

export const getQuickAccounts = async (req, res) => {
  try {
    const users = await User.find({ quickLoginGroup: { $ne: null } })
      .select('userCode name mobile role designation quickLoginGroup isSuperAdmin')
      .sort('createdAt');
    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching quick accounts', error: error.message });
  }
};

export const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token required' });
    }
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret');
    const user = await User.findById(decoded.id);
    if (!user || user.status !== 'active' || user.permissions?.blocked) {
      return res.status(401).json({ success: false, message: 'Invalid refresh session' });
    }
    const tokens = generateTokens(user._id);
    res.json({ success: true, data: tokens });
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
};
