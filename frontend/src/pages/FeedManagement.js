import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './FeedManagement.css';

const FeedManagement = () => {
  const { t, i18n } = useTranslation();
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    feedName: '',
    feedType: 'Starter Feed',
    quantity: '',
    unit: 'Kg',
    price: '',
    supplier: '',
    date: new Date().toISOString().split('T')[0],
  });

  const [showModal, setShowModal] = useState(false);

  const translateFeedType = (type) => {
    const map = {
      'Starter Feed': t('feed.starterFeed'),
      'Grower Feed': t('feed.growerFeed'),
      'Layer Feed': t('feed.layerFeed'),
      'Broiler Feed': t('feed.broilerFeed'),
      'Finisher Feed': t('feed.finisherFeed'),
      Other: t('feed.other'),
    };
    return map[type] || type;
  };

  const translateUnit = (u) => {
    const map = {
      Kg: t('common.kg'),
      Bags: t('feed.bags'),
      Ton: t('feed.ton'),
      Grams: t('feed.grams'),
    };
    return map[u] || u;
  };

  useEffect(() => {
    fetchFeeds();
  }, []);

  const fetchFeeds = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/feed');
      setFeeds(data);
    } catch (err) {
      console.error('Error fetching feed inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Live auto calculation
  const calculatedTotalCost = (Number(formData.quantity) || 0) * (Number(formData.price) || 0);
  const formattedTotalCost = `₹${calculatedTotalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const openAddModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormData({
      feedName: '',
      feedType: 'Starter Feed',
      quantity: '',
      unit: 'Kg',
      price: '',
      supplier: '',
      date: new Date().toISOString().split('T')[0],
    });
    setShowModal(true);
  };

  const openEditModal = (feed) => {
    setIsEditing(true);
    setCurrentId(feed._id);
    setFormData({
      feedName: feed.feedName,
      feedType: feed.feedType,
      quantity: feed.quantity,
      unit: feed.unit,
      price: feed.price,
      supplier: feed.supplier,
      date: new Date(feed.date).toISOString().split('T')[0],
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await API.put(`/feed/${currentId}`, formData);
      } else {
        await API.post('/feed', formData);
      }
      setShowModal(false);
      fetchFeeds();
    } catch (err) {
      alert(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('feed.deleteConfirm'))) {
      try {
        await API.delete(`/feed/${id}`);
        fetchFeeds();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  const filteredFeeds = feeds.filter(
    (f) =>
      f.feedName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.feedType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.supplier.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalStockKg = feeds.reduce((acc, f) => {
    const q = Number(f.quantity) || 0;
    if (f.unit === 'Ton') return acc + q * 1000;
    if (f.unit === 'Bags') return acc + q * 50;
    if (f.unit === 'Grams') return acc + q / 1000;
    return acc + q;
  }, 0);

  const totalSpend = feeds.reduce((acc, f) => acc + (f.totalCost || (Number(f.quantity) * Number(f.price)) || 0), 0);

  return (
    <div className="feed-mgmt-container py-4">
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">🌾 {t('feed.title')}</h1>
            <p className="text-muted mb-0">{t('feed.subtitle')}</p>
          </div>
          <button className="btn btn-success-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('feed.add')}
          </button>
        </div>

        {/* Quick Stat Cards */}
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('feed.totalFeedStock')}</div>
                  <h3 className="fw-extrabold text-success mb-0">{Math.round(totalStockKg).toLocaleString()} {t('common.kg')}</h3>
                </div>
                <div className="fs-1">🌾</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('feed.totalFeedExpenses')}</div>
                  <h3 className="fw-extrabold text-danger mb-0">₹{totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className="fs-1">💸</div>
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
                placeholder={`🔍 ${t('feed.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('feed.totalRecords')}: {filteredFeeds.length}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2 text-muted">{t('feed.loading')}</p>
              </div>
            ) : filteredFeeds.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('feed.noRecords')}</h5>
                <p className="mb-0">{t('feed.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 feed-table">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('feed.feedName')}</th>
                      <th>{t('feed.categoryType')}</th>
                      <th>{t('common.quantity')}</th>
                      <th>{t('feed.pricePerUnitShort')}</th>
                      <th>{t('feed.totalCostExpense')}</th>
                      <th>{t('feed.supplierCol')}</th>
                      <th>{t('common.date')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFeeds.map((feed, index) => {
                      const cost = feed.totalCost || (feed.quantity * feed.price);
                      return (
                        <tr key={feed._id}>
                          <td className="fw-bold">{index + 1}</td>
                          <td className="fw-bold text-dark">{feed.feedName}</td>
                          <td>
                            <span className="badge bg-success-subtle text-success border px-3 py-2 fw-semibold">
                              {translateFeedType(feed.feedType)}
                            </span>
                          </td>
                          <td className="fw-bold">
                            {feed.quantity} {translateUnit(feed.unit)}
                          </td>
                          <td>₹{feed.price}</td>
                          <td>
                            <div className="fw-bold text-success">₹{Number(cost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                            <small className="text-danger fw-semibold" title={t('feed.syncedExpense')}>
                              💸 {t('feed.syncedExpense')}
                            </small>
                          </td>
                          <td className="text-muted">{feed.supplier}</td>
                          <td className="text-muted">
                            {new Date(feed.date).toLocaleDateString(i18n.language)}
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                                onClick={() => openEditModal(feed)}
                              >
                                ✏️ {t('common.edit')}
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                                onClick={() => handleDelete(feed._id)}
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
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `✏️ ${t('feed.editTitle')}` : `🌾 ${t('feed.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {/* Expense Notice */}
                  <div className="alert alert-warning border-warning d-flex align-items-center gap-2 mb-3 py-2">
                    <span className="fs-4">💡</span>
                    <div style={{ fontSize: '0.88rem' }}>
                      <strong>{t('feed.expenseBannerTitle')}</strong>{' '}
                      {t('feed.expenseBannerText', { amount: formattedTotalCost })}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('feed.feedName')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="feedName"
                      required
                      placeholder={t('feed.feedPlaceholder')}
                      value={formData.feedName}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('feed.feedType')}</label>
                      <select
                        className="form-select"
                        name="feedType"
                        value={formData.feedType}
                        onChange={handleInputChange}
                      >
                        <option value="Starter Feed">{t('feed.starterFeed')}</option>
                        <option value="Grower Feed">{t('feed.growerFeed')}</option>
                        <option value="Layer Feed">{t('feed.layerFeed')}</option>
                        <option value="Broiler Feed">{t('feed.broilerFeed')}</option>
                        <option value="Finisher Feed">{t('feed.finisherFeed')}</option>
                        <option value="Other">{t('feed.other')}</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('feed.unit')}</label>
                      <select
                        className="form-select"
                        name="unit"
                        value={formData.unit}
                        onChange={handleInputChange}
                      >
                        <option value="Kg">{t('common.kg')}</option>
                        <option value="Bags">{t('feed.bags')}</option>
                        <option value="Ton">{t('feed.ton')}</option>
                        <option value="Grams">{t('feed.grams')}</option>
                      </select>
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('common.quantity')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="quantity"
                        required
                        min="0"
                        placeholder={t('common.quantity')}
                        value={formData.quantity}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('feed.pricePerUnit')}</label>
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

                  {/* Auto Calculated Total Cost Display */}
                  <div className="alert alert-success d-flex justify-content-between align-items-center mb-3 py-2">
                    <span className="fw-bold">{t('feed.calcCost')}</span>
                    <span className="fs-5 fw-extrabold text-success">{formattedTotalCost}</span>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('feed.supplier')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="supplier"
                        required
                        placeholder={t('feed.supplierPlaceholder')}
                        value={formData.supplier}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('feed.purchaseDate')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="date"
                        required
                        value={formData.date}
                        onChange={handleInputChange}
                      />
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
                    {isEditing ? t('common.save') : t('feed.saveRecordExpense')}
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

export default FeedManagement;
