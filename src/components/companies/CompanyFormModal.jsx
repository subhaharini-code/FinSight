import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import { Modal } from '../common/Modal.jsx';
import { ActionButton } from '../common/MotionPrimitives.jsx';
import { INDUSTRY_OPTIONS, validateCompanyForm } from '../../utils/financialMetrics.js';

const EMPTY_FORM = {
  name: '',
  industry: INDUSTRY_OPTIONS[0],
  description: '',
  location: '',
  incorporationYear: '',
  website: '',
  ticker: '',
};

export function CompanyFormModal({ open, onClose, initialCompany = null, onSubmit }) {
  const isEditing = Boolean(initialCompany);
  const [values, setValues] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (initialCompany) {
      setValues({
        name: initialCompany.name || '',
        industry: initialCompany.industry || initialCompany.sector || INDUSTRY_OPTIONS[0],
        description: initialCompany.description || '',
        location: initialCompany.location || initialCompany.headquarters || '',
        incorporationYear: initialCompany.incorporationYear ?? '',
        website: initialCompany.website || '',
        ticker: initialCompany.ticker || '',
      });
    } else {
      setValues(EMPTY_FORM);
    }
    setErrors({});
  }, [open, initialCompany]);

  const handleChange = (field, val) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateCompanyForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSubmit?.(values);
    onClose?.();
  };

  const inputClass = (field) =>
    `w-full rounded-xl border bg-ivory-50 px-3.5 py-2.5 text-sm text-espresso placeholder:text-taupe-light focus:outline-none focus:ring-2 transition-all ${
      errors[field]
        ? 'border-terracotta focus:border-terracotta focus:ring-terracotta-border/60'
        : 'border-sand focus:border-copper-400 focus:ring-copper-200/60'
    }`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Company Profile' : 'Add New Company'}
      subtitle={
        isEditing
          ? 'Update corporate metadata stored in your local FinSight workspace.'
          : 'Create a new corporate entity. You can enter annual financial data immediately after.'
      }
      icon={Building2}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Company Name <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., Meridian Precision Corp."
              className={inputClass('name')}
            />
            {errors.name && <p className="mt-1 text-xs font-medium text-terracotta">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Ticker / Code
            </label>
            <input
              type="text"
              value={values.ticker}
              maxLength={6}
              onChange={(e) => handleChange('ticker', e.target.value.toUpperCase())}
              placeholder="Auto"
              className={inputClass('ticker')}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Industry <span className="text-terracotta">*</span>
            </label>
            <select
              value={values.industry}
              onChange={(e) => handleChange('industry', e.target.value)}
              className={inputClass('industry')}
            >
              {!INDUSTRY_OPTIONS.includes(values.industry) && values.industry && (
                <option value={values.industry}>{values.industry}</option>
              )}
              {INDUSTRY_OPTIONS.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
            {errors.industry && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.industry}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Incorporation Year <span className="text-terracotta">*</span>
            </label>
            <input
              type="number"
              min="1800"
              max={new Date().getFullYear()}
              value={values.incorporationYear}
              onChange={(e) => handleChange('incorporationYear', e.target.value)}
              placeholder="e.g., 2014"
              className={inputClass('incorporationYear')}
            />
            {errors.incorporationYear && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.incorporationYear}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Location <span className="text-terracotta">*</span>
            </label>
            <input
              type="text"
              value={values.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="e.g., Mumbai, Maharashtra"
              className={inputClass('location')}
            />
            {errors.location && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.location}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
              Website
            </label>
            <input
              type="text"
              value={values.website}
              onChange={(e) => handleChange('website', e.target.value)}
              placeholder="e.g., https://meridian.com"
              className={inputClass('website')}
            />
            {errors.website && (
              <p className="mt-1 text-xs font-medium text-terracotta">{errors.website}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-taupe mb-1.5">
            Business Description
          </label>
          <textarea
            rows={3}
            value={values.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Concise overview of products, markets, and revenue model..."
            className={inputClass('description')}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-ivory-300">
          <ActionButton variant="secondary" onClick={onClose}>
            Cancel
          </ActionButton>
          <ActionButton type="submit">
            {isEditing ? 'Save Changes' : 'Create Company'}
          </ActionButton>
        </div>
      </form>
    </Modal>
  );
}

