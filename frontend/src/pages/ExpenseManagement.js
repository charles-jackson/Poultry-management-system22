import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import API from '../services/api';
import './ExpenseManagement.css';

const ExpenseManagement = () => {
  const { t, i18n } = useTranslation();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Form state
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    category: 'Chicken Purchase',
    description: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    remarks: '',
  });

  const [showModal, setShowModal] = useState(false);

  const translateCategory = (cat) => {
    const map = {
      'Chicken Purchase': t('expense.chickenPurchase'),
      'Feed Purchase': t('expense.feedPurchase'),
      'Vaccination & Medicine': t('expense.vaccination'),
      'Utilities & Water': t('expense.utilities'),
      Salaries: t('expense.salaries'),
      'Equipment & Maintenance': t('expense.equipment'),
      'Transport & Fuel': t('expense.transport'),
      Other: t('expense.other'),
    };
    return map[cat] || cat;
  };

  const normalizeRupees = (text) => (text ? String(text).replace(/\$(\d)/g, '₹$1') : '');

  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/expenses');
      setExpenses(data);
    } catch (err) {
      console.error('Error fetching expenses:', err);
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
      category: 'Chicken Purchase',
      description: '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      remarks: '',
    });
    setShowModal(true);
  };

  const openEditModal = (ex) => {
    setIsEditing(true);
    setCurrentId(ex._id);
    setFormData({
      category: ex.category,
      description: ex.description,
      amount: ex.amount,
      date: new Date(ex.date).toISOString().split('T')[0],
      remarks: normalizeRupees(ex.remarks || ''),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await API.put(`/expenses/${currentId}`, formData);
      } else {
        await API.post('/expenses', formData);
      }
      setShowModal(false);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || t('common.opFailed'));
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm(t('expense.deleteConfirm'))) {
      try {
        await API.delete(`/expenses/${id}`);
        fetchExpenses();
      } catch (err) {
        alert(err.response?.data?.message || t('common.deleteFailed'));
      }
    }
  };

  const filteredExpenses = expenses.filter(
    (ex) =>
      ex.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ex.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ex.remarks && ex.remarks.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalExpense = expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  return (
    <div className="expense-container py-4">
      <div className="container">
        {/* Header Section */}
        <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
          <div>
            <h1 className="fw-bold text-danger mb-1">💸 {t('expense.title')}</h1>
            <p className="text-muted mb-0">{t('expense.subtitle')}</p>
          </div>
          <button className="btn btn-danger-glow fw-bold px-4 py-2" onClick={openAddModal}>
            ➕ {t('expense.add')}
          </button>
        </div>

        {/* Expense Summary Metric Card */}
        <div className="row g-4 mb-4">
          <div className="col-12 col-md-6 col-lg-4">
            <div className="card stat-card border-0 shadow-sm rounded-4 p-3 bg-white">
              <div className="d-flex align-items-center justify-content-between">
                <div>
                  <div className="text-muted fw-semibold fs-7">{t('expense.totalExpenses')}</div>
                  <h3 className="fw-extrabold text-danger mb-0">₹{totalExpense.toLocaleString(undefined, { minimumFractionDigits: 2 })}</h3>
                </div>
                <div className="fs-1 text-danger">🧾</div>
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
                className="form-control rounded-3 border-danger-subtle"
                placeholder={`🔍 ${t('expense.searchPlaceholder')}`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-6 text-md-end text-muted fw-semibold">
              {t('expense.totalRecords')}: {filteredExpenses.length}
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="card shadow-sm border-0 rounded-4 overflow-hidden">
          <div className="card-body p-0">
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-danger" role="status"></div>
                <p className="mt-2 text-muted">{t('expense.loading')}</p>
              </div>
            ) : filteredExpenses.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <h5>{t('expense.noRecords')}</h5>
                <p className="mb-0">{t('expense.noRecordsHint')}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0 expense-table">
                  <thead className="table-danger">
                    <tr>
                      <th>#</th>
                      <th>{t('expense.category')}</th>
                      <th>{t('common.description')}</th>
                      <th>{t('common.amount')}</th>
                      <th>{t('common.date')}</th>
                      <th>{t('common.remarks')}</th>
                      <th>{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.map((ex, index) => {
                      const isChicken = ex.category === 'Chicken Purchase';
                      return (
                        <tr key={ex._id}>
                          <td className="fw-bold">{index + 1}</td>
                          <td>
                            <span
                              className={`badge px-3 py-2 fw-bold ${
                                isChicken
                                  ? 'bg-warning text-dark border border-warning'
                                  : 'bg-danger-subtle text-danger border border-danger'
                              }`}
                            >
                              {isChicken ? `🐔 ${t('expense.chickenPurchase')}` : translateCategory(ex.category)}
                            </span>
                          </td>
                          <td className="fw-semibold text-dark">{normalizeRupees(ex.description)}</td>
                          <td className="fw-extrabold text-danger">₹{Number(ex.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="text-muted">
                            {new Date(ex.date).toLocaleDateString(i18n.language)}
                          </td>
                          <td className="text-muted">{normalizeRupees(ex.remarks) || '—'}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <button
                                className="btn btn-sm btn-outline-primary fw-bold hover-lift"
                                onClick={() => openEditModal(ex)}
                              >
                                ✏️ {t('common.edit')}
                              </button>
                              <button
                                className="btn btn-sm btn-outline-danger fw-bold hover-lift"
                                onClick={() => handleDelete(ex._id)}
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
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title fw-bold">
                  {isEditing ? `✏️ ${t('expense.editTitle')}` : `💸 ${t('expense.addTitle')}`}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  <div className="row g-3 mb-3">
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('expense.expenseCategory')}</label>
                      <select
                        className="form-select"
                        name="category"
                        value={formData.category}
                        onChange={handleInputChange}
                      >
                        <option value="Chicken Purchase">🐔 {t('expense.chickenPurchase')}</option>
                        <option value="Feed Purchase">{t('expense.feedPurchase')}</option>
                        <option value="Vaccination & Medicine">{t('expense.vaccination')}</option>
                        <option value="Utilities & Water">{t('expense.utilities')}</option>
                        <option value="Salaries">{t('expense.salaries')}</option>
                        <option value="Equipment & Maintenance">{t('expense.equipment')}</option>
                        <option value="Transport & Fuel">{t('expense.transport')}</option>
                        <option value="Other">{t('expense.other')}</option>
                      </select>
                    </div>
                    <div className="col-6">
                      <label className="form-label fw-bold">{t('expense.amountRupees')}</label>
                      <input
                        type="number"
                        className="form-control"
                        name="amount"
                        required
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={formData.amount}
                        onChange={handleInputChange}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('common.description')}</label>
                    <input
                      type="text"
                      className="form-control"
                      name="description"
                      required
                      placeholder={t('expense.descPlaceholder')}
                      value={formData.description}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('common.date')}</label>
                    <input
                      type="date"
                      className="form-control"
                      name="date"
                      required
                      value={formData.date}
                      onChange={handleInputChange}
                    />
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('expense.remarksLabel')}</label>
                    <textarea
                      className="form-control"
                      name="remarks"
                      rows="2"
                      placeholder={t('expense.remarksPlaceholder')}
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
                  <button type="submit" className="btn btn-danger fw-bold px-4">
                    {isEditing ? t('common.save') : t('expense.recordExpense')}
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

export default ExpenseManagement;
