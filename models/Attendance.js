const mongoose = require('mongoose');

// Attendance windows (IST)
// Morning:   07:30 - 08:10
// Afternoon: 13:00 - 13:30
// Evening:   16:40 - 17:00

const attendanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    // Each session: 'Present' | 'Absent' | 'Holiday' | 'Not Due'
    morningStatus: {
      type: String,
      enum: ['Present', 'Absent', 'Holiday', 'Not Due'],
      default: 'Not Due',
    },
    afternoonStatus: {
      type: String,
      enum: ['Present', 'Absent', 'Holiday', 'Not Due'],
      default: 'Not Due',
    },
    eveningStatus: {
      type: String,
      enum: ['Present', 'Absent', 'Holiday', 'Not Due'],
      default: 'Not Due',
    },
    morningMarkedAt: { type: Date, default: null },
    afternoonMarkedAt: { type: Date, default: null },
    eveningMarkedAt: { type: Date, default: null },

    // Whether the day was a holiday / Sunday
    isHoliday: { type: Boolean, default: false },
    holidayName: { type: String, default: '' },

    // Salary deduction for this day (₹)
    salaryDeduction: { type: Number, default: 0 },

    // Overall summary
    overallStatus: {
      type: String,
      enum: ['Full Present', 'Half Day', 'Absent', 'Holiday', 'Pending'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// Compound unique index: one record per employee per date
attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
