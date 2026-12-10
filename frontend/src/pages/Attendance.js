import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import { AuthContext } from '../context/AuthContext';
import './Attendance.css';

// ─── Helper builders with i18n ────────────────────────────────────────────────
const getSessionInfo = (t) => ({
  morning:   { label: t('attendance.morning'),   sessionTitle: t('attendance.morningSession'),   icon: '🌅', color: 'warning',  start: '7:30 AM',  end: '8:10 AM'  },
  afternoon: { label: t('attendance.afternoon'), sessionTitle: t('attendance.afternoonSession'), icon: '☀️',  color: 'primary',  start: '1:00 PM',  end: '1:30 PM'  },
  evening:   { label: t('attendance.evening'),   sessionTitle: t('attendance.eveningSession'),   icon: '🌙', color: 'success',  start: '4:40 PM',  end: '5:00 PM'  },
});

const renderStatusBadge = (status, t) => {
  const map = {
    'Present':  { cls: 'bg-success',       label: `✅ ${t('common.present')}` },
    'Absent':   { cls: 'bg-danger',        label: `❌ ${t('common.absent')}`  },
    'Holiday':  { cls: 'bg-info text-dark', label: `🏖️ ${t('common.holiday')}` },
    'Not Due':  { cls: 'bg-secondary',     label: `⏳ ${t('common.pending')}` },
  };
  const b = map[status] || map['Not Due'];
  return <span className={`badge ${b.cls} px-2 py-1`}>{b.label}</span>;
};

const renderOverallBadge = (status, t) => {
  const map = {
    'Full Present': { cls: 'bg-success',           label: t('attendance.fullPresent') },
    'Half Day':     { cls: 'bg-warning text-dark', label: t('attendance.halfDay') },
    'Absent':       { cls: 'bg-danger',            label: t('common.absent') },
    'Holiday':      { cls: 'bg-info text-dark',    label: t('common.holiday') },
    'Pending':      { cls: 'bg-secondary',         label: t('common.pending') },
  };
  const item = map[status] || { cls: 'bg-secondary', label: status };
  return <span className={`badge ${item.cls} px-3 py-2 fw-bold`}>{item.label}</span>;
};

