import express from "express";
import {
    getNewMemberships,
    getExpiringMemberships,
    getMembershipTypeStats,
} from "../Controllers/membershipController.js";

const router = express.Router();

router.get("/new", getNewMemberships); 
router.get("/expiring", getExpiringMemberships); 
router.get("/types", getMembershipTypeStats); 

export default router;