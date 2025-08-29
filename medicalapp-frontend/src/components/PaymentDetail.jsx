
import React, { useRef } from "react";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  UserIcon,
  ClipboardDocumentListIcon,
  CurrencyDollarIcon,
  CreditCardIcon,
  BanknotesIcon,
  ClockIcon,
  ArrowPathIcon,
  UserCircleIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";

const PaymentDetail = ({ payment, onClose }) => {
  const modalRef = useRef();
  useClickOutside(modalRef, onClose);

  if (!payment) return null;

  const formatDateTime = (date) => {
    if (!date) return { short: "N/A", full: "N/A", time: "N/A", relative: "N/A" };
    const dateObj = new Date(date);
    try {
      return {
        full: dateObj.toLocaleString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        short: dateObj.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        time: dateObj.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        relative: getRelativeTime(dateObj),
      };
    } catch {
      return { short: "Invalid date", full: "Invalid date", time: "Invalid date", relative: "Invalid date" };
    }
  };

  const getRelativeTime = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffDays > 0) return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
    if (diffMins > 0) return `${diffMins} minute${diffMins !== 1 ? "s" : ""} ago`;
    return "Just now";
  };

  const formatCurrency = (value) => {
    const num = typeof value === "string" ? parseFloat(value) : value;
    return isNaN(num) ? "N/A" : `$${num.toFixed(2)}`;
  };

  // Get patient name from multiple possible sources
  const getPatientName = () => {
    if (payment.billing_patient_name) {
      return payment.billing_patient_name.charAt(0).toUpperCase() + payment.billing_patient_name.slice(1);
    }
    if (payment.billing_details?.patient_name) {
      return payment.billing_details.patient_name.charAt(0).toUpperCase() + payment.billing_details.patient_name.slice(1);
    }
    if (payment.billing?.patient_name) {
      return payment.billing.patient_name.charAt(0).toUpperCase() + payment.billing.patient_name.slice(1);
    }
    if (payment.patient_name) {
      return payment.patient_name.charAt(0).toUpperCase() + payment.patient_name.slice(1);
    }
    return "Unknown Patient";
  };

  // Get billing ID
  const getBillingId = () => {
    return payment.billing_id || payment.billing?.id || payment.bill_id || "N/A";
  };

  // Status badge component
  const StatusBadge = ({ status }) => {
    const getStatusConfig = (status) => {
      switch (status?.toLowerCase()) {
        case "success":
        case "completed":
        case "paid":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: CheckCircleIcon
          };
        case "pending":
        case "processing":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: ClockIcon
          };
        case "failed":
        case "rejected":
        case "cancelled":
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: ExclamationTriangleIcon
          };
        default:
          return {
            color: "text-gray-700",
            bgColor: "bg-gray-100",
            borderColor: "border-gray-100",
            icon: InformationCircleIcon
          };
      }
    };

    const config = getStatusConfig(status);
    const IconComponent = config.icon;

    return (
      <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium border ${config.color} ${config.bgColor} ${config.borderColor}`}>
        <IconComponent className="h-4 w-4 mr-1.5 text-emerald-600" />
        {status || "Unknown"}
      </span>
    );
  };

  // Payment method icon
  const getPaymentMethodIcon = (method) => {
    switch (method?.toLowerCase()) {
      case "cash":
        return <BanknotesIcon className="h-4 w-4 text-emerald-600" />;
      case "card":
      case "credit_card":
      case "debit_card":
        return <CreditCardIcon className="h-4 w-4 text-emerald-600" />;
      default:
        return <CurrencyDollarIcon className="h-4 w-4 text-emerald-600" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-5xl max-h-[calc(100vh-4rem)] rounded-xl shadow-xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-10 h-10 bg-emerald-50 rounded-lg">
                <CreditCardIcon className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <h3 id="modal-title" className="text-sm font-semibold text-gray-800">
                  Payment Details
                </h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-600">
                  {getBillingId() !== "N/A" && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-gray-100 font-medium">
                      Billing #{getBillingId()}
                    </span>
                  )}
                  <span className="flex items-center">
                    <ClockIcon className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
                    {formatDateTime(payment.created_at).full}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:bg-white hover:text-gray-700 rounded-lg transition-all"
              aria-label="Close payment details"
            >
              <XMarkIcon className="h-6 w-6 text-emerald-600" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Patient & Payment Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Patient Information */}
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <UserIcon className="h-5 w-5 text-emerald-600" />
                Patient Information
              </h4>
              <div className="space-y-3">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-gray-700 font-semibold">
                      {getPatientName().charAt(0)}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-800">{getPatientName()}</div>
                    <div className="text-xs text-gray-600">Patient</div>
                  </div>
                </div>
                {payment.billing_details?.patient_email && (
                  <div className="text-sm text-gray-700">
                    <span className="font-medium">Email:</span> {payment.billing_details.patient_email}
                  </div>
                )}
                {payment.billing_details?.patient_phone && (
                  <div className="text-sm text-gray-700">
                    <span className="font-medium">Phone:</span> {payment.billing_details.patient_phone}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Status */}
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <CurrencyDollarIcon className="h-5 w-5 text-emerald-600" />
                Payment Status
              </h4>
              <div className="space-y-3">
                <StatusBadge status={payment.status} />
                <div className="text-lg font-semibold text-gray-800">
                  {formatCurrency(payment.amount)}
                </div>
                <div className="text-xs text-gray-600">
                  Payment Amount
                </div>
              </div>
            </div>
          </div>

          {/* Payment Details */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 bg-white border-b border-gray-100">
              <h4 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
                <DocumentTextIcon className="h-5 w-5 text-emerald-600" />
                Payment Information
              </h4>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Payment Method</div>
                  <div className="flex items-center text-sm text-gray-900">
                    {getPaymentMethodIcon(payment.payment_method)}
                    <span className="ml-2 font-medium capitalize">
                      {payment.payment_method || "Not specified"}
                    </span>
                  </div>
                </div>
                
                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Billing ID</div>
                  <div className="text-sm font-medium text-gray-900 font-mono">
                    #{getBillingId()}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Processed By</div>
                  <div className="flex items-center text-sm text-gray-900">
                    <UserCircleIcon className="h-4 w-4 text-emerald-600 mr-2" />
                    <span className="font-medium">
                      {payment.processed_by_name || "System"}
                    </span>
                  </div>
                </div>

                {payment.billing_details?.total_amount && (
                  <div>
                    <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Total Bill Amount</div>
                    <div className="text-sm font-medium text-gray-900">
                      {formatCurrency(payment.billing_details.total_amount)}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Payment Date</div>
                  <div className="text-sm text-gray-900">
                    {formatDateTime(payment.created_at).short}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">Last Updated</div>
                  <div className="text-sm text-gray-900">
                    {formatDateTime(payment.updated_at).short}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Description/Notes */}
          {(payment.description || payment.notes) && (
            <div className="bg-white rounded-xl p-5 border border-gray-100">
              <h4 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <ClipboardDocumentListIcon className="h-5 w-5 text-emerald-600" />
                Payment Notes
              </h4>
              <div className="text-sm text-gray-700 leading-relaxed">
                {payment.description || payment.notes}
              </div>
            </div>
          )}

          {/* System Information */}
          <div className="bg-white rounded-xl p-5 border border-gray-100">
            <h4 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <InformationCircleIcon className="h-5 w-5 text-emerald-600" />
              System Information
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex items-center">
                <ClockIcon className="h-4 w-4 text-emerald-600 mr-3" />
                <div>
                  <span className="font-medium text-gray-700">Created:</span>
                  <span className="ml-2 text-gray-800">{formatDateTime(payment.created_at).full}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ArrowPathIcon className="h-4 w-4 text-emerald-600 mr-3" />
                <div>
                  <span className="font-medium text-gray-700">Last Modified:</span>
                  <span className="ml-2 text-gray-800">{formatDateTime(payment.updated_at).full}</span>
                </div>
              </div>
              <div className="flex items-center">
                <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-600 mr-3" />
                <div>
                  <span className="font-medium text-gray-700">Billing Reference:</span>
                  <span className="ml-2 text-gray-800 font-mono">#{getBillingId()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex-shrink-0 border-t border-gray-100">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div className="text-xs text-gray-500">
              {getBillingId() !== "N/A" && (
                <>
                  <span className="font-medium">Billing Reference:</span> #{getBillingId()}
                  <span className="mx-2">•</span>
                </>
              )}
              <span className="font-medium">Patient:</span> {getPatientName()}
              <span className="mx-2">•</span>
              <span className="font-medium">Amount:</span> {formatCurrency(payment.amount)}
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2 text-sm font-medium text-gray-700 bg-white rounded-lg hover:bg-gray-50 transition-all border border-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Close
            </button>
          </div>
      </div>
    </div>
  </div>
);

};

export default PaymentDetail;
