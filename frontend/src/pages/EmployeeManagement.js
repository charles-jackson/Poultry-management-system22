import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './EmployeeManagement.css';

const EmployeeManagement = () => {
  const { t, i18n } = useTranslation();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    employeeName: '',
    phone: '',
    address: '',
    gender: 'Male',
    jobRole: '',
    joiningDate: new Date().toISOString().split('T')[0],
    salary: '',
    attendance: 'Present',
  });

  const [showModal, setShowModal] = useState(false);

  const translateGender = (g) => {
    const map = { Male: t('employee.male'), Female: t('employee.female'), Other: t('employee.other') };
    return map[g] || g;
  };

  const translateAttendance = (a) => {
    const map = {
      Present: t('common.present'),
      Absent: t('common.absent'),
      'On Leave': t('common.onLeave'),
      'Half Day': t('common.halfDay'),
    };
    return map[a] || a;
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/employees');
      setEmployees(data);
    } catch (err) {
      console.error('Error fetching employees:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      employeeName: '',
      phone: '',
      address: '',
      gender: 'Male',
      jobRole: '',
      joiningDate: new Date().toISOString().split('T')[0],
      salary: '',
      attendance: 'Present',
    });
    setShowModal(true);
  };

  const openEditModal = (emp) => {
    setIsEditing(true);
    setCurrentId(emp._id);
    setFormData({
      employeeName: emp.employeeName,
      phone: emp.phone,
      address: emp.address,
      gender: emp.gender,
      jobRole: emp.jobRole,
      joiningDate: new Date(emp.joiningDate).toISOString().split('T')[0],
      salary: emp.salary,
      attendance: emp.attendance,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await API.put(`/employees/${currentId}`, formData);
      } else {
        await API.post('/employees', formData);
      }
      setShowModal(false);
      fetchEmployees();
    } catch (err) {
      alert(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('employee.deleteConfirm'))) {
      try {
        await API.delete(`/employees/${id}`);
        fetchEmployees();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.jobRole.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.phone.includes(searchTerm)
  );

  return (
    <div className="employee-mgmt-container py-4">
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">👨‍🌾 {t('employee.title')}</h1>
            <p className="text-muted mb-0">{t('employee.subtitle')}</p>
          </div>
          <button className="btn btn-success-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('employee.add')}
          </button>
        </div>

        {/* Search Bar */}
        <div className="card border-0 shadow-sm rounded-4 mb-4 p-3 search-card">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-md-6">
              <input
                type="text"
                className="form-control rounded-3 border-success-subtle"
                placeholder={`🔍 ${t('employee.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('employee.totalStaff')}: {filteredEmployees.length}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2 text-muted">{t('employee.loading')}</p>
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('employee.noRecords')}</h5>
                <p className="mb-0">{t('employee.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 employee-table">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('employee.employeeName')}</th>
                      <th>{t('employee.jobRole')}</th>
                      <th>{t('employee.phoneShort')}</th>
                      <th>{t('employee.gender')}</th>
                      <th>{t('employee.joiningDate')}</th>
                      <th>{t('common.salary')}</th>
                      <th>{t('nav.attendance')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((emp, index) => (
                      <tr key={emp._id}>
                        <td className="fw-bold">{index + 1}</td>
                        <td className="fw-bold text-dark">{emp.employeeName}</td>
                        <td>
                          <span className="badge bg-primary-subtle text-primary border px-3 py-1 fw-bold">
                            {emp.jobRole}
                          </span>
                        </td>
                        <td>{emp.phone}</td>
                        <td>{translateGender(emp.gender)}</td>
                        <td className="text-muted">
                          {new Date(emp.joiningDate).toLocaleDateString(i18n.language)}
                        </td>
                        <td className="fw-bold text-success">₹{emp.salary.toLocaleString()}</td>
                        <td>
                          <span className={`badge px-3 py-2 ${
                            emp.attendance === 'Present' ? 'bg-success' :
                            emp.attendance === 'Absent' ? 'bg-danger' :
                            emp.attendance === 'On Leave' ? 'bg-warning text-dark' : 'bg-info'
                          }`}>
                            {translateAttendance(emp.attendance)}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                              onClick={() => openEditModal(emp)}
                            >
                              ✏️ {t('common.edit')}
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                              onClick={() => handleDelete(emp._id)}
                            >
                              🗑️ {t('common.delete')}
                            </button>
                          </div>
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

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `✏️ ${t('employee.editTitle')}` : `👨‍🌾 ${t('employee.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('employee.employeeFullName')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="employeeName"
                      required
                      placeholder={t('employee.namePlaceholder')}
                      value={formData.employeeName}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.jobRole')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="jobRole"
                        required
                        placeholder={t('employee.rolePlaceholder')}
                        value={formData.jobRole}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.phone')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="phone"
                        required
                        placeholder={t('employee.phonePlaceholder')}
                        value={formData.phone}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('employee.address')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="address"
                      required
                      placeholder={t('employee.addressPlaceholder')}
                      value={formData.address}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.gender')}</label>
                      <select
                        className="form-select"
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                      >
                        <option value="Male">{t('employee.male')}</option>
                        <option value="Female">{t('employee.female')}</option>
                        <option value="Other">{t('employee.other')}</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.joiningDate')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="joiningDate"
                        required
                        value={formData.joiningDate}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.salary')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="salary"
                        required
                        min="0"
                        placeholder="15000"
                        value={formData.salary}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('employee.attendanceStatus')}</label>
                      <select
                        className="form-select"
                        name="attendance"
                        value={formData.attendance}
                        onChange={handleInputChange}
                      >
                        <option value="Present">{t('common.present')}</option>
                        <option value="Absent">{t('common.absent')}</option>
                        <option value="On Leave">{t('common.onLeave')}</option>
                        <option value="Half Day">{t('common.halfDay')}</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-secondary fw-bold"
                    onClick={() => setShowModal(false)}
                  >
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="btn btn-success fw-bold px-4">
                    {isEditing ? t('common.save') : t('common.saveRecord')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeManagement;