// ─── Employee: Mark Attendance Page ──────────────────────────────────────────
const EmployeeAttendanceView = () => {
  const { t, i18n } = useTranslation();
  const SESSION_INFO = getSessionInfo(t);

  const [windowInfo, setWindowInfo] = useState(null);
  const [todayRecord, setTodayRecord] = useState(null);
  const [monthRecord, setMonthRecord] = useState([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState('');
  const [message, setMessage] = useState({ text: '', type: '' });
  const [liveTime, setLiveTime] = useState('');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));

  const fetchWindowInfo = useCallback(async () => {
    try {
      const { data } = await API.get('/attendance/windows');
      setWindowInfo(data);
      setLiveTime(data.currentTime);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchTodayRecord = useCallback(async () => {
    try {
      const { data } = await API.get('/attendance/today/mine');
      setTodayRecord(data.record);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchMonthHistory = useCallback(async () => {
    try {
      const { data } = await API.get(`/attendance/my?month=${month}`);
      setMonthRecord(data.records || []);
    } catch (e) {
      console.error(e);
    }
  }, [month]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await Promise.all([fetchWindowInfo(), fetchTodayRecord(), fetchMonthHistory()]);
      setLoading(false);
    };
    load();
  }, [fetchWindowInfo, fetchTodayRecord, fetchMonthHistory]);

  useEffect(() => {
    const interval = setInterval(fetchWindowInfo, 30000);
    return () => clearInterval(interval);
  }, [fetchWindowInfo]);

  useEffect(() => {
    const tick = setInterval(() => {
      setLiveTime((prev) => {
        if (!prev) return prev;
        const [hh, mm, ss] = prev.split(':').map(Number);
        let ns = ss + 1, nm = mm, nh = hh;
        if (ns >= 60) { ns = 0; nm++; }
        if (nm >= 60) { nm = 0; nh++; }
        return `${String(nh).padStart(2,'0')}:${String(nm).padStart(2,'0')}:${String(ns).padStart(2,'0')}`;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const handleMark = async (session) => {
    setMarking(session);
    setMessage({ text: '', type: '' });
    try {
      const { data } = await API.post('/attendance/mark', { session });
      setMessage({ text: data.message, type: 'success' });
      await Promise.all([fetchTodayRecord(), fetchWindowInfo()]);
    } catch (err) {
      setMessage({ text: err.response?.data?.message || t('common.opFailed'), type: 'danger' });
    } finally {
      setMarking('');
    }
  };

  if (loading) return (
    <div className="text-center py-5">
      <div className="spinner-border text-success" style={{ width: '3rem', height: '3rem' }}></div>
      <p className="mt-3 text-muted">{t('attendance.loading')}</p>
    </div>
  );

  return (
    <div className="attendance-container py-4">
      <div className="container">
        {/* Live Clock Banner */}
        <div className="live-clock-banner mb-4 rounded-4 p-4 text-center">
          <div className="live-clock-time">{liveTime || '--:--:--'}</div>
          <div className="text-white-50 fs-6 mt-1">📅 {windowInfo?.today} &nbsp;|&nbsp; {t('attendance.liveTime')}</div>
          {windowInfo?.isHoliday && (
            <div className="badge bg-info text-dark fs-6 mt-2 px-3 py-2">
              🏖️ {t('attendance.todayHoliday', { name: windowInfo.holidayName })}
            </div>
          )}
        </div>

        {/* Attendance Windows Status */}
        <h5 className="fw-bold text-success mb-3">📋 {t('attendance.todayWindows')}</h5>
        <div className="row g-3 mb-4">
          {windowInfo?.windows?.map((win) => {
            const info = SESSION_INFO[win.session];
            const sessionStatus = todayRecord ? todayRecord[`${win.session}Status`] : 'Not Due';
            const alreadyMarked = sessionStatus === 'Present';
            const isAbsent      = sessionStatus === 'Absent';

            return (
              <div className="col-12 col-md-4" key={win.session}>
                <div className={`card border-0 shadow-sm rounded-4 h-100 attendance-window-card
                  ${win.isOpen ? 'window-open' : win.isPast ? 'window-closed' : 'window-upcoming'}`}>
                  <div className="card-body p-4 text-center">
                    <div className="session-icon mb-2">{info.icon}</div>
                    <h5 className="fw-bold mb-1">{info.sessionTitle}</h5>
                    <div className="text-muted mb-2 fw-semibold">
                      🕐 {info.start} – {info.end}
                    </div>

                    {/* Window status pill */}
                    <div className="mb-3">
                      {win.isOpen ? (
                        <span className="badge bg-success pulse-badge px-3 py-2">🟢 {t('attendance.windowOpen')}</span>
                      ) : win.isPast ? (
                        <span className="badge bg-secondary px-3 py-2">🔴 {t('attendance.windowClosed')}</span>
                      ) : (
                        <span className="badge bg-warning text-dark px-3 py-2">⏳ {t('attendance.upcoming')}</span>
                      )}
                    </div>

                    {/* Attendance status */}
                    <div className="mb-3">{renderStatusBadge(sessionStatus, t)}</div>

                    {/* Mark button */}
                    {!windowInfo?.isHoliday && win.isOpen && !alreadyMarked && !isAbsent && (
                      <button
                        className={`btn btn-${info.color} fw-bold w-100`}
                        onClick={() => handleMark(win.session)}
                        disabled={!!marking}
                      >
                        {marking === win.session ? (
                          <span className="spinner-border spinner-border-sm me-2"></span>
                        ) : '✋ '}
                        {t('attendance.markSessionPresent', { session: info.label })}
                      </button>
                    )}
                    {alreadyMarked && (
                      <div className="text-success fw-bold">
                        ✅ {t('attendance.markedAt')} {todayRecord[`${win.session}MarkedAt`]
                          ? new Date(todayRecord[`${win.session}MarkedAt`]).toLocaleTimeString('en-IN')
                          : '—'}
                      </div>
                    )}
                    {isAbsent && !win.isOpen && (
                      <div className="text-danger fw-bold">❌ {t('attendance.missedWindow')}</div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Alert messages */}
        {message.text && (
          <div className={`alert alert-${message.type} fw-bold shadow-sm mb-4`} role="alert">
            {message.text}
          </div>
        )}

        {/* Today Summary */}
        {todayRecord && !windowInfo?.isHoliday && (
          <div className="card border-0 shadow-sm rounded-4 mb-4 p-4">
            <h5 className="fw-bold text-success mb-3">📊 {t('attendance.todaySummary')}</h5>
            <div className="row g-3 text-center">
              <div className="col-4">
                <div className="text-muted fw-semibold fs-7">{t('attendance.morning')}</div>
                {renderStatusBadge(todayRecord.morningStatus, t)}
              </div>
              <div className="col-4">
                <div className="text-muted fw-semibold fs-7">{t('attendance.afternoon')}</div>
                {renderStatusBadge(todayRecord.afternoonStatus, t)}
              </div>
              <div className="col-4">
                <div className="text-muted fw-semibold fs-7">{t('attendance.evening')}</div>
                {renderStatusBadge(todayRecord.eveningStatus, t)}
              </div>
            </div>
            <hr />
            <div className="d-flex justify-content-between align-items-center">
              <span className="fw-bold">{t('attendance.overallStatus')}</span>
              {renderOverallBadge(todayRecord.overallStatus, t)}
            </div>
            {todayRecord.salaryDeduction > 0 && (
              <div className="alert alert-warning mt-3 mb-0 py-2">
                ⚠️ {t('attendance.deductionToday')} <strong>₹{todayRecord.salaryDeduction.toFixed(2)}</strong>
              </div>
            )}
          </div>
        )}

        {/* Monthly History */}
        <div className="card border-0 shadow-sm rounded-4 p-4">
          <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
            <h5 className="fw-bold text-success mb-0">📅 {t('attendance.monthlyHistory')}</h5>
            <input
              type="month"
              className="form-control w-auto"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          {monthRecord.length === 0 ? (
            <p className="text-muted">{t('attendance.noMonthRecords')}</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-success">
                  <tr>
                    <th>{t('common.date')}</th>
                    <th>{t('attendance.morning')}</th>
                    <th>{t('attendance.afternoon')}</th>
                    <th>{t('attendance.evening')}</th>
                    <th>{t('attendance.overall')}</th>
                    <th>{t('attendance.deductionCol')}</th>
                  </tr>
                </thead>
                <tbody>
                  {monthRecord.map((r) => (
                    <tr key={r._id}>
                      <td className="fw-bold">
                        {new Date(r.date).toLocaleDateString(i18n.language, { day: '2-digit', month: 'short', weekday: 'short' })}
                      </td>
                      <td>{renderStatusBadge(r.morningStatus, t)}</td>
                      <td>{renderStatusBadge(r.afternoonStatus, t)}</td>
                      <td>{renderStatusBadge(r.eveningStatus, t)}</td>
                      <td>{renderOverallBadge(r.overallStatus, t)}</td>
                      <td className={r.salaryDeduction > 0 ? 'text-danger fw-bold' : 'text-muted'}>
                        {r.salaryDeduction > 0 ? `₹${r.salaryDeduction.toFixed(2)}` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Admin: View All Attendance ────────────────────────────────────────────────
const AdminAttendanceView = () => {
  const { t, i18n } = useTranslation();
  const SESSION_INFO = getSessionInfo(t);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterMode, setFilterMode] = useState('date'); // 'date' | 'month'
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7));
  const [liveTime, setLiveTime] = useState('');
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true);
      const param = filterMode === 'date' ? `date=${filterDate}` : `month=${filterMonth}`;
      const { data } = await API.get(`/attendance/all?${param}`);
      setRecords(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [filterDate, filterMonth, filterMode]);

  const fetchTime = useCallback(async () => {
    try {
      const { data } = await API.get('/attendance/windows');
      setLiveTime(data.currentTime);
    } catch (e) {}
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);
  useEffect(() => {
    fetchTime();
    const interval = setInterval(fetchTime, 30000);
    return () => clearInterval(interval);
  }, [fetchTime]);

  useEffect(() => {
    const tick = setInterval(() => {
      setLiveTime((prev) => {
        if (!prev) return prev;
        const [hh, mm, ss] = prev.split(':').map(Number);
        let ns = ss + 1, nm = mm, nh = hh;
        if (ns >= 60) { ns = 0; nm++; }
        if (nm >= 60) { nm = 0; nh++; }
        return `${String(nh).padStart(2,'0')}:${String(nm).padStart(2,'0')}:${String(ns).padStart(2,'0')}`;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const openEdit = (rec) => {
    setEditModal(rec);
    setEditForm({
      morningStatus:   rec.morningStatus,
      afternoonStatus: rec.afternoonStatus,
      eveningStatus:   rec.eveningStatus,
    });
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await API.put(`/attendance/${editModal._id}`, editForm);
      setEditModal(null);
      fetchRecords();
    } catch (e) {
      alert(e.response?.data?.message || t('common.opFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleAutoAbsent = async () => {
    try {
      await API.post('/attendance/auto-absent');
      fetchRecords();
      alert(`✅ ${t('attendance.autoAbsentSuccess')}`);
    } catch (e) {
      alert(`${t('common.opFailed')}: ` + (e.response?.data?.message || e.message));
    }
  };

  // Stats
  const presentCount  = records.filter(r => r.overallStatus === 'Full Present').length;
  const absentCount   = records.filter(r => r.overallStatus === 'Absent').length;
  const halfDayCount  = records.filter(r => r.overallStatus === 'Half Day').length;
  const holidayCount  = records.filter(r => r.overallStatus === 'Holiday').length;
  const totalDeduction = records.reduce((s, r) => s + (r.salaryDeduction || 0), 0);

  return (
    <div className="attendance-admin-container py-4">
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">📋 {t('attendance.adminTitle')}</h1>
            <p className="text-muted mb-0">{t('attendance.subtitle')}</p>
          </div>
          <div className="d-flex gap-2 align-items-center flex-wrap">
            <div className="live-clock-small bg-dark text-white rounded-3 px-3 py-2 fw-bold">
              🕐 {liveTime || '--:--:--'} IST
            </div>
            <button className="btn btn-outline-danger fw-bold" onClick={handleAutoAbsent}>
              ⚡ {t('attendance.autoAbsent')}
            </button>
            <button className="btn btn-outline-success fw-bold" onClick={fetchRecords}>
              🔄 {t('common.refresh')}
            </button>
          </div>
        </div>

        {/* Window timing info card */}
        <div className="card border-success border-2 rounded-4 mb-4 p-3 bg-success-subtle">
          <div className="fw-bold text-success mb-2">⏰ {t('attendance.windowsInfo')}</div>
          <div className="d-flex gap-3 flex-wrap">
            {Object.entries(SESSION_INFO).map(([key, info]) => (
              <span key={key} className={`badge bg-${info.color === 'warning' ? 'warning text-dark' : info.color} px-3 py-2 fs-7`}>
                {info.icon} {info.label}: {info.start} – {info.end}
              </span>
            ))}
            <span className="badge bg-secondary px-3 py-2 fs-7">🗓️ {t('attendance.holidayNote')}</span>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="row g-3 mb-4">
          {[
            { label: t('attendance.fullPresent'), value: presentCount, color: 'success', icon: '✅' },
            { label: t('attendance.halfDay'),     value: halfDayCount, color: 'warning',  icon: '⚡' },
            { label: t('common.absent'),          value: absentCount,  color: 'danger',   icon: '❌' },
            { label: t('common.holiday'),         value: holidayCount, color: 'info',     icon: '🏖️' },
            { label: t('attendance.totalDeduction'), value: `₹${totalDeduction.toFixed(2)}`, color: 'dark', icon: '💸' },
          ].map((s) => (
            <div className="col-6 col-md-4 col-lg-2" key={s.label}>
              <div className={`card border-0 shadow-sm rounded-4 p-3 text-center bg-${s.color}-subtle`}>
                <div className="fs-4">{s.icon}</div>
                <h4 className={`fw-extrabold text-${s.color} mb-0`}>{s.value}</h4>
                <small className="text-muted fw-semibold">{s.label}</small>
              </div>
            </div>
          ))}
        </div>

        {/* Filter controls */}
        <div className="card border-0 shadow-sm rounded-4 mb-4 p-3">
          <div className="row g-2 align-items-center">
            <div className="col-auto">
              <div className="btn-group">
                <button
                  className={`btn btn-sm ${filterMode === 'date' ? 'btn-success' : 'btn-outline-success'} fw-bold`}
                  onClick={() => setFilterMode('date')}
                >{t('attendance.byDate')}</button>
                <button
                  className={`btn btn-sm ${filterMode === 'month' ? 'btn-success' : 'btn-outline-success'} fw-bold`}
                  onClick={() => setFilterMode('month')}
                >{t('attendance.byMonth')}</button>
              </div>
            </div>
            <div className="col-auto">
              {filterMode === 'date' ? (
                <input type="date" className="form-control form-control-sm"
                  value={filterDate} onChange={e => setFilterDate(e.target.value)} />
              ) : (
                <input type="month" className="form-control form-control-sm"
                  value={filterMonth} onChange={e => setFilterMonth(e.target.value)} />
              )}
            </div>
            <div className="col text-end text-muted fw-semibold">
              {records.length} {t('attendance.records')}
            </div>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success"></div>
                <p className="mt-2 text-muted">{t('attendance.loading')}</p>
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('attendance.noRecords')}</h5>
                <p>{t('attendance.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('attendance.employee')}</th>
                      <th>{t('common.date')}</th>
                      <th>🌅 {t('attendance.morning')}<br/><small className="fw-normal">7:30–8:10</small></th>
                      <th>☀️ {t('attendance.afternoon')}<br/><small className="fw-normal">1:00–1:30</small></th>
                      <th>🌙 {t('attendance.evening')}<br/><small className="fw-normal">4:40–5:00</small></th>
                      <th>{t('attendance.overall')}</th>
                      <th>{t('attendance.deduction')}</th>
                      <th>{t('attendance.action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r, i) => (
                      <tr key={r._id}>
                        <td className="fw-bold">{i + 1}</td>
                        <td>
                          <div className="fw-bold text-dark">{r.employeeId?.employeeName || '—'}</div>
                          <small className="text-muted">{r.employeeId?.jobRole}</small>
                        </td>
                        <td className="text-muted fw-semibold">
                          {new Date(r.date).toLocaleDateString(i18n.language, {
                            day: '2-digit', month: 'short', year: 'numeric', weekday: 'short'
                          })}
                          {r.isHoliday && <div><span className="badge bg-info text-dark mt-1">{r.holidayName}</span></div>}
                        </td>
                        <td>
                          {renderStatusBadge(r.morningStatus, t)}
                          {r.morningMarkedAt && (
                            <div><small className="text-muted">{new Date(r.morningMarkedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small></div>
                          )}
                        </td>
                        <td>
                          {renderStatusBadge(r.afternoonStatus, t)}
                          {r.afternoonMarkedAt && (
                            <div><small className="text-muted">{new Date(r.afternoonMarkedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small></div>
                          )}
                        </td>
                        <td>
                          {renderStatusBadge(r.eveningStatus, t)}
                          {r.eveningMarkedAt && (
                            <div><small className="text-muted">{new Date(r.eveningMarkedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</small></div>
                          )}
                        </td>
                        <td>{renderOverallBadge(r.overallStatus, t)}</td>
                        <td className={r.salaryDeduction > 0 ? 'fw-bold text-danger' : 'text-muted'}>
                          {r.salaryDeduction > 0 ? `₹${r.salaryDeduction.toFixed(2)}` : '—'}
                        </td>
                        <td>
                          <button className="btn btn-sm btn-outline-primary fw-bold" onClick={() => openEdit(r)}>
                            ✏️ {t('common.edit')}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  ✏️ {t('attendance.correctTitle')} — {editModal.employeeId?.employeeName}
                </h5>
                <button className="btn-close btn-close-white" onClick={() => setEditModal(null)}></button>
              </div>
              <div className="modal-body p-4">
                <p className="text-muted mb-3">
                  📅 {new Date(editModal.date).toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}
                </p>
                {['morning', 'afternoon', 'evening'].map((s) => (
                  <div className="mb-3" key={s}>
                    <label className="form-label fw-bold">
                      {SESSION_INFO[s].icon} {SESSION_INFO[s].label} {t('attendance.statusSuffix')}
                    </label>
                    <select
                      className="form-select"
                      value={editForm[`${s}Status`]}
                      onChange={(e) => setEditForm(prev => ({ ...prev, [`${s}Status`]: e.target.value }))}
                    >
                      <option value="Present">✅ {t('common.present')}</option>
                      <option value="Absent">❌ {t('common.absent')}</option>
                      <option value="Holiday">🏖️ {t('common.holiday')}</option>
                      <option value="Not Due">⏳ {t('common.notDue')}</option>
                    </select>
                  </div>
                ))}
              </div>
              <div className="modal-footer bg-light rounded-bottom-4">
                <button className="btn btn-secondary fw-bold" onClick={() => setEditModal(null)}>{t('common.cancel')}</button>
                <button className="btn btn-success fw-bold px-4" onClick={saveEdit} disabled={saving}>
                  {saving ? <span className="spinner-border spinner-border-sm me-2"></span> : null}
                  {t('common.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Attendance Component (role-based) ───────────────────────────────────
const Attendance = () => {
  const { user } = useContext(AuthContext);
  return user?.role === 'Admin' ? <AdminAttendanceView /> : <EmployeeAttendanceView />;
};

export default Attendance;
