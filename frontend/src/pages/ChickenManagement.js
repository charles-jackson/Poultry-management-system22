import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './ChickenManagement.css';

const ChickenManagement = () => {
  const { t, i18n } = useTranslation();
  const [chickens, setChickens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    breed: '',
    quantity: '',
    age: '',
    gender: 'Hen',
    healthStatus: 'Healthy',
    source: 'Available in Farm', // 'Available in Farm' or 'Brought from Outside'
    supplier: '',
    purchaseDate: new Date().toISOString().split('T')[0],
    price: 0,
  });

  const [showModal, setShowModal] = useState(false);

  const translateGender = (g) => {
    const map = {
      Hen: t('chicken.hen'),
      Rooster: t('chicken.rooster'),
      Chick: t('chicken.chick'),
      Mixed: t('chicken.mixed'),
    };
    return map[g] || g;
  };

  const translateHealth = (h) => {
    const map = {
      Healthy: t('chicken.healthy'),
      Sick: t('chicken.sick'),
      Vaccinated: t('chicken.vaccinated'),
      Quarantine: t('chicken.quarantine'),
      'Under Treatment': t('chicken.underTreatment'),
    };
    return map[h] || h;
  };

  const fetchChickens = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/chickens');
      setChickens(data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || t('common.opFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchChickens();
  }, [fetchChickens]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const openAddModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      breed: '',
      quantity: '',
      age: '',
      gender: 'Hen',
      healthStatus: 'Healthy',
      source: 'Available in Farm',
      supplier: '',
      purchaseDate: new Date().toISOString().split('T')[0],
      price: 0,
    });
    setShowModal(true);
  };

  const openEditModal = (chicken) => {
    setIsEditing(true);
    setCurrentId(chicken._id);
    setFormData({
      breed: chicken.breed,
      quantity: chicken.quantity,
      age: chicken.age,
      gender: chicken.gender,
      healthStatus: chicken.healthStatus,
      source: chicken.source || 'Available in Farm',
      supplier: chicken.supplier || '',
      purchaseDate: chicken.purchaseDate
        ? new Date(chicken.purchaseDate).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
      price: chicken.price || 0,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        price: formData.source === 'Brought from Outside' ? Number(formData.price || 0) : 0,
        supplier: formData.source === 'Brought from Outside' ? formData.supplier : '',
        purchaseDate: formData.source === 'Brought from Outside' ? formData.purchaseDate : new Date(),
      };

      if (isEditing) {
        await API.put(`/chickens/${currentId}`, payload);
      } else {
        await API.post('/chickens', payload);
      }
      setShowModal(false);
      fetchChickens();
    } catch (err) {
      alert(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('chicken.deleteConfirm'))) {
      try {
        await API.delete(`/chickens/${id}`);
        fetchChickens();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  const filteredChickens = chickens.filter((c) =>
    c.breed.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.healthStatus.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.gender.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.source && c.source.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (c.supplier && c.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalFlockCount = chickens.reduce((acc, c) => acc + (Number(c.quantity) || 0), 0);
  const outsideCount = chickens
    .filter((c) => c.source === 'Brought from Outside')
    .reduce((acc, c) => acc + (Number(c.quantity) || 0), 0);
  const farmRaisedCount = totalFlockCount - outsideCount;
  const formattedPurchaseTotal = `₹${((Number(formData.price) || 0) * (Number(formData.quantity) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="chicken-mgmt-container py-4">
      <div className="container">
        {/* Title Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">🐔 {t('chicken.title')}</h1>
            <p className="text-muted mb-0">{t('chicken.subtitle')}</p>
          </div>
          <button className="btn btn-success-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('chicken.add')}
          </button>
        </div>

        {error && <div className="alert alert-danger shadow-sm">{error}</div>}

        {/* Quick Stat Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('chicken.totalChickens')}</div>
                  <h3 className="fw-extrabold text-success mb-0">{totalFlockCount.toLocaleString()}</h3>
                </div>
                <div className="fs-2">🐔</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">🏡 {t('chicken.availableInFarm')}</div>
                  <h3 className="fw-extrabold text-primary mb-0">{farmRaisedCount.toLocaleString()}</h3>
                </div>
                <div className="fs-2">🌾</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-4">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">🚚 {t('chicken.broughtOutside')}</div>
                  <h3 className="fw-extrabold text-warning mb-0">{outsideCount.toLocaleString()}</h3>
                </div>
                <div className="fs-2">📦</div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="card border-0 shadow-sm rounded-4 mb-4 p-3 search-card">
          <div className="row g-3 align-items-center">
            <div className="col-12 col-md-6">
              <input
                type="text"
                className="form-control rounded-3 border-success-subtle"
                placeholder={`🔍 ${t('chicken.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('chicken.totalRecords')}: {filteredChickens.length}
            </div>
          </div>
        </div>

        {/* Records Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2 text-muted">{t('chicken.loading')}</p>
              </div>
            ) : filteredChickens.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('chicken.noRecords')}</h5>
                <p className="mb-0">{t('chicken.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 chicken-table">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('common.breed')}</th>
                      <th>{t('chicken.source')}</th>
                      <th>{t('chicken.quantity')}</th>
                      <th>{t('chicken.age')}</th>
                      <th>{t('chicken.gender')}</th>
                      <th>{t('chicken.health')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredChickens.map((chicken, index) => {
                      const isOutside = chicken.source === 'Brought from Outside';
                      const totalCost = (Number(chicken.price) || 0) * (Number(chicken.quantity) || 1);

                      return (
                        <tr key={chicken._id}>
                          <td className="fw-bold">{index + 1}</td>
                          <td className="fw-bold text-dark">{chicken.breed}</td>
                          <td>
                            {isOutside ? (
                              <div>
                                <span className="badge bg-warning text-dark px-2 py-1">
                                  🚚 {t('chicken.outsidePurchase')}
                                </span>
                                {totalCost > 0 && (
                                  <div className="text-danger fw-bold mt-1" style={{ fontSize: '0.78rem' }}>
                                    {t('chicken.expenseLabel')}: ₹{totalCost.toLocaleString()} (₹{chicken.price}/{t('common.unit')})
                                  </div>
                                )}
                                {chicken.purchaseDate && (
                                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                    {t('common.date')}: {new Date(chicken.purchaseDate).toLocaleDateString(i18n.language)}
                                  </div>
                                )}
                                {chicken.supplier && (
                                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                                    {t('chicken.fromLabel')}: {chicken.supplier}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="badge bg-success-subtle text-success px-2 py-1">
                                🏡 {t('chicken.availableInFarm')}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="badge bg-light text-dark border px-3 py-2 fw-bold fs-6">
                              {chicken.quantity}
                            </span>
                          </td>
                          <td>{chicken.age}</td>
                          <td>{translateGender(chicken.gender)}</td>
                          <td>
                            <span
                              className={`badge px-3 py-2 ${
                                chicken.healthStatus === 'Healthy'
                                  ? 'bg-success'
                                  : chicken.healthStatus === 'Sick'
                                  ? 'bg-danger'
                                  : chicken.healthStatus === 'Vaccinated'
                                  ? 'bg-primary'
                                  : 'bg-warning text-dark'
                              }`}
                            >
                              {translateHealth(chicken.healthStatus)}
                            </span>
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                                onClick={() => openEditModal(chicken)}
                              >
                                ✏️ {t('common.edit')}
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                                onClick={() => handleDelete(chicken._id)}
                              >
                                🗑️ {t('common.delete')}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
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
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `✏️ ${t('chicken.editTitle')}` : `🐔 ${t('chicken.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Origin / Source Selector */}
                  <div className="mb-4">
                    <label className="form-label fw-bold mb-2">{t('chicken.flockSource')}</label>
                    <div className="row g-3">
                      <div className="col-12 col-md-6">
                        <div
                          className={`p-3 rounded-3 border text-center cursor-pointer ${
                            formData.source === 'Available in Farm'
                              ? 'border-success bg-success-subtle shadow-sm'
                              : 'border-secondary-subtle bg-light'
                          }`}
                          style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onClick={() => setFormData((prev) => ({ ...prev, source: 'Available in Farm', price: 0 }))}
                        >
                          <div className="fs-3 mb-1">🏡</div>
                          <div className="fw-bold text-dark">{t('chicken.availableInFarm')}</div>
                          <small className="text-muted">{t('chicken.sourceFarmDesc')}</small>
                        </div>
                      </div>
                      <div className="col-12 col-md-6">
                        <div
                          className={`p-3 rounded-3 border text-center cursor-pointer ${
                            formData.source === 'Brought from Outside'
                              ? 'border-warning bg-warning-subtle shadow-sm'
                              : 'border-secondary-subtle bg-light'
                          }`}
                          style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                          onClick={() => setFormData((prev) => ({ ...prev, source: 'Brought from Outside' }))}
                        >
                          <div className="fs-3 mb-1">🚚</div>
                          <div className="fw-bold text-dark">{t('chicken.broughtOutside')}</div>
                          <small className="text-muted">{t('chicken.sourceOutsideDesc')}</small>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Informational banner based on Source */}
                  {formData.source === 'Brought from Outside' ? (
                    <div className="alert alert-warning border-warning d-flex align-items-center gap-2 mb-4 py-2">
                      <span className="fs-4">💡</span>
                      <div style={{ fontSize: '0.88rem' }}>
                        <strong>{t('chicken.expenseBannerTitle')}</strong>{' '}
                        {t('chicken.expenseBannerText', { amount: formattedPurchaseTotal })}
                      </div>
                    </div>
                  ) : (
                    <div className="alert alert-success-subtle border-success-subtle d-flex align-items-center gap-2 mb-4 py-2">
                      <span className="fs-4">🏡</span>
                      <div style={{ fontSize: '0.88rem' }}>
                        <strong>{t('chicken.farmBannerTitle')}</strong> {t('chicken.farmBannerText')}
                      </div>
                    </div>
                  )}

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-8">
                      <label className="form-label fw-bold">{t('chicken.breed')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="breed"
                        required
                        placeholder={t('chicken.breedPlaceholder')}
                        value={formData.breed}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-bold">{t('chicken.quantity')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="quantity"
                        required
                        min="1"
                        placeholder={t('chicken.quantity')}
                        value={formData.quantity}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-bold">{t('chicken.age')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="age"
                        required
                        placeholder={t('chicken.agePlaceholder')}
                        value={formData.age}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-bold">{t('chicken.gender')}</label>
                      <select
                        className="form-select"
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                      >
                        <option value="Hen">{t('chicken.hen')}</option>
                        <option value="Rooster">{t('chicken.rooster')}</option>
                        <option value="Chick">{t('chicken.chick')}</option>
                        <option value="Mixed">{t('chicken.mixed')}</option>
                      </select>
                    </div>
                    <div className="col-12 col-md-4">
                      <label className="form-label fw-bold">{t('chicken.health')}</label>
                      <select
                        className="form-select"
                        name="healthStatus"
                        value={formData.healthStatus}
                        onChange={handleInputChange}
                      >
                        <option value="Healthy">{t('chicken.healthy')}</option>
                        <option value="Sick">{t('chicken.sick')}</option>
                        <option value="Vaccinated">{t('chicken.vaccinated')}</option>
                        <option value="Quarantine">{t('chicken.quarantine')}</option>
                        <option value="Under Treatment">{t('chicken.underTreatment')}</option>
                      </select>
                    </div>
                  </div>

                  {/* ONLY show Supplier, Purchase Date, and Price when Brought from Outside */}
                  {formData.source === 'Brought from Outside' && (
                    <>
                      <div className="mb-3">
                        <label className="form-label fw-bold">{t('chicken.supplier')}</label>
                        <input
                          type="text"
                          className="form-control"
                          name="supplier"
                          placeholder={t('chicken.supplierPlaceholder')}
                          value={formData.supplier}
                          onChange={handleInputChange}
                        />
                      </div>

                      <div className="row g-3 mb-3">
                        <div className="col-12 col-md-6">
                          <label className="form-label fw-bold">{t('chicken.purchaseDate')}</label>
                          <input
                            type="date"
                            className="form-control"
                            name="purchaseDate"
                            required
                            value={formData.purchaseDate}
                            onChange={handleInputChange}
                          />
                        </div>
                        <div className="col-12 col-md-6">
                          <label className="form-label fw-bold">{t('chicken.pricePerUnit')}</label>
                          <input
                            type="number"
                            className="form-control"
                            name="price"
                            required
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={formData.price}
                            onChange={handleInputChange}
                          />
                        </div>
                      </div>
                    </>
                  )}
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

export default ChickenManagement;
