import React, { useState } from 'react';
import Card from '../ui/Card';
import Step1TripType from './Step1TripType';
import Step2TripDetails from './Step2TripDetails';
import Step3VehicleCategory from './Step3VehicleCategory';
import Step4AddOns from './Step4AddOns';
import Step5Summary from './Step5Summary';
import BookingConfirmationModal from './BookingConfirmationModal';
import './BookingWizard.css';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const STEPS = [
  { id: 1, title: 'Trip Type' },
  { id: 2, title: 'Schedule & Route' },
  { id: 3, title: 'Vehicle Class' },
  { id: 4, title: 'Optional Add-Ons' },
  { id: 5, title: 'Summary Review' }
];

const INITIAL_BOOKING = {
  tripType: 'one_way',
  details: {
    pickupLocation: '',
    dropoffLocation: '',
    pickupDate: '',
    pickupTime: '',
    returnDate: '',
    returnTime: '',
    hours: 4,
    passengers: 1,
    luggage: 1
  },
  category: 'sedan',
  addOns: []
};

const INITIAL_CUSTOMER = {
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  flightNumber: '',
  specialRequests: ''
};

export const BookingWizard = () => {
  const [currentStep, setCurrentStep] = useState(1);

  // Consolidated Booking State across all steps
  const [bookingData, setBookingData] = useState({ ...INITIAL_BOOKING });

  // Phase 5 — Customer contact info & submission state
  const [customerInfo, setCustomerInfo] = useState({ ...INITIAL_CUSTOMER });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  // Step 1: Trip Type
  const handleTripTypeChange = (type) => {
    setBookingData((prev) => ({ ...prev, tripType: type }));
  };

  // Step 2: Details Fields
  const handleDetailChange = (field, value) => {
    setBookingData((prev) => ({
      ...prev,
      details: {
        ...prev.details,
        [field]: value
      }
    }));
  };

  // Step 3: Vehicle Category
  const handleCategorySelect = (categoryId) => {
    setBookingData((prev) => ({ ...prev, category: categoryId }));
  };

  // Step 4: Add-Ons Toggle
  const handleToggleAddOn = (addonId) => {
    setBookingData((prev) => {
      const exists = prev.addOns.includes(addonId);
      return {
        ...prev,
        addOns: exists
          ? prev.addOns.filter((id) => id !== addonId)
          : [...prev.addOns, addonId]
      };
    });
  };

  // Step 5: Customer info change
  const handleCustomerChange = (field, value) => {
    setCustomerInfo((prev) => ({ ...prev, [field]: value }));
  };

  // Step 5: Booking submission
  const handleSubmitBooking = async () => {
    if (submitting) return; // Prevent duplicate submissions

    setSubmitting(true);
    setSubmitError(null);

    try {
      // Normalize selected add-on IDs to ensure string array format
      const normalizedAddOns = Array.isArray(bookingData.addOns)
        ? bookingData.addOns.map((item) => (typeof item === 'string' ? item : item?.id)).filter(Boolean)
        : [];

      if (import.meta.env.DEV) {
        console.debug('[BookingWizard] Submitting reservation:', {
          tripType: bookingData.tripType,
          category: bookingData.category,
          addOnsCount: normalizedAddOns.length,
          selectedAddOns: normalizedAddOns
        });
      }

      const payload = {
        customerName:   customerInfo.customerName,
        customerEmail:  customerInfo.customerEmail,
        customerPhone:  customerInfo.customerPhone,
        flightNumber:   customerInfo.flightNumber,
        specialRequests: customerInfo.specialRequests,
        pickupAddress:  bookingData.details.pickupLocation,
        dropoffAddress: bookingData.details.dropoffLocation,
        pickupDate:     bookingData.details.pickupDate,
        pickupTime:     bookingData.details.pickupTime,
        returnDate:     bookingData.details.returnDate,
        returnTime:     bookingData.details.returnTime,
        hours:          bookingData.details.hours,
        passengers:     bookingData.details.passengers,
        luggage:        bookingData.details.luggage,
        tripType:       bookingData.tripType,
        category:       bookingData.category,
        selectedAddOns: normalizedAddOns
      };

      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        const message = result.errors
          ? result.errors.join(' ')
          : result.message || result.error || 'Booking submission failed. Please try again.';
        setSubmitError(message);
        return;
      }

      // Success — show confirmation modal
      setConfirmedBooking(result.data);
    } catch (err) {
      console.warn('Booking submission connection error:', err);
      setSubmitError('Unable to connect to the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Navigation handlers
  const nextStep = () => setCurrentStep((s) => Math.min(s + 1, 5));
  const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 1));
  const resetWizard = () => {
    setBookingData({ ...INITIAL_BOOKING });
    setCustomerInfo({ ...INITIAL_CUSTOMER });
    setSubmitting(false);
    setSubmitError(null);
    setConfirmedBooking(null);
    setCurrentStep(1);
  };

  // ── Confirmation modal (post-submission success) ──────────────────────────
  if (confirmedBooking) {
    return (
      <BookingConfirmationModal
        bookingResult={confirmedBooking}
        onClose={resetWizard}
      />
    );
  }

  return (
    <Card glass className="booking-wizard-card">
      {/* Stepper Progress Bar */}
      <div className="stepper-bar">
        {STEPS.map((step) => {
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;

          return (
            <div
              key={step.id}
              className={`stepper-node ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
            >
              <div className="node-indicator">
                {isCompleted ? '✓' : step.id}
              </div>
              <span className="node-title">{step.title}</span>
            </div>
          );
        })}
      </div>

      {/* Dynamic Step View */}
      <div className="wizard-step-content">
        {currentStep === 1 && (
          <Step1TripType
            value={bookingData.tripType}
            onChange={handleTripTypeChange}
            onNext={nextStep}
          />
        )}

        {currentStep === 2 && (
          <Step2TripDetails
            tripType={bookingData.tripType}
            data={bookingData.details}
            onChange={handleDetailChange}
            onNext={nextStep}
            onPrev={prevStep}
          />
        )}

        {currentStep === 3 && (
          <Step3VehicleCategory
            selectedCategory={bookingData.category}
            passengerCount={bookingData.details.passengers}
            onSelect={handleCategorySelect}
            onNext={nextStep}
            onPrev={prevStep}
          />
        )}

        {currentStep === 4 && (
          <Step4AddOns
            selectedAddOns={bookingData.addOns}
            onToggleAddOn={handleToggleAddOn}
            onNext={nextStep}
            onPrev={prevStep}
          />
        )}

        {currentStep === 5 && (
          <Step5Summary
            bookingData={bookingData}
            customerInfo={customerInfo}
            onCustomerChange={handleCustomerChange}
            onPrev={prevStep}
            onReset={resetWizard}
            onSubmit={handleSubmitBooking}
            submitting={submitting}
            submitError={submitError}
          />
        )}
      </div>
    </Card>
  );
};

export default BookingWizard;
