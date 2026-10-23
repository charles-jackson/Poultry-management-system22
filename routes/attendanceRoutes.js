const express = require('express');
const router = express.Router();
const {
  getWindowsInfo,
  markAttendance,
  getMyTodayAttendance,
  getMyAttendance,
  getAllAttendance,
  triggerAutoAbsent,
  updateAttendance,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');

// Window info — both Admin & User
router.get('/windows', protect, getWindowsInfo);

// Employee marks their own attendance
router.post('/mark', protect, markAttendance);

// Employee: today's status
router.get('/today/mine', protect, getMyTodayAttendance);

// Employee: monthly history
router.get('/my', protect, getMyAttendance);

// Admin: all attendance
router.get('/all', protect, getAllAttendance);

// Admin: trigger auto-absent manually
router.post('/auto-absent', protect, triggerAutoAbsent);

// Admin: correct a record
router.put('/:id', protect, updateAttendance);

module.exports = router;
