import React from 'react';
import {
  CalendarCheck,
  Users,
  Hospital,
  FileText,
  ClipboardList,
  CreditCard,
  Stethoscope,
  UserCheck,
  Loader2,
  AlertCircle,
  RefreshCw, // Import RefreshCw for retry icon
} from 'lucide-react';

// Import all API hooks
import { useGetAppointmentsQuery } from '../store/slices/appointmentApi';
import { useGetDoctorsQuery } from '../store/slices/doctorApi';
import { useGetPrescriptionsQuery } from '../store/slices/prescriptionApi';
import { useGetPatientsQuery } from '../store/slices/patientApi';
import { useGetDepartmentsQuery } from '../store/slices/departmentApi';
import { useGetBillingsQuery } from '../store/slices/billingApi';
import { useGetPaymentsQuery } from '../store/slices/paymentApi';

const Cards = () => {
  // Fetch data from all APIs
  const {
    data: appointments,
    isLoading: appointmentsLoading,
    error: appointmentsError,
    refetch: refetchAppointments, // Add refetch function
  } = useGetAppointmentsQuery();

  const {
    data: doctors,
    isLoading: doctorsLoading,
    error: doctorsError,
    refetch: refetchDoctors, // Add refetch function
  } = useGetDoctorsQuery();

  const {
    data: prescriptions,
    isLoading: prescriptionsLoading,
    error: prescriptionsError,
    refetch: refetchPrescriptions, // Add refetch function
  } = useGetPrescriptionsQuery();

  const {
    data: patients,
    isLoading: patientsLoading,
    error: patientsError,
    refetch: refetchPatients, // Add refetch function
  } = useGetPatientsQuery();

  const {
    data: departments,
    isLoading: departmentsLoading,
    error: departmentsError,
    refetch: refetchDepartments, // Add refetch function
  } = useGetDepartmentsQuery();

  const {
    data: billings,
    isLoading: billingsLoading,
    error: billingsError,
    refetch: refetchBillings, // Add refetch function
  } = useGetBillingsQuery();

  const {
    data: payments,
    isLoading: paymentsLoading,
    error: paymentsError,
    refetch: refetchPayments, // Add refetch function
  } = useGetPaymentsQuery();

  // Helper function to get count from API response
  const getCount = (data, isLoading, error) => {
    if (isLoading) return 'loading';
    if (error) return 'error';
    if (!data) return 0;

    // Handle different response formats
    if (data.results) return data.results.length; // Paginated response
    if (Array.isArray(data)) return data.length;  // Direct array response
    if (data.count !== undefined) return data.count; // Count field
    return 0;
  };

  // Card component with enhanced state handling (loading, error, retry)
  const CardComponent = ({ title, count, icon: IconComponent, bgColor, error, isLoading, onRetry }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-300">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <div className="flex items-center gap-2">
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span className="text-2xl font-bold text-gray-400">-</span>
              </div>
            ) : count === 'retrying' ? (
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin text-orange-600" />
                <span className="text-lg font-semibold text-orange-600">Retrying...</span>
              </div>
            ) : error ? (
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <span className="text-lg font-semibold text-red-500">Error</span>
                </div>
                {onRetry && (
                  <button
                    onClick={onRetry}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            ) : (
              <span className="text-2xl font-bold text-gray-900">{count}</span>
            )}
          </div>
        </div>
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${bgColor}`}>
          <IconComponent className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
      <CardComponent
        title="Appointments"
        count={getCount(appointments, appointmentsLoading, appointmentsError)}
        icon={CalendarCheck}
        bgColor="bg-blue-500"
        error={appointmentsError}
        isLoading={appointmentsLoading}
        onRetry={refetchAppointments}
      />
      <CardComponent
        title="Patients"
        count={getCount(patients, patientsLoading, patientsError)}
        icon={Users}
        bgColor="bg-green-500"
        error={patientsError}
        isLoading={patientsLoading}
        onRetry={refetchPatients}
      />
      <CardComponent
        title="Departments"
        count={getCount(departments, departmentsLoading, departmentsError)}
        icon={Hospital}
        bgColor="bg-purple-500"
        error={departmentsError}
        isLoading={departmentsLoading}
        onRetry={refetchDepartments}
      />
      <CardComponent
        title="Invoices"
        count={getCount(billings, billingsLoading, billingsError)}
        icon={FileText}
        bgColor="bg-orange-500"
        error={billingsError}
        isLoading={billingsLoading}
        onRetry={refetchBillings}
      />
      <CardComponent
        title="Prescriptions"
        count={getCount(prescriptions, prescriptionsLoading, prescriptionsError)}
        icon={ClipboardList}
        bgColor="bg-pink-500"
        error={prescriptionsError}
        isLoading={prescriptionsLoading}
        onRetry={refetchPrescriptions}
      />
      <CardComponent
        title="Payments"
        count={getCount(payments, paymentsLoading, paymentsError)}
        icon={CreditCard}
        bgColor="bg-indigo-500"
        error={paymentsError}
        isLoading={paymentsLoading}
        onRetry={refetchPayments}
      />
      <CardComponent
        title="Patient Cases"
        count={34} // Static for now
        icon={Stethoscope}
        bgColor="bg-red-500"
        error={false}
        isLoading={false}
      />
      <CardComponent
        title="Doctors"
        count={getCount(doctors, doctorsLoading, doctorsError)}
        icon={UserCheck}
        bgColor="bg-teal-500"
        error={doctorsError}
        isLoading={doctorsLoading}
        onRetry={refetchDoctors}
      />
    </div>
  );
};

export default Cards;