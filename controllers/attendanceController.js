const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');

// ─── Attendance window config (IST 24h) ───────────────────────────────────────
const WINDOWS = {
  morning:   { label: 'Morning',   start: { h: 7,  m: 30 }, end: { h: 8,  m: 10 } },
  afternoon: { label: 'Afternoon', start: { h: 13, m: 0  }, end: { h: 13, m: 30 } },
  evening:   { label: 'Evening',   start: { h: 16, m: 40 }, end: { h: 17, m: 0  } },
};

// Indian government + festival holidays (extend as needed)
const GOVT_HOLIDAYS = [
  '2025-01-01','2025-01-14','2025-01-26','2025-03-14','2025-04-14',
  '2025-04-18','2025-05-01','2025-08-15','2025-10-02','2025-10-20',
  '2025-12-25',
  '2026-01-01','2026-01-14','2026-01-26','2026-03-03','2026-04-14',
  '2026-04-03','2026-05-01','2026-08-15','2026-10-02','2026-11-09',
  '2026-12-25',
];

// ─── Live IST helpers using Intl (works on any server timezone) ───────────────

/** Returns current IST date parts */
const getNowIST = () => {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
  return {
    h: parseInt(parts.hour, 10),
    m: parseInt(parts.minute, 10),
    s: parseInt(parts.second, 10),
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,   // YYYY-MM-DD
    displayTime: `${parts.hour}:${parts.minute}:${parts.second}`,
  };
};

/** True if dateStr (YYYY-MM-DD) is a Sunday */
const isSunday = (dateStr) => {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return new Date(y, mo - 1, d).getDay() === 0;
};

const isGovtHoliday = (dateStr) => GOVT_HOLIDAYS.includes(dateStr);

/** Is time {h,m} inside a window? */
const inWindow = (time, win) => {
  const t = time.h * 60 + time.m;
  return t >= win.start.h * 60 + win.start.m && t <= win.end.h * 60 + win.end.m;
};

/** Has the window already passed? */
const pastWindow = (time, win) => time.h * 60 + time.m > win.end.h * 60 + win.end.m;

/** Format window time as HH:MM */
const fmtWin = (w) =>
  `${String(w.h).padStart(2, '0')}:${String(w.m).padStart(2, '0')}`;

/** Salary deduction: daily = salary/26, session = daily/3 */
const calcDeduction = (salary, absentSessions) =>
  Math.round((salary / 26 / 3) * absentSessions * 100) / 100;

/** Overall status from session statuses */
const computeOverall = (rec) => {
  if (rec.isHoliday) return 'Holiday';
  const all = [rec.morningStatus, rec.afternoonStatus, rec.eveningStatus];
  const present = all.filter(s => s === 'Present').length;
  const absent  = all.filter(s => s === 'Absent').length;
  const notDue  = all.filter(s => s === 'Not Due').length;
  if (notDue === 3) return 'Pending';
  if (present === 3) return 'Full Present';
  if (absent  === 3) return 'Absent';
  return 'Half Day';
};

// ─── Ensure today's record exists for ALL employees ───────────────────────────
const ensureTodayRecords = async () => {
  const { dateStr } = getNowIST();
  const dateObj = new Date(dateStr + 'T00:00:00.000Z');
  const holidayName = isSunday(dateStr)
    ? 'Sunday Holiday'
    : isGovtHoliday(dateStr)
    ? 'Government Holiday'
    : '';

  const employees = await Employee.find({});
  for (const emp of employees) {
    const exists = await Attendance.findOne({ employeeId: emp._id, date: dateObj });
    if (!exists) {
      await Attendance.create({
        employeeId: emp._id,
        date: dateObj,
        isHoliday: !!holidayName,
        holidayName,
        morningStatus:   holidayName ? 'Holiday' : 'Not Due',
        afternoonStatus: holidayName ? 'Holiday' : 'Not Due',
        eveningStatus:   holidayName ? 'Holiday' : 'Not Due',
        overallStatus:   holidayName ? 'Holiday' : 'Pending',
      });
    }
  }
};

