import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../Models/user.js";
import { sanitizeInput } from "../Utils/sanitizeInput.js";
import { JWT_SECRET } from "../Config/env.js";

// Generate JWT Token
const generateToken = (id, role) => {
    return jwt.sign({ id, role }, JWT_SECRET, { expiresIn: "1d" });
};

const PLAN_DURATIONS = {
  daily: 0,
  monthly: 1,
  quarterly: 3,
  '6 months': 6,
  annualy: 12
};
const getMembershipDates = (plan) => {
  const startDate = new Date();
  const months = PLAN_DURATIONS[plan];
  if(!months){
    return {startDate, endDate: null}
  }
  const endDate = new Date(startDate);
  endDate.setMonth(startDate.getMonth() + months);
  return {startDate, endDate}
};

// Add User (Admin only)
export const addUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Only admin can add users" });
    }

    const sanitizeBody = sanitizeInput(req.body);
    const { name, email, password, role, membership } = sanitizeBody;

    let membershipData = membership || {};
    const selectedPlan = membershipData.plan || "monthly";
    const { startDate, endDate } = getMembershipDates(selectedPlan);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists!" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    membershipData = {
      plan: selectedPlan,
      startDate: membershipData.startDate || startDate,
      endDate: membershipData.endDate || endDate,
      status: membershipData.status || "active",
      paymentStatus: membershipData.paymentStatus || "pending",
      price: membershipData.price || 0,
    };

    const newUserData = {
      name,
      email,
      password: hashedPassword,
      role,
      membership: membershipData,
    };

    // Initialize assignedTrainer only for members
    if (role === "member") {
      newUserData.assignedTrainer = {
        trainer: null,
        status: "unassigned"
      };
    }

    const newUser = await User.create(newUserData);

    res.status(201).json({
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} added successfully`,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        assignedTrainer: newUser.assignedTrainer,
        membership: newUser.membership // ✅ Include membership data here
      }
    });

  } catch (error) {
    console.error("Add user error:", error.message);
    res.status(500).json({ message: "Server error while adding user" });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const sanitizeBody = sanitizeInput(req.body);
    const { email, password } = sanitizeBody;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required!" });
    }

    // Find user in User collection only
    let user = await User.findOne({ email, isDeleted: false });

    if (!user) {
      return res.status(401).json({ message: "User not found!" });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Invalid credentials!" });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: "Server error during login" });
  }
};

// Controller function
export const assignMemberToTrainer = async (req, res) => {
  try {
    const { memberId, trainerId } = req.body;

    // Validation
    if (!memberId || !trainerId) {
      return res.status(400).json({ error: 'Member ID and Trainer ID are required.' });
    }

    // Fetch member and trainer from the User model
    const member = await User.findOne({ _id: memberId, role: 'member', isDeleted: false });
    const trainer = await User.findOne({ _id: trainerId, role: 'trainer', isDeleted: false });

    if (!member) {
      return res.status(404).json({ error: 'Member not found.' });
    }
    if (!trainer) {
      return res.status(404).json({ error: 'Trainer not found.' });
    }

    // Check if already assigned to the same trainer
    if (
      member.assignedTrainer?.trainer?.toString() === trainerId
    ) {
      return res.status(400).json({ error: 'Member is already assigned to this trainer.' });
    }

    // Assign trainer to member
    member.assignedTrainer = {
      trainer: trainer._id,
      status: 'assigned',
    };
    await member.save();

    // Add member to trainer's assignedMembers if not already added
    if (!trainer.assignedMembers.includes(member._id)) {
      trainer.assignedMembers.push(member._id);
      await trainer.save();
    }

    res.status(200).json({
      message: `Member ${member.name} assigned to trainer ${trainer.name}.`,
      member,
      trainer,
    });

  } catch (error) {
    console.error('Assignment error:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// Change Password (Authenticated users)
export const changePassword = async (req, res) => {
  try {
    const sanitizeBody = sanitizeInput(req.body);
    const { currentPassword, newPassword } = sanitizeBody;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long" });
    }

    // Find user in User collection only
    let user = await User.findOne({ _id: req.user.id, isDeleted: false });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedNewPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    user.password = hashedNewPassword;
    await user.save();

    res.status(200).json({ message: "Password changed successfully" });

  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({ message: "Server error while changing password" });
  }
};