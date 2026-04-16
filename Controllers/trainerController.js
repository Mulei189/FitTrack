import User from "../Models/user.js";

// View assigned members (trainer-only)
export const viewAssignedMembers = async (req, res) => {
  try {
    if (req.user.role !== "trainer") {
      return res.status(403).json({ message: "Only trainers can view assigned members" });
    }

    const members = await User.find({
      role: 'member',
      'assignedTrainer.trainer': req.user.id,
      isDeleted: false // Exclude deleted members
    }).select("-password");

    res.status(200).json({ members });
  } catch (error) {
    console.error("Error fetching assigned members:", error);
    res.status(500).json({ message: "Error fetching assigned members" });
  }
};

// Unassign member
export const unassignMember = async (req, res) => {
    try {
        if (req.user.role !== "trainer") {
            return res.status(403).json({ message: "Only trainers can unassign members" });
        }

        const { memberId } = req.params;
        const member = await User.findOne({
            _id: memberId,
            isDeleted: false // Exclude deleted members
        });

        if (!member) return res.status(404).json({ message: "Member not found" });
        
        if (member.assignedTrainer?.trainer?.toString() !== req.user.id) {
            return res.status(403).json({ message: "You can only unassign members you manage" });
        }

        // Remove member from trainer's assignedMembers array
        await User.findByIdAndUpdate(
            req.user.id,
            { $pull: { assignedMembers: memberId } }
        );

        // Remove trainer assignment from member
        member.assignedTrainer = {
            trainer: null,
            status: 'unassigned'
        };
        await member.save();

        res.status(200).json({ message: "Member unassigned successfully" });
    } catch (error) {
        console.error("Error in unassignMember:", error);
        res.status(500).json({ message: "Error unassigning member" });
    }
};