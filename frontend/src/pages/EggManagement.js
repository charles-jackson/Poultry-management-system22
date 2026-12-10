import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './EggManagement.css';

const EggManagement = () => {
  const { t, i18n } = useTranslation();
  const [eggs, setEggs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [formError, setFormError] = useState('');

  // Form state for Add / Edit
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    breed: '',
    productionDate: new Date().toISOString().split('T')[0],
    totalEggs: '',
    brokenEggs: '',
    pricePerEgg: '',
  });

  const [showModal, setShowModal] = useState(false);

  // Quick Sell Modal state
  const [showSellModal, setShowSellModal] = useState(false);
  const [sellEggBatch, setSellEggBatch] = useState(null);
  const [sellForm, setSellForm] = useState({
    customerName: '',
    quantity: '',
    price: '',
    date: new Date().toISOString().split('T')[0],
    amountPaid: '',
  });
  const [sellError, setSellError] = useState('');

  useEffect(() => {
    fetchEggs();
  }, []);

  const fetchEggs = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/eggs');
      setEggs(data);
    } catch (err) {
      console.error('Error fetching egg records:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };
      if (Number(updated.brokenEggs) > Number(updated.totalEggs) && updated.totalEggs !== '') {
        setFormError(`⚠️ ${t('egg.brokenGreaterError')}`);
      } else {
        setFormError('');
      }
      return updated;
    });
  };

  // Real-time automatic calculations for Add/Edit
  const total = Number(formData.totalEggs) || 0;
  const broken = Number(formData.brokenEggs) || 0;
  const calculatedGoodEggs = Math.max(0, total - broken);
  const price = Number(formData.pricePerEgg) || 0;
  const calculatedTotalAmount = calculatedGoodEggs * price;

  const openAddModal = () => {
    setIsEditing(false);
    setCurrentId(null);
    setFormError('');
    setFormData({
      breed: '',
      productionDate: new Date().toISOString().split('T')[0],
      totalEggs: '',
      brokenEggs: '',
      pricePerEgg: '',
    });
    setShowModal(true);
  };

  const openEditModal = (egg) => {
    setIsEditing(true);
    setCurrentId(egg._id);
    setFormError('');
    setFormData({
      breed: egg.breed,
      productionDate: new Date(egg.productionDate).toISOString().split('T')[0],
      totalEggs: egg.totalEggs,
      brokenEggs: egg.brokenEggs,
      pricePerEgg: egg.pricePerEgg,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (broken > total) {
      setFormError(`⚠️ ${t('egg.brokenGreaterError')}`);
      return;
    }
    try {
      if (isEditing) {
        await API.put(`/eggs/${currentId}`, formData);
      } else {
        await API.post('/eggs', formData);
      }
      setShowModal(false);
      fetchEggs();
    } catch (err) {
      setFormError(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('egg.deleteConfirm'))) {
      try {
        await API.delete(`/eggs/${id}`);
        fetchEggs();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  // Open Quick Sell Modal for a specific egg batch
  const openQuickSellModal = (egg) => {
    setSellEggBatch(egg);
    setSellError('');
    setSellForm({
      customerName: '',
      quantity: '',
      price: egg.pricePerEgg || '',
      date: new Date().toISOString().split('T')[0],
      amountPaid: '',
    });
    setShowSellModal(true);
  };

  const handleSellInputChange = (e) => {
    const { name, value } = e.target;
    setSellForm((prev) => ({ ...prev, [name]: value }));
  };

  // Calculations for Quick Sell
  const sellAvailable = sellEggBatch
    ? (sellEggBatch.balanceEggs !== undefined ? sellEggBatch.balanceEggs : Math.max(0, (sellEggBatch.goodEggs || 0) - (sellEggBatch.soldEggs || 0)))
    : 0;
  const sellQty = Number(sellForm.quantity) || 0;
  const sellUnitPrice = Number(sellForm.price) || 0;
  const sellTotal = sellQty * sellUnitPrice;
  const sellPaid = sellForm.amountPaid !== '' ? Number(sellForm.amountPaid) : sellTotal;
  const sellBalanceDue = Math.max(0, sellTotal - sellPaid);
  const sellRemainingStock = Math.max(0, sellAvailable - sellQty);

  const handleQuickSellSubmit = async (e) => {
    e.preventDefault();
    if (sellQty <= 0) {
      setSellError(`⚠️ ${t('egg.qtyZeroError')}`);
      return;
    }
    if (sellQty > sellAvailable) {
      setSellError(`⚠️ ${t('egg.cannotSellMoreError', { qty: sellQty, avail: sellAvailable })}`);
      return;
    }
    try {
      await API.post('/sales', {
        productType: 'Eggs',
        product: `Fresh Eggs (${sellEggBatch.breed})`,
        eggId: sellEggBatch._id,
        quantity: sellQty,
        price: sellUnitPrice,
        customerName: sellForm.customerName,
        date: sellForm.date,
        amountPaid: sellPaid,
      });
      setShowSellModal(false);
      fetchEggs();
      alert(`✅ ${t('egg.saleSuccessMsg', { qty: sellQty, rem: sellRemainingStock })}`);
    } catch (err) {
      setSellError(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const filteredEggs = eggs.filter((e) =>
    e.breed.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Totals for top stat cards
  const totalEggsHarvested = eggs.reduce((sum, e) => sum + (Number(e.totalEggs) || 0), 0);
  const totalBrokenEggs = eggs.reduce((sum, e) => sum + (Number(e.brokenEggs) || 0), 0);
  const totalGoodEggs = eggs.reduce((sum, e) => sum + (Number(e.goodEggs) || 0), 0);
  const totalSoldEggs = eggs.reduce((sum, e) => sum + (Number(e.soldEggs) || 0), 0);
  const totalAvailableEggBalance = eggs.reduce((sum, e) => {
    const bal = e.balanceEggs !== undefined ? e.balanceEggs : Math.max(0, (Number(e.goodEggs) || 0) - (Number(e.soldEggs) || 0));
    return sum + bal;
  }, 0);

  return (
    <div className="egg-mgmt-container py-4">
      <div className="container">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-success mb-1">🥚 {t('egg.title')}</h1>
            <p className="text-muted mb-0">{t('egg.subtitle')}</p>
          </div>
          <button className="btn btn-success-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('egg.add')}
          </button>
        </div>

        {/* Metrics Summary Cards */}
        <div className="row g-4 mb-4">
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="card stat-card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('egg.totalHarvested')}</div>
                  <h3 className="fw-extrabold text-dark mb-0">{totalEggsHarvested.toLocaleString()} {t('common.eggsUnit')}</h3>
                  <small className="text-muted">{totalGoodEggs.toLocaleString()} {t('egg.goodEggsCount')}</small>
                </div>
                <div className="fs-1 text-secondary">🥚</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="card stat-card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('egg.brokenEggs')}</div>
                  <h3 className="fw-extrabold text-danger mb-0">{totalBrokenEggs.toLocaleString()}</h3>
                  <small className="text-danger fw-semibold">{t('egg.damagedHarvest')}</small>
                </div>
                <div className="fs-1">💔</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="card stat-card border-0 shadow-sm rounded-4 p-3 bg-white h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('egg.totalSold')}</div>
                  <h3 className="fw-extrabold text-primary mb-0">{totalSoldEggs.toLocaleString()} {t('common.eggsUnit')}</h3>
                  <small className="text-primary fw-semibold">{t('egg.autoSyncedSales')}</small>
                </div>
                <div className="fs-1">💰</div>
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <div className="card stat-card border-0 shadow-sm rounded-4 p-3 bg-success-subtle border border-success h-100">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-success-emphasis fw-bold fs-7">{t('egg.stockBalance')}</div>
                  <h3 className="fw-extrabold text-success mb-0">{totalAvailableEggBalance.toLocaleString()} {t('common.eggsUnit')}</h3>
                  <small className="text-success fw-semibold">{t('egg.availableForSale')}</small>
                </div>
                <div className="fs-1">🧺</div>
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
                placeholder={`🔍 ${t('egg.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('egg.totalBatches')}: {filteredEggs.length}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2 text-muted">{t('egg.loading')}</p>
              </div>
            ) : filteredEggs.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('egg.noRecords')}</h5>
                <p className="mb-0">{t('egg.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 egg-table">
                  <thead className="table-success">
                    <tr>
                      <th>#</th>
                      <th>{t('common.breed')}</th>
                      <th>{t('egg.productionDate')}</th>
                      <th>{t('common.total')}</th>
                      <th>{t('egg.brokenShort')}</th>
                      <th>{t('egg.goodEggs')}</th>
                      <th>{t('egg.soldEggs')}</th>
                      <th>{t('egg.availableBalance')}</th>
                      <th>{t('egg.pricePerEggShort')}</th>
                      <th>{t('egg.totalValue')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEggs.map((egg, index) => {
                      const balance = egg.balanceEggs !== undefined ? egg.balanceEggs : Math.max(0, (egg.goodEggs || 0) - (egg.soldEggs || 0));
                      const isLowStock = balance === 0;
                      return (
                        <tr key={egg._id}>
                          <td className="fw-bold">{index + 1}</td>
                          <td className="fw-bold text-dark">{egg.breed}</td>
                          <td className="text-muted">
                            {new Date(egg.productionDate).toLocaleDateString(i18n.language)}
                          </td>
                          <td className="fw-bold">{egg.totalEggs}</td>
                          <td>
                            <span className="badge bg-danger-subtle text-danger border border-danger px-2 py-1">
                              {egg.brokenEggs}
                            </span>
                          </td>
                          <td>
                            <span className="badge bg-secondary-subtle text-dark border px-2 py-1 fw-bold">
                              {egg.goodEggs}
                            </span>
                          </td>
                          <td>
                            {(egg.soldEggs || 0) > 0 ? (
                              <span className="badge bg-primary-subtle text-primary border border-primary px-2 py-1">
                                🍳 {egg.soldEggs} {t('egg.soldLabel')}
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td>
                            {isLowStock ? (
                              <span className="badge bg-light text-muted border px-2 py-1">
                                {t('egg.inStockZero')}
                              </span>
                            ) : (
                              <span className="badge bg-success px-3 py-2 fw-bold">
                                🥚 {balance} {t('egg.inStockCount')}
                              </span>
                            )}
                          </td>
                          <td>₹{egg.pricePerEgg}</td>
                          <td className="fw-bold text-success">₹{egg.totalAmount.toFixed(2)}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-outline-success fw-bold hover-lift"
                                title={t('egg.sellTitle')}
                                onClick={() => openQuickSellModal(egg)}
                                disabled={balance <= 0}
                              >
                                🛒 {t('egg.sellBtn')}
                              </button>
                              <button
                                className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                                onClick={() => openEditModal(egg)}
                              >
                                ✏️ {t('common.edit')}
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                                onClick={() => handleDelete(egg._id)}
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
                  {isEditing ? `✏️ ${t('egg.editTitle')}` : `🥚 ${t('egg.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {formError && (
                    <div className="alert alert-danger fw-bold shadow-sm mb-3">{formError}</div>
                  )}

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('chicken.breed')}</label>
                      <input
                        type="text"
                        className="form-control"
                        name="breed"
                        required
                        placeholder={t('egg.breedPlaceholder')}
                        value={formData.breed}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.productionDate')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="productionDate"
                        required
                        value={formData.productionDate}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.totalEggs')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="totalEggs"
                        required
                        min="0"
                        placeholder={t('egg.totalEggs')}
                        value={formData.totalEggs}
                        onChange={handleInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.brokenEggs')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="brokenEggs"
                        required
                        min="0"
                        placeholder={t('egg.brokenEggs')}
                        value={formData.brokenEggs}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('egg.pricePerEgg')}</label>
                    <input
                      type="number"
                      className="form-control"
                      name="pricePerEgg"
                      required
                      min="0"
                      step="0.01"
                      placeholder="6.00"
                      value={formData.pricePerEgg}
                      onChange={handleInputChange}
                    />
                  </div>

                  {/* Real-time Calculation Card */}
                  <div className="card bg-success-subtle border-success rounded-3 p-3 mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="fw-bold text-dark">{t('egg.calcGoodEggs')}</span>
                      <span className="fw-bold text-success fs-6">{calculatedGoodEggs} {t('common.eggsUnit')}</span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="fw-bold text-dark">{t('egg.calcTotalValue')}</span>
                      <span className="fw-extrabold text-success fs-5">₹{calculatedTotalAmount.toFixed(2)}</span>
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
                  <button
                    type="submit"
                    className="btn btn-success fw-bold px-4"
                    disabled={!!formError}
                  >
                    {isEditing ? t('common.save') : t('common.saveRecord')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Quick Sell Modal */}
      {showSellModal && sellEggBatch && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow">
              <div className="modal-header bg-success text-white">
                <h5 className="modal-title fw-bold">
                  🛒 {t('egg.quickSellTitle')} ({sellEggBatch.breed})
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowSellModal(false)}
                ></button>
              </div>
              <form onSubmit={handleQuickSellSubmit}>
                <div className="modal-body p-4">
                  {sellError && (
                    <div className="alert alert-danger fw-bold shadow-sm mb-3">{sellError}</div>
                  )}

                  {/* Stock Notice */}
                  <div className="alert alert-success d-flex align-items-center gap-2 mb-3 py-2">
                    <span className="fs-4">🧺</span>
                    <div style={{ fontSize: '0.88rem' }}>
                      <strong>{t('egg.batchStockAvail')}</strong> <strong>{sellAvailable}</strong> {t('common.eggsUnit')}.
                      {sellQty > 0 && (
                        <div>{t('egg.remainingAfterSale')} <strong className="text-success">{sellRemainingStock}</strong> {t('common.eggsUnit')}</div>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('egg.customerName')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="customerName"
                      required
                      placeholder={t('egg.customerPlaceholder')}
                      value={sellForm.customerName}
                      onChange={handleSellInputChange}
                    />
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.qtyToSell')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="quantity"
                        required
                        min="1"
                        max={sellAvailable}
                        placeholder={`${t('egg.maxLabel')} ${sellAvailable}`}
                        value={sellForm.quantity}
                        onChange={handleSellInputChange}
                      />
                      {sellQty > sellAvailable && (
                        <small className="text-danger fw-bold">{t('egg.exceedsStock', { avail: sellAvailable })}</small>
                      )}
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.pricePerEgg')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="price"
                        required
                        min="0"
                        step="0.01"
                        value={sellForm.price}
                        onChange={handleSellInputChange}
                      />
                    </div>
                  </div>

                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.saleDate')}</label>
                      <input
                        type="date"
                        className="form-control"
                        name="date"
                        required
                        value={sellForm.date}
                        onChange={handleSellInputChange}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('egg.amountPaid')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="amountPaid"
                        min="0"
                        step="0.01"
                        placeholder={sellTotal.toFixed(2)}
                        value={sellForm.amountPaid}
                        onChange={handleSellInputChange}
                      />
                    </div>
                  </div>

                  {/* Summary Card */}
                  <div className="card bg-light border-0 rounded-3 p-3 text-end">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted fs-7">{t('egg.totalInvoice')}</span>
                      <span className="fw-bold text-success fs-5">₹{sellTotal.toFixed(2)}</span>
                    </div>
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-muted fs-7">{t('egg.paymentStatus')}</span>
                      <span className="fw-semibold">
                        {sellBalanceDue > 0 ? (
                          <span className="text-danger">⚠️ {t('egg.balanceDue')} ₹{sellBalanceDue.toFixed(2)}</span>
                        ) : (
                          <span className="text-success">✅ {t('egg.paidFull')}</span>
                        )}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted fs-7">{t('egg.batchRemaining')}</span>
                      <span className="fw-bold text-success fs-6">{sellRemainingStock} {t('common.eggsUnit')}</span>
                    </div>
                  </div>
                </div>

                <div className="modal-footer bg-light rounded-bottom-4">
                  <button
                    type="button"
                    className="btn btn-secondary fw-bold"
                    onClick={() => setShowSellModal(false)}
                  >
                    {t('common.cancel')}
                  </button>
                  <button
                    type="submit"
                    className="btn btn-success fw-bold px-4"
                    disabled={sellQty <= 0 || sellQty > sellAvailable}
                  >
                    {t('egg.confirmSaleDeduct')}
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

export default EggManagement;
