import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './Vaccination.css';

const Vaccination = () => {
  const { t, i18n } = useTranslation();
  const [vaccinations, setVaccinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    breed: '',
    vaccineName: '',
    vaccinationDate: new Date().toISOString().split('T')[0],
    nextVaccinationDate: '',
    quantity: '',
    cost: '',
    remarks: '',
  });

  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchVaccinations();
  }, []);

  const fetchVaccinations = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/vaccinations');
      setVaccinations(data);
    } catch (err) {
      console.error('Error fetching vaccination records:', err);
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
      breed: '',
      vaccineName: '',
      vaccinationDate: new Date().toISOString().split('T')[0],
      nextVaccinationDate: '',
      quantity: '',
      cost: '',
      remarks: '',
    });
    setShowModal(true);
  };

  const openEditModal = (v) => {
    setIsEditing(true);
    setCurrentId(v._id);
    setFormData({
      breed: v.breed,
      vaccineName: v.vaccineName,
      vaccinationDate: new Date(v.vaccinationDate).toISOString().split('T')[0],
      nextVaccinationDate: v.nextVaccinationDate
        ? new Date(v.nextVaccinationDate).toISOString().split('T')[0]
        : '',
      quantity: v.quantity,
      cost: v.cost || '',
      remarks: v.remarks || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        cost: Number(formData.cost || 0),
      };

      if (isEditing) {
        await API.put(`/vaccinations/${currentId}`, payload);
      } else {
        await API.post('/vaccinations', payload);
      }
      setShowModal(false);
      fetchVaccinations();
    } catch (err) {
      alert(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('vaccination.deleteConfirm'))) {
      try {
        await API.delete(`/vaccinations/${id}`);
        fetchVaccinations();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  const filteredVaccinations = vaccinations.filter(
    (v) =>
      v.breed.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.vaccineName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.remarks && v.remarks.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalVaccinationCost = vaccinations.reduce((acc, v) => acc + (Number(v.cost) || 0), 0);
  const totalDosesGiven = vaccinations.reduce((acc, v) => acc + (Number(v.quantity) || 0), 0);

  return (
    <div className="vaccination-container py-4">
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">💉 {t('vaccination.title')}</h1>
            <p className="text-muted mb-0">{t('vaccination.subtitle')}</p>
          </div>
          <button className="btn btn-success-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('vaccination.add')}
          </button>
        </div>

        {/* Quick Stat Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('vaccination.totalDoses')}</div>
                  <h3 className="fw-extrabold text-success mb-0">{totalDosesGiven.toLocaleString()}</h3>
                </div>
                <div className="fs-1">💉</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('vaccination.vaccinationExpenses')}</div>
                  <h3 className="fw-extrabold text-danger mb-0">₹{totalVaccinationCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className="fs-1">💸</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('vaccination.activeProtocols')}</div>
                  <h3 className="fw-extrabold text-primary mb-0">{vaccinations.length}</h3>
                </div>
                <div className="fs-1">📋</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="card border-0 shadow-sm rounded-4 mb-4 p-3 search-card">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-md-6">
              <input
                type="text"
                className="form-control rounded-3 border-success-subtle"
                placeholder={`🔍 ${t('vaccination.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('vaccination.totalRecords')}: {filteredVaccinations.length}
            </div>
          </div>
        </div>

        {/* Records Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2 text-muted">{t('vaccination.loading')}</p>
              </div>
            ) : filteredVaccinations.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('vaccination.noRecords')}</h5>
                <p className="mb-0">{t('vaccination.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 vaccination-table">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('vaccination.breedCol')}</th>
                      <th>{t('vaccination.vaccineName')}</th>
                      <th>{t('vaccination.doseQty')}</th>
                      <th>{t('vaccination.costExpense')}</th>
                      <th>{t('vaccination.vaccinationDate')}</th>
                      <th>{t('vaccination.nextBooster')}</th>
                      <th>{t('common.remarks')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVaccinations.map((v, index) => (
                      <tr key={v._id}>
                        <td className="fw-bold">{index + 1}</td>
                        <td className="fw-bold text-dark">{v.breed}</td>
                        <td>
                          <span className="badge bg-warning-subtle text-dark border border-warning px-3 py-2 fw-bold">
                            💉 {v.vaccineName}
                          </span>
                        </td>
                        <td className="fw-bold">{v.quantity} {t('common.dosesUnit')}</td>
                        <td>
                          {Number(v.cost) > 0 ? (
                            <>
                              <div className="fw-bold text-danger">
                                ₹{Number(v.cost).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </div>
                              <small className="text-danger fw-semibold" title={t('vaccination.syncedExpense')}>
                                💸 {t('vaccination.syncedExpense')}
                              </small>
                            </>
                          ) : (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="text-muted">
                          {new Date(v.vaccinationDate).toLocaleDateString(i18n.language)}
                        </td>
                        <td>
                          <span className="badge bg-primary px-3 py-2">
                            {new Date(v.nextVaccinationDate).toLocaleDateString(i18n.language)}
                          </span>
                        </td>
                        <td className="text-muted">{v.remarks || '—'}</td>
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                              onClick={() => openEditModal(v)}
                            >
                              ✏️ {t('common.edit')}
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                              onClick={() => handleDelete(v._id)}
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

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `✏️ ${t('vaccination.editTitle')}` : `💉 ${t('vaccination.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Expense Sync Note */}
                  <div className="alert alert-warning border-warning d-flex align-items-center gap-2 mb-3 py-2">
                    <span className="fs-4">💡</span>
                    <div style={{ fontSize: '0.88rem' }}>
                      <strong>{t('vaccination.expenseBannerTitle')}</strong>{' '}
                      {t('vaccination.expenseBannerText')}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('vaccination.breedCol')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="breed"
                      required
                      placeholder={t('vaccination.breedPlaceholder')}
                      value={formData.breed}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold">{t('vaccination.vaccineName')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="vaccineName"
                        required
                        placeholder={t('vaccination.vaccinePlaceholder')}
                        value={formData.vaccineName}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label fw-bold">{t('vaccination.doseQty')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="quantity"
                        required
                        min="1"
                        placeholder="500"
                        value={formData.quantity}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-12 col-md-3">
                      <label className="form-label fw-bold">{t('vaccination.cost')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="cost"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={formData.cost}
                        onChange={handleInputChange}
                      />
                      <small className="text-muted" style={{ fontSize: '0.72rem' }}>{t('vaccination.zeroCostHint')}</small>
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold">{t('vaccination.vaccinationDate')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="vaccinationDate"
                        required
                        value={formData.vaccinationDate}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-12 col-md-6">
                      <label className="form-label fw-bold">{t('vaccination.nextBooster')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="nextVaccinationDate"
                        required
                        value={formData.nextVaccinationDate}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('vaccination.remarksLabel')}</label>
                    <textarea
                      className="form-control"
                      name="remarks"
                      rows="3"
                      placeholder={t('vaccination.remarksPlaceholder')}
                      value={formData.remarks}
                      onChange={handleInputChange}
                    ></textarea>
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
                    {isEditing ? t('common.save') : t('vaccination.saveRecordExpense')}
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

export default Vaccination;
