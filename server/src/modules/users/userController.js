import bcrypt from 'bcryptjs';
import User from '../../models/User.js';

const SAFE_PROJECTION = '-passwordHash -transactionPasswordHash';

export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select(SAFE_PROJECTION)
      .populate('uplineId', 'userCode name mobile role');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching profile', error: error.message });
  }
};

export const updateMyProfile = async (req, res) => {
  try {
    const {
      name,
      mobile,
      email,
      address,
      newPassword,
      newTransactionPassword,
      bankDetails,
      kyc
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name.trim();
    if (mobile && mobile.trim() !== user.mobile) {
      const taken = await User.findOne({ mobile: mobile.trim(), _id: { $ne: user._id } });
      if (taken) return res.status(400).json({ success: false, message: 'Mobile number already in use' });
      user.mobile = mobile.trim();
    }
    if (email !== undefined) user.email = email.trim();
    if (address !== undefined) {
      user.profile = { ...(user.profile || {}), address: address.trim() };
    }

    if (bankDetails) {
      user.bankDetails = {
        bankName: bankDetails.bankName ?? user.bankDetails?.bankName ?? '',
        accountHolderName: bankDetails.accountHolderName ?? user.bankDetails?.accountHolderName ?? '',
        accountNumber: bankDetails.accountNumber ?? user.bankDetails?.accountNumber ?? '',
        ifscCode: bankDetails.ifscCode ?? user.bankDetails?.ifscCode ?? '',
        upiId: bankDetails.upiId ?? user.bankDetails?.upiId ?? ''
      };
    }

    if (kyc && (kyc.panNumber || kyc.aadharNumber)) {
      user.kyc = {
        ...user.kyc,
        panNumber: (kyc.panNumber ?? user.kyc?.panNumber ?? '').toUpperCase().trim(),
        aadharNumber: (kyc.aadharNumber ?? user.kyc?.aadharNumber ?? '').trim(),
        status: 'PENDING',
        submittedAt: new Date()
      };
    }

    if (newPassword && newPassword.length >= 4) {
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(newPassword, salt);
    }

    if (newTransactionPassword && newTransactionPassword.length >= 4) {
      const salt = await bcrypt.genSalt(10);
      user.transactionPasswordHash = await bcrypt.hash(newTransactionPassword, salt);
    }

    await user.save();
    const updated = await User.findById(user._id).select(SAFE_PROJECTION);
    res.json({ success: true, message: 'Profile saved successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating profile', error: error.message });
  }
};

export const listUsers = async (req, res) => {
  try {
    const { q, role } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [
        { name: regex },
        { userCode: regex },
        { mobile: regex },
        { role: regex },
        { designation: regex }
      ];
    }

    const isAdmin = req.user.role === 'ADMIN';
    const projection = isAdmin
      ? SAFE_PROJECTION
      : '_id userCode name mobile role designation status';

    const users = await User.find(filter).select(projection).sort('createdAt');
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error listing users', error: error.message });
  }
};

export const updateUserAdmin = async (req, res) => {
  try {
    const { name, mobile, role, designation, status, permissions, newPassword, newTransactionPassword } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (name) user.name = name.trim();
    if (mobile) user.mobile = mobile.trim();
    if (role) user.role = role;
    if (designation !== undefined) user.designation = designation;
    if (status) user.status = status;

    if (permissions) {
      user.permissions = {
        blocked: permissions.blocked ?? user.permissions?.blocked ?? false,
        withdrawalAccess: permissions.withdrawalAccess ?? user.permissions?.withdrawalAccess ?? true,
        incomeGeneration: permissions.incomeGeneration ?? user.permissions?.incomeGeneration ?? true
      };
      if (permissions.blocked === true) {
        user.status = 'suspended';
      } else if (permissions.blocked === false && user.status === 'suspended') {
        user.status = 'active';
      }
    }

    if (newPassword && newPassword.length >= 4) {
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(newPassword, salt);
    }

    if (newTransactionPassword && newTransactionPassword.length >= 4) {
      const salt = await bcrypt.genSalt(10);
      user.transactionPasswordHash = await bcrypt.hash(newTransactionPassword, salt);
    }

    await user.save();
    const clean = await User.findById(user._id).select(SAFE_PROJECTION);
    res.json({ success: true, message: 'User updated', data: clean });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating user', error: error.message });
  }
};

export const lookupUser = async (req, res) => {
  try {
    const identifier = (req.params.identifier || '').trim();
    if (!identifier) return res.status(400).json({ success: false, message: 'Identifier required' });

    const orClauses = [{ userCode: identifier }, { mobile: identifier }, { referralCode: identifier }];
    if (/^[0-9a-fA-F]{24}$/.test(identifier)) {
      orClauses.push({ _id: identifier });
    }

    const user = await User.findOne({ $or: orClauses }).select('_id userCode name mobile role designation');
    if (!user) return res.status(404).json({ success: false, message: 'Recipient user not found' });

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lookup failed', error: error.message });
  }
};
