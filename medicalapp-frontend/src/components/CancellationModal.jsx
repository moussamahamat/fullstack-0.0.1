import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { useCancelAppointmentMutation } from '../store/slices/appointmentApi';

const CancellationModal = ({ appointment, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');
  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();

  const handleConfirm = async () => {
    if (!reason.trim()) {
      toast.warning('Please provide a cancellation reason');
      return;
    }

    try {
      const result = await cancelAppointment({
        id: appointment.id,
        reason: reason.trim()
      }).unwrap();

      // Show success message
      toast.success('Appointment cancelled successfully');

      // Call parent callbacks to refresh the list
      if (onConfirm) {
        await onConfirm();
      }
      onClose();

    } catch (error) {
      console.error('Cancellation failed:', error);

      // Handle different error scenarios
      let errorMessage = 'Failed to cancel appointment.';

      if (error?.data) {
        if (typeof error.data === 'string') {
          errorMessage = error.data;
        } else if (error.data.detail) {
          // Handle specific backend messages
          if (error.data.detail.includes('policy') || error.data.detail.includes('attempts limit')) {
            errorMessage = 'Cannot cancel appointment: Policy restrictions or cancellation limit reached.';
          } else if (error.data.detail.includes('deadline')) {
            errorMessage = 'Cannot cancel appointment: Cancellation deadline has passed.';
          } else {
            errorMessage = error.data.detail;
          }
        } else if (error.data.message) {
          errorMessage = error.data.message;
        } else if (error.data.error) {
          errorMessage = error.data.error;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.status === 400) {
        errorMessage = 'Cannot cancel this appointment due to policy restrictions.';
      } else if (error?.status === 404) {
        errorMessage = 'Appointment not found.';
      } else if (error?.status === 403) {
        errorMessage = 'You do not have permission to cancel this appointment.';
      }

      toast.error(errorMessage);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Cancel Appointment</h2>

        <div className="mb-4">
          <p className="mb-2">
            Cancelling appointment for <strong>{appointment.patient_name}</strong> on {appointment.formatted_date}
          </p>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Reason for cancellation *
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            rows={3}
            placeholder="Enter the reason for cancellation..."
            required
            disabled={isCancelling}
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isCancelling}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isCancelling || !reason.trim()}
            className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 flex items-center transition-colors"
          >
            {isCancelling ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Cancelling...
              </>
            ) : 'Confirm Cancellation'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CancellationModal;