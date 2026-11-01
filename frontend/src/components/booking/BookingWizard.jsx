import React, { useState } from 'react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Step1TripType from './Step1TripType';
import Step2TripDetails from './Step2TripDetails';
import Step3VehicleCategory from './Step3VehicleCategory';
import Step4AddOns from './Step4AddOns';
import Step5Summary from './Step5Summary';
import './BookingWizard.css';

const STEPS = [
  { id: 1, title: 'Trip Type' },
  { id: 2, title: 'Schedule & Route' },
  { id: 3, title: 'Vehicle Class' },
  { id: 4, title: 'Optional Add-Ons' },
  { id: 5, title: 'Summary Review' }
];

export const BookingWizard = () => {
  const [currentStep, setCurrentStep] = useState(1);

  // Consolidated Booking State across all steps
  const [bookingData, setBookingData] = useState({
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
  });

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

  // Navigation handlers
  const nextStep = () => setCurrentStep((s) => Math.min(s + 1, 5));
  const prevStep = () => setCurrentStep((s) => Math.max(s - 1, 1));
  const resetWizard = () => {
    setBookingData({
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
    });
    setCurrentStep(1);
  };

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
            onPrev={prevStep}
            onReset={resetWizard}
          />
        )}
      </div>
    </Card>
  );
};

export default BookingWizard;

