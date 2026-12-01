import React, { useState, useRef } from 'react';
import {
  PRODUCT_GRID_CONFIGS,
  DEFAULT_GRID_VIEW,
  EMPTY_PRODUCT_FORM,
  validateProductForm,
  formatIndianCurrency,
  SAREE_CATEGORIES,
  generateNextCategoryProductId
} from '../data/products';
import { apiFetch, uploadImageFile, resolveUploadImageUrl } from '../utils/api';

const PRODUCT_SAREE_CATEGORIES = SAREE_CATEGORIES.filter((cat) => cat.id !== 'all');

/**
 * Products Management Component
 * Dedicated module for viewing, filtering grids, creating, and editing saree products.
 * Supports image URLs and direct file uploads from the user's system.
 */
const Products = ({
  productsList = [],
  setProductsList,
  setNotification
}) => {
  // Grid layout selection state
  const [selectedGrid, setSelectedGrid] = useState(DEFAULT_GRID_VIEW);

  // Modal dialog states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formMode, setFormMode] = useState('add'); // 'add' | 'edit'
  const [editingOriginalId, setEditingOriginalId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_PRODUCT_FORM);
  const [formErrors, setFormErrors] = useState({});

  // File input refs for uploading from system & modal scroll ref
  const firstImageFileRef = useRef(null);
  const hoverImageFileRef = useRef(null);
  const modalFormRef = useRef(null);

  // Open modal in Add mode
  const handleOpenAdd = () => {
    setFormData(EMPTY_PRODUCT_FORM);
    setFormErrors({});
    setFormMode('add');
    setEditingOriginalId(null);
    setIsModalOpen(true);
  };

  // Open modal in Edit mode
  const handleOpenEdit = (product) => {
    setFormData({
      productId: product.productId || '',
      name: product.name || '',
      category: product.category || product.categoryId || '',
      description: product.description || '',
      firstImageUrl: product.firstImageUrl || '',
      hoverImageUrl: product.hoverImageUrl || '',
      cost: product.cost !== undefined ? String(product.cost) : ''
    });
    setFormErrors({});
    setFormMode('edit');
    setEditingOriginalId(product.productId);
    setIsModalOpen(true);
  };

  // Close modal and reset
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setFormData(EMPTY_PRODUCT_FORM);
    setFormErrors({});
    setEditingOriginalId(null);
    if (firstImageFileRef.current) firstImageFileRef.current.value = '';
    if (hoverImageFileRef.current) hoverImageFileRef.current.value = '';
  };

  // Handle standard text / textarea / number inputs & auto-generate Product ID on category change
  const handleInputChange = (e) => {
    const { name, value } = e.target;

    if (name === 'category') {
      const localNextId = value ? generateNextCategoryProductId(value, productsList) : '';
      const shouldAutoFillId = formMode === 'add' || !formData.productId;

      setFormData((prev) => ({
        ...prev,
        category: value,
        productId: shouldAutoFillId ? localNextId : prev.productId
      }));
      setFormErrors((prev) => ({
        ...prev,
        category: undefined,
        ...(shouldAutoFillId ? { productId: undefined } : {})
      }));

      if (value && shouldAutoFillId) {
        apiFetch(`/api/admin/products/next-id?category=${encodeURIComponent(value)}`, { method: 'GET' })
          .then((res) => (res.ok ? res.json() : null))
          .then((result) => {
            const serverNextId = result?.data?.nextProductId;
            if (serverNextId) {
              setFormData((prev) => (prev.category === value ? { ...prev, productId: serverNextId } : prev));
            }
          })
          .catch(() => {
            // Keep locally generated ID if offline/unreachable
          });
      }
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const [uploadingField, setUploadingField] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle file uploads directly to backend /api/admin/uploads
  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingField(fieldName);
      const url = await uploadImageFile(file);
      setFormData((prev) => ({
        ...prev,
        [fieldName]: url
      }));
      if (formErrors[fieldName]) {
        setFormErrors((prev) => ({ ...prev, [fieldName]: undefined }));
      }
    } catch (err) {
      setFormErrors((prev) => ({
        ...prev,
        [fieldName]: err.message || 'Image upload failed.'
      }));
    } finally {
      setUploadingField(null);
    }
  };

  // Clear chosen image
  const handleClearImage = (fieldName, ref) => {
    setFormData((prev) => ({ ...prev, [fieldName]: '' }));
    if (ref && ref.current) {
      ref.current.value = '';
    }
  };

  // Handle form submission (validation, create, update via backend API)
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateProductForm(formData);
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      if (modalFormRef.current) {
        modalFormRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const formattedProduct = {
      productId: formData.productId.trim(),
      name: formData.name.trim(),
      category: formData.category ? formData.category.trim() : '',
      description: formData.description.trim(),
      firstImageUrl: formData.firstImageUrl.trim(),
      hoverImageUrl: formData.hoverImageUrl.trim(),
      cost: Number(formData.cost)
    };

    setIsSubmitting(true);
    try {
      const isEdit = formMode === 'edit';
      const catSlug = encodeURIComponent(formattedProduct.category);
      const endpoint = isEdit
        ? `/api/admin/products/category/${catSlug}/${encodeURIComponent(editingOriginalId)}`
        : `/api/admin/products/category/${catSlug}`;
      const method = isEdit ? 'PUT' : 'POST';

      const response = await apiFetch(endpoint, {
        method,
        body: JSON.stringify(formattedProduct)
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (result.errors && typeof result.errors === 'object') {
          setFormErrors(result.errors);
        } else {
          setFormErrors({
            general:
              result.message ||
              (response.status === 404
                ? 'Backend endpoint not found (HTTP 404). Please restart your local Spring Boot server so it loads the latest backend changes.'
                : `Failed to save product (HTTP ${response.status}).`)
          });
        }
        if (modalFormRef.current) {
          modalFormRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }

      const savedProduct = result.data || formattedProduct;

      if (isEdit) {
        setProductsList((prev) =>
          prev.map((item) =>
            item.productId === editingOriginalId ? savedProduct : item
          )
        );

        if (setNotification) {
          setNotification({
            type: 'success',
            text: `Product "${savedProduct.name}" updated successfully.`
          });
        }
      } else {
        setProductsList((prev) => [savedProduct, ...prev]);

        if (setNotification) {
          setNotification({
            type: 'success',
            text: `Product "${savedProduct.name}" added to catalog.`
          });
        }
      }

      handleCloseModal();
    } catch (err) {
      setFormErrors({ general: err.message || 'An unexpected error occurred while saving product.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete product with confirmation via backend API
  const handleDeleteProduct = async (productId, productName, category = '') => {
    const isConfirmed = window.confirm(
      `Are you sure you want to delete "${productName}" (ID: ${productId}) from the catalog?`
    );
    if (!isConfirmed) return;

    try {
      const deleteUrl = category
        ? `/api/admin/products/category/${encodeURIComponent(category)}/${encodeURIComponent(productId)}`
        : `/api/admin/products/${encodeURIComponent(productId)}`;
      const response = await apiFetch(deleteUrl, {
        method: 'DELETE'
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        if (setNotification) {
          setNotification({
            type: 'error',
            text: result.message || `Failed to delete "${productName}".`
          });
        }
        return;
      }

      setProductsList((prev) => prev.filter((item) => item.productId !== productId));
      if (setNotification) {
        setNotification({
          type: 'success',
          text: `Product "${productName}" was removed from the catalog.`
        });
      }
    } catch (err) {
      if (setNotification) {
        setNotification({
          type: 'error',
          text: err.message || `Failed to delete product "${productName}".`
        });
      }
    }
  };

  return (
    <section className="admin-products-section" aria-label="Products Management">
      {/* 1. Header Action Bar */}
      <div className="admin-products-header-bar">
        <div className="admin-products-title-group">
          <h2 className="admin-products-title">Products</h2>
          {productsList.length > 0 && (
            <span className="admin-products-count-badge">
              {productsList.length} {productsList.length === 1 ? 'Item' : 'Items'}
            </span>
          )}
        </div>

        <div className="admin-products-actions-group">
          {/* Compact Grid View Switcher Controls */}
          <div className="admin-grid-control" role="group" aria-label="Product grid layout">
            {PRODUCT_GRID_CONFIGS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`admin-grid-btn ${selectedGrid === opt.id ? 'active' : ''}`}
                onClick={() => setSelectedGrid(opt.id)}
                aria-pressed={selectedGrid === opt.id}
                title={`Switch to ${opt.label} view`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* + Add Product Button */}
          <button
            type="button"
            className="admin-btn-wine admin-btn-add-product"
            onClick={handleOpenAdd}
          >
            <span>＋</span> Add Product
          </button>
        </div>
      </div>

      {/* 2. Products Display (Empty State / 1x1 Table View / 2x2, 4x4, 6x6 Grid Views) */}
      {productsList.length === 0 ? (
        <div className="admin-products-empty-state">
          <div className="admin-products-empty-icon">
            <svg
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
          <h3 className="admin-products-empty-title">No Products in Catalog</h3>
          <p className="admin-products-empty-desc">
            There are currently no products configured in the showroom catalog. Click below to add your first saree.
          </p>
          <button
            type="button"
            className="admin-btn-wine"
            onClick={handleOpenAdd}
          >
            <span>＋</span> Add Product
          </button>
        </div>
      ) : selectedGrid === '1x1' ? (
        /* =========================================================
           1 × 1 TABLE VIEW FORMAT
           ========================================================= */
        <div className="admin-products-table-card">
          <div className="admin-products-table-responsive">
            <table className="admin-products-table">
              <thead>
                <tr>
                  <th style={{ width: '70px' }}>Image</th>
                  <th>Product ID</th>
                  <th>Product Name</th>
                  <th>Description</th>
                  <th>Cost</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {productsList.map((product) => (
                  <tr key={product.productId}>
                    {/* First & Hover Image Cell */}
                    <td>
                      <div className="admin-table-img-cell" title={`${product.name} (Hover for alternate view)`}>
                        <img
                          src={resolveUploadImageUrl(product.firstImageUrl)}
                          alt={product.name}
                          className="admin-table-img"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        {product.hoverImageUrl && (
                          <img
                            src={resolveUploadImageUrl(product.hoverImageUrl)}
                            alt={`${product.name} alternate view`}
                            className="admin-table-img admin-table-img-hover"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        )}
                      </div>
                    </td>

                    {/* Product ID */}
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span className="admin-product-id-badge">
                        {product.productId}
                      </span>
                    </td>

                    {/* Name of Product */}
                    <td>
                      <strong className="admin-table-name">{product.name}</strong>
                      {product.category && (
                        <div style={{ marginTop: '0.25rem' }}>
                          <span style={{
                            fontSize: '0.72rem',
                            fontWeight: 600,
                            padding: '0.12rem 0.45rem',
                            borderRadius: '4px',
                            background: '#fdf4ea',
                            color: '#9a611a',
                            border: '1px solid #fed7aa',
                            display: 'inline-block'
                          }}>
                            {PRODUCT_SAREE_CATEGORIES.find((c) => c.id === product.category)?.name || product.category}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Description */}
                    <td>
                      <div className="admin-table-desc" title={product.description || 'No description provided'}>
                        {product.description || '—'}
                      </div>
                    </td>

                    {/* Cost */}
                    <td>
                      <span className="admin-table-cost">
                        {formatIndianCurrency(product.cost)}
                      </span>
                    </td>

                    {/* Actions: Edit and Delete */}
                    <td style={{ textAlign: 'right' }}>
                      <div className="admin-table-actions" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="admin-product-edit-btn"
                          onClick={() => handleOpenEdit(product)}
                          aria-label={`Edit ${product.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-product-delete-btn"
                          onClick={() => handleDeleteProduct(product.productId, product.name, product.category)}
                          aria-label={`Delete ${product.name}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* =========================================================
           GRID CARD VIEWS (2x2, 4x4, 6x6)
           ========================================================= */
        <div className={`admin-products-grid admin-products-grid-${selectedGrid}`}>
          {productsList.map((product) => (
            <article key={product.productId} className="admin-product-card">
              {/* Product Image Container with Subtle Hover Crossfade */}
              <div className="admin-product-img-container">
                <img
                  src={resolveUploadImageUrl(product.firstImageUrl)}
                  alt={product.name}
                  className="admin-product-img admin-product-img-primary"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement?.classList.add('has-fallback');
                  }}
                />
                {product.hoverImageUrl && (
                  <img
                    src={resolveUploadImageUrl(product.hoverImageUrl)}
                    alt={`${product.name} alternate view`}
                    className="admin-product-img admin-product-img-hover"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <div className="admin-product-img-fallback" aria-hidden="true">
                  <span>Sridevi Sarees</span>
                </div>
              </div>

              {/* Product Card Body */}
              <div className="admin-product-body">
                <div className="admin-product-meta-row">
                  <span className="admin-product-id-badge" title={`Product ID: ${product.productId}`}>
                    ID: {product.productId}
                  </span>
                  <span className="admin-product-cost">
                    {formatIndianCurrency(product.cost)}
                  </span>
                </div>

                {product.category && (
                  <div style={{ marginTop: '0.35rem' }}>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      padding: '0.12rem 0.4rem',
                      borderRadius: '4px',
                      background: '#fdf4ea',
                      color: '#9a611a',
                      border: '1px solid #fed7aa',
                      display: 'inline-block'
                    }}>
                      {PRODUCT_SAREE_CATEGORIES.find((c) => c.id === product.category)?.name || product.category}
                    </span>
                  </div>
                )}

                <h3 className="admin-product-name" title={product.name}>
                  {product.name}
                </h3>

                {product.description && (
                  <p className="admin-product-desc" title={product.description}>
                    {product.description}
                  </p>
                )}

                <div className="admin-product-footer">
                  <button
                    type="button"
                    className="admin-product-edit-btn"
                    onClick={() => handleOpenEdit(product)}
                    aria-label={`Edit ${product.name}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-product-delete-btn"
                    onClick={() => handleDeleteProduct(product.productId, product.name, product.category)}
                    aria-label={`Delete ${product.name}`}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* 3. Add / Edit Product Modal */}
      {isModalOpen && (
        <div
          className="admin-modal-overlay"
          onClick={handleCloseModal}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
          >
            <div className="admin-modal-header">
              <h3 id="product-modal-title" className="admin-modal-title">
                {formMode === 'edit' ? 'Edit Product' : 'Add Product'}
              </h3>
              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={handleCloseModal}
                aria-label="Close form"
              >
                ✕
              </button>
            </div>

            <form ref={modalFormRef} onSubmit={handleSubmit} className="admin-modal-form" noValidate>
              {formErrors.general && (
                <div className="admin-form-error-banner" style={{ padding: '0.65rem', marginBottom: '0.9rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.85rem' }}>
                  {formErrors.general}
                </div>
              )}
              {/* Field 1: Saree Category (auto-generates Product ID on selection) */}
              <div className="admin-form-group">
                <label htmlFor="modal-product-category" className="admin-form-label">
                  <span>
                    Saree Category <span className="admin-form-label-required">*</span>
                  </span>
                </label>
                <select
                  id="modal-product-category"
                  name="category"
                  className={`admin-form-input admin-form-select ${formErrors.category ? 'input-error' : ''}`}
                  value={formData.category || ''}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select Saree Category</option>
                  {PRODUCT_SAREE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.telugu})
                    </option>
                  ))}
                </select>
                {formErrors.category && (
                  <span className="admin-form-error-msg">{formErrors.category}</span>
                )}
              </div>

              {/* Field 2: Product ID (Auto-generated from Saree Category, e.g. dola-01) */}
              <div className="admin-form-group">
                <label htmlFor="modal-product-id" className="admin-form-label">
                  <span>
                    Product ID <span className="admin-form-label-required">*</span>
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 500, color: 'var(--admin-text-subtle)' }}>
                    Auto-generated from category
                  </span>
                </label>
                <input
                  id="modal-product-id"
                  name="productId"
                  type="text"
                  className={`admin-form-input ${formErrors.productId ? 'input-error' : ''}`}
                  placeholder="Select category to auto-generate (e.g. dola-01)"
                  value={formData.productId}
                  onChange={handleInputChange}
                  required
                />
                {formErrors.productId && (
                  <span className="admin-form-error-msg">{formErrors.productId}</span>
                )}
              </div>

              {/* Field 3: Name of the Product */}
              <div className="admin-form-group">
                <label htmlFor="modal-product-name" className="admin-form-label">
                  <span>
                    Name of the Product <span className="admin-form-label-required">*</span>
                  </span>
                </label>
                <input
                  id="modal-product-name"
                  name="name"
                  type="text"
                  className={`admin-form-input ${formErrors.name ? 'input-error' : ''}`}
                  placeholder="e.g. Pure Royal Dola Zari Silk Saree"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                />
                {formErrors.name && (
                  <span className="admin-form-error-msg">{formErrors.name}</span>
                )}
              </div>

              {/* Field 3: Description */}
              <div className="admin-form-group">
                <label htmlFor="modal-product-desc" className="admin-form-label">
                  <span>Description</span>
                </label>
                <textarea
                  id="modal-product-desc"
                  name="description"
                  rows="3"
                  className="admin-form-textarea"
                  placeholder="Enter saree weave details, silk grade, border and pallu design..."
                  value={formData.description}
                  onChange={handleInputChange}
                />
              </div>

              {/* Fields 4 & 5: Side-by-side Image URLs with System File Uploading */}
              <div className="admin-form-row-2 admin-images-row">
                {/* First Image Field */}
                <div className="admin-form-group">
                  <label htmlFor="modal-product-first-img" className="admin-form-label">
                    <span>
                      First Image URL <span className="admin-form-label-required">*</span>
                    </span>
                  </label>

                  <div className="admin-image-input-container">
                    <input
                      id="modal-product-first-img"
                      name="firstImageUrl"
                      type="text"
                      className={`admin-form-input ${formErrors.firstImageUrl ? 'input-error' : ''}`}
                      placeholder="Paste image URL or upload from system"
                      value={formData.firstImageUrl}
                      onChange={handleInputChange}
                      required
                    />

                    <label className="admin-upload-btn-label" title="Upload image from computer">
                      <input
                        ref={firstImageFileRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="admin-hidden-file-input"
                        onChange={(e) => handleFileUpload(e, 'firstImageUrl')}
                      />
                      <span className="admin-upload-btn">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        {uploadingField === 'firstImageUrl' ? 'Uploading...' : 'Upload'}
                      </span>
                    </label>
                  </div>

                  {formData.firstImageUrl && (
                    <div className="admin-image-preview-chip">
                      <img
                        src={resolveUploadImageUrl(formData.firstImageUrl)}
                        alt="First preview"
                        className="admin-image-preview-thumb"
                      />
                      <span className="admin-image-preview-text">
                        {formData.firstImageUrl.startsWith('data:') ? 'Uploaded from system' : formData.firstImageUrl}
                      </span>
                      <button
                        type="button"
                        className="admin-image-remove-btn"
                        onClick={() => handleClearImage('firstImageUrl', firstImageFileRef)}
                        title="Remove image"
                        aria-label="Remove first image"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {formErrors.firstImageUrl && (
                    <span className="admin-form-error-msg">{formErrors.firstImageUrl}</span>
                  )}
                </div>

                {/* Hover Image Field */}
                <div className="admin-form-group">
                  <label htmlFor="modal-product-hover-img" className="admin-form-label">
                    <span>Hover Image URL</span>
                  </label>

                  <div className="admin-image-input-container">
                    <input
                      id="modal-product-hover-img"
                      name="hoverImageUrl"
                      type="text"
                      className="admin-form-input"
                      placeholder="Paste image URL or upload from system"
                      value={formData.hoverImageUrl}
                      onChange={handleInputChange}
                    />

                    <label className="admin-upload-btn-label" title="Upload hover image from computer">
                      <input
                        ref={hoverImageFileRef}
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                        className="admin-hidden-file-input"
                        onChange={(e) => handleFileUpload(e, 'hoverImageUrl')}
                      />
                      <span className="admin-upload-btn">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        {uploadingField === 'hoverImageUrl' ? 'Uploading...' : 'Upload'}
                      </span>
                    </label>
                  </div>

                  {formData.hoverImageUrl && (
                    <div className="admin-image-preview-chip">
                      <img
                        src={resolveUploadImageUrl(formData.hoverImageUrl)}
                        alt="Hover preview"
                        className="admin-image-preview-thumb"
                      />
                      <span className="admin-image-preview-text">
                        {formData.hoverImageUrl.startsWith('data:') ? 'Uploaded from system' : formData.hoverImageUrl}
                      </span>
                      <button
                        type="button"
                        className="admin-image-remove-btn"
                        onClick={() => handleClearImage('hoverImageUrl', hoverImageFileRef)}
                        title="Remove hover image"
                        aria-label="Remove hover image"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {formErrors.hoverImageUrl && (
                    <span className="admin-form-error-msg">{formErrors.hoverImageUrl}</span>
                  )}
                </div>
              </div>

              {/* Field 6: Cost */}
              <div className="admin-form-group">
                <label htmlFor="modal-product-cost" className="admin-form-label">
                  <span>
                    Cost (₹) <span className="admin-form-label-required">*</span>
                  </span>
                </label>
                <input
                  id="modal-product-cost"
                  name="cost"
                  type="number"
                  min="0"
                  step="1"
                  className={`admin-form-input ${formErrors.cost ? 'input-error' : ''}`}
                  placeholder="e.g. 18500"
                  value={formData.cost}
                  onChange={handleInputChange}
                  required
                />
                {formErrors.cost && (
                  <span className="admin-form-error-msg">{formErrors.cost}</span>
                )}
              </div>

              {formErrors.general && (
                <div className="admin-form-error-banner" style={{ padding: '0.65rem', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', color: '#b91c1c', fontSize: '0.85rem' }}>
                  {formErrors.general}
                </div>
              )}

              {/* Action Buttons */}
              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={handleCloseModal}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn-wine" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : formMode === 'edit' ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default Products;
