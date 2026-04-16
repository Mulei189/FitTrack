import User from "../Models/user.js";
import bcrypt from "bcryptjs";
import { sanitizeInput } from "../Utils/sanitizeInput.js";

// Get all users (with optional role filter), including trainer status for members
export const getUsers = async (req, res) => {
  try {
    const { role } = req.query;

    let query = { isDeleted: false }; // Exclude deleted users
    if (role) {
      query.role = role;
    }

    // Populate the trainer info only if necessary
    const users = await User.find(query)
      .populate({
        path: 'assignedTrainer.trainer',
        select: 'name email', // optional: only if you want trainer info
        match: { isDeleted: false } // Exclude deleted trainers
      });

    // Add a top-level `trainerStatus` field to each user (assigned/unassigned)
    const usersWithStatus = users.map(user => {
      const status = user.assignedTrainer?.status || 'unassigned';
      return {
        ...user.toObject(),
        trainerStatus: status // <-- this is the added field
      };
    });

    res.status(200).json({ users: usersWithStatus });

  } catch (error) {
    console.error("Error fetching users:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};


// Get single user by name
export const getUserByName = async (req, res) => {
    try {
        const query = req.query.search;
        if (!query) {
            return res.status(400).json({ message: "Search query is required" });
        }

        const users = await User.find({
            name: { $regex: query, $options: "i" },
            isDeleted: false // Exclude deleted users
        }).select("-password");

        res.json({ users });
    } catch (error) {
        res.status(500).json({ message: "Server error while searching users" });
    }
};

// Get single trainer by name
export const getTrainerByName = async (req, res) => {
    try {
        const user = await User.findOne({
            name: req.params.id, 
            role: "trainer",
            isDeleted: false // Exclude deleted trainers
        }).select("-password");
        if (!user) return res.status(404).json({ message: "Trainer not found" });
        res.json({ user });
    } catch (error) {
        res.status(500).json({ message: "Server error while fetching trainer" });
    }
};

export const getMyTrainer = async (req, res) => {
  try {
    const memberId = req.user.id;

    const member = await User.findById(memberId)
      .populate({
        path: "assignedTrainer.trainer", 
        select: "name email phone specialization availability profilePicture",
        match: { isDeleted: false } // Exclude deleted trainers
      });

    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    const trainer = member.assignedTrainer?.trainer || null;

    res.status(200).json({ trainer });
  } catch (error) {
    console.error("Error fetching trainer:", error);
    res.status(500).json({ message: "Server error fetching trainer" });
  }
};


// Update user
export const updateUser = async (req, res) => {
    try {
        const updates = sanitizeInput(req.body);
        if (updates.password) {
            const salt = await bcrypt.genSalt(10);
            updates.password = await bcrypt.hash(updates.password, salt);
        }
        const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ message: "User updated successfully", user });
    } catch (error) {
        res.status(500).json({ message: "Server error while updating user" });
    }
};

// Get member and their assigned trainer details
export const getMemberWithTrainer = async (req, res) => {
  try {
    const memberId = req.params.id;

    // Find member and populate trainer details
    const member = await User.findOne({
      _id: memberId,
      isDeleted: false // Exclude deleted members
    })
      .populate({
        path: "assignedTrainer.trainer",
        select: "name email role", // specify what trainer fields to return
        match: { isDeleted: false } // Exclude deleted trainers
      })
      .select("name email role assignedTrainer membership");

    if (!member) {
      return res.status(404).json({ message: "Member not found" });
    }

    // Make sure this user is actually a member
    if (member.role !== "member") {
      return res.status(400).json({ message: "User is not a member" });
    }

    res.status(200).json({
      message: "Member and trainer details fetched successfully",
      member
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete user (soft delete)
export const deleteUser = async (req, res) => {
    try {
        const user = await User.findByIdAndUpdate(
            req.params.id,
            {
                isDeleted: true,
                deletedAt: new Date(),
                deletedBy: req.user.id // Track who performed the deletion
            },
            { new: true }
        );
        
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ message: "User deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error while deleting user" });
    }
};