// ─── Auto-mark absent after each window closes ────────────────────────────────
const autoMarkAbsent = async () => {
  const now = getNowIST();
  const dateObj = new Date(now.dateStr + 'T00:00:00.000Z');

  if (isSunday(now.dateStr) || isGovtHoliday(now.dateStr)) return;

  const records = await Attendance.find({ date: dateObj }).populate('employeeId');
  for (const rec of records) {
    if (rec.isHoliday) continue;
    let changed = false;

    if (rec.morningStatus === 'Not Due' && pastWindow(now, WINDOWS.morning)) {
      rec.morningStatus = 'Absent'; changed = true;
    }
    if (rec.afternoonStatus === 'Not Due' && pastWindow(now, WINDOWS.afternoon)) {
      rec.afternoonStatus = 'Absent'; changed = true;
    }
    if (rec.eveningStatus === 'Not Due' && pastWindow(now, WINDOWS.evening)) {
      rec.eveningStatus = 'Absent'; changed = true;
    }

    if (changed) {
      const absentCount = ['morning', 'afternoon', 'evening']
        .filter(s => rec[`${s}Status`] === 'Absent').length;
      rec.salaryDeduction = calcDeduction(rec.employeeId?.salary || 0, absentCount);
      rec.overallStatus = computeOverall(rec);
      await rec.save();
    }
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
//  ROUTE HANDLERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * GET /api/attendance/windows
 * Live window status (open / closed / upcoming) + current IST time
 */
const getWindowsInfo = async (req, res) => {
  try {
    const now = getNowIST();
    const holidayName = isSunday(now.dateStr)
      ? 'Sunday Holiday'
      : isGovtHoliday(now.dateStr)
      ? 'Government Holiday'
      : null;

    const windows = Object.entries(WINDOWS).map(([key, win]) => ({
      session: key,
      label: win.label,
      startTime: fmtWin(win.start),
      endTime:   fmtWin(win.end),
      isOpen:     inWindow(now, win),
      isPast:     pastWindow(now, win),
      isUpcoming: !inWindow(now, win) && !pastWindow(now, win),
    }));

    res.json({
      currentTime: now.displayTime,
      today: now.dateStr,
      isHoliday: !!holidayName,
      holidayName,
      windows,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * POST /api/attendance/mark
 * Employee marks attendance — only valid inside the open window
 * Body: { session: 'morning' | 'afternoon' | 'evening' }
 */
const markAttendance = async (req, res) => {
  try {
    const { session } = req.body;
    if (!['morning', 'afternoon', 'evening'].includes(session)) {
      return res.status(400).json({ message: 'Invalid session.' });
    }

    const now = getNowIST();
    const dateObj = new Date(now.dateStr + 'T00:00:00.000Z');

    if (isSunday(now.dateStr) || isGovtHoliday(now.dateStr)) {
      return res.status(400).json({ message: 'Today is a holiday — no attendance required!' });
    }

    const win = WINDOWS[session];
    if (!inWindow(now, win)) {
      const msg = pastWindow(now, win)
        ? `❌ The ${win.label} window closed at ${fmtWin(win.end)}. You are marked Absent.`
        : `⏳ The ${win.label} window opens at ${fmtWin(win.start)}. Please wait.`;
      return res.status(400).json({ message: msg });
    }

    // Find employee by name matching logged-in user
    const employee = await Employee.findOne({
      employeeName: { $regex: new RegExp('^' + req.user.name.trim() + '$', 'i') },
    });
    if (!employee) {
      return res.status(404).json({
        message: 'No employee profile linked to your account. Ask your Admin to create one.',
      });
    }

    await ensureTodayRecords();

    let record = await Attendance.findOne({ employeeId: employee._id, date: dateObj });
    if (!record) {
      record = await Attendance.create({ employeeId: employee._id, date: dateObj });
    }

    const statusKey = `${session}Status`;
    const markedKey = `${session}MarkedAt`;

    if (record[statusKey] === 'Present') {
      return res.status(400).json({ message: `✅ You already marked ${win.label} attendance today.` });
    }

    record[statusKey] = 'Present';
    record[markedKey] = new Date();

    const absentCount = ['morning', 'afternoon', 'evening']
      .filter(s => record[`${s}Status`] === 'Absent').length;
    record.salaryDeduction = calcDeduction(employee.salary, absentCount);
    record.overallStatus = computeOverall(record);

    await record.save();
    res.json({
      message: `✅ ${win.label} attendance marked at ${now.displayTime}!`,
      record,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET /api/attendance/today/mine
 * Employee's own today record
 */
const getMyTodayAttendance = async (req, res) => {
  try {
    await ensureTodayRecords();
    const now = getNowIST();
    const dateObj = new Date(now.dateStr + 'T00:00:00.000Z');

    const employee = await Employee.findOne({
      employeeName: { $regex: new RegExp('^' + req.user.name.trim() + '$', 'i') },
    });
    if (!employee) return res.status(404).json({ message: 'No employee record linked to your account.' });

    const record = await Attendance.findOne({ employeeId: employee._id, date: dateObj }).populate('employeeId');
    res.json({ employee, record: record || null });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET /api/attendance/my?month=YYYY-MM
 * Employee's monthly history
 */
const getMyAttendance = async (req, res) => {
  try {
    const employee = await Employee.findOne({
      employeeName: { $regex: new RegExp('^' + req.user.name.trim() + '$', 'i') },
    });
    if (!employee) return res.status(404).json({ message: 'No employee record linked.' });

    const monthStr = req.query.month || getNowIST().dateStr.slice(0, 7);
    const [year, month] = monthStr.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end   = new Date(Date.UTC(year, month, 1));

    const records = await Attendance.find({
      employeeId: employee._id,
      date: { $gte: start, $lt: end },
    }).sort({ date: -1 });

    res.json({ employee, records });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * GET /api/attendance/all?date=YYYY-MM-DD or ?month=YYYY-MM
 * Admin view of all employees' attendance
 */
const getAllAttendance = async (req, res) => {
  try {
    await ensureTodayRecords();
    await autoMarkAbsent();

    let query = {};
    if (req.query.date) {
      query.date = new Date(req.query.date + 'T00:00:00.000Z');
    } else if (req.query.month) {
      const [y, mo] = req.query.month.split('-').map(Number);
      query.date = {
        $gte: new Date(Date.UTC(y, mo - 1, 1)),
        $lt:  new Date(Date.UTC(y, mo, 1)),
      };
    } else {
      query.date = new Date(getNowIST().dateStr + 'T00:00:00.000Z');
    }

    const records = await Attendance.find(query)
      .populate('employeeId', 'employeeName jobRole salary phone gender')
      .sort({ date: -1 });

    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * POST /api/attendance/auto-absent  (can also be triggered manually)
 */
const triggerAutoAbsent = async (req, res) => {
  try {
    await ensureTodayRecords();
    await autoMarkAbsent();
    res.json({ message: 'Auto-absent check done.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * PUT /api/attendance/:id   — Admin correction
 */
const updateAttendance = async (req, res) => {
  try {
    const { morningStatus, afternoonStatus, eveningStatus } = req.body;
    const record = await Attendance.findById(req.params.id).populate('employeeId');
    if (!record) return res.status(404).json({ message: 'Record not found' });

    if (morningStatus)   record.morningStatus   = morningStatus;
    if (afternoonStatus) record.afternoonStatus = afternoonStatus;
    if (eveningStatus)   record.eveningStatus   = eveningStatus;

    const absentCount = ['morning', 'afternoon', 'evening']
      .filter(s => record[`${s}Status`] === 'Absent').length;
    record.salaryDeduction = calcDeduction(record.employeeId?.salary || 0, absentCount);
    record.overallStatus = computeOverall(record);
    await record.save();
    res.json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getWindowsInfo,
  markAttendance,
  getMyTodayAttendance,
  getMyAttendance,
  getAllAttendance,
  triggerAutoAbsent,
  updateAttendance,
};
