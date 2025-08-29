import React, { useState, useMemo, useCallback } from "react";
import {
  useGetMedicalRecordsQuery,
} from "../store/slices/medicalRecordApi";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  DocumentTextIcon,
  ArrowsUpDownIcon,
  UserIcon,
  CalendarDaysIcon,
  BeakerIcon,
  CpuChipIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
  ShieldCheckIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  UserGroupIcon,
} from "@heroicons/react/24/solid";
import MedicalRecordCreate from "./MedicalRecordCreate";
import MedicalRecordUpdate from "./MedicalRecordUpdate";
import MedicalRecordDetail from "./MedicalRecordDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter from "../hooks/SearchAndFilter"; // Assuming SearchAndFilter component is in this path

// Error Boundary Component
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="text-center p-4">
          <h3 className="text-lg font-semibold text-red-600">Something went wrong.</h3>
          <p className="text-gray-600 mb-4">{this.state.error?.message || "Please try again."}</p>
          <button
            onClick={this.handleReset}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Constants
const SEARCH_FIELDS = [
  "first_name",
  "last_name",
  "appointments",
  "prescriptions",
  "lab_results",
  "chronic_conditions",
  "allergies",
  "vital_signs",
  "doctors",
  "surgical_history",
];

const TABLE_HEADERS = [
  { key: "patient_name", label: "Patient", sortable: true },
  { key: "family_history_count", label: "Family History", sortable: true },
  { key: "latest_appointment_date", label: "Latest Visit", sortable: true },
  { key: "prescriptions_count", label: "Medications", sortable: true },
  { key: "lab_results_count", label: "Lab Count", sortable: true },
  { key: "vital_signs_count", label: "Vitals", sortable: true },
  { key: "allergies_count", label: "Allergies", sortable: true },
  { key: "chronic_conditions_count", label: "Chronic C", sortable: true },
  { key: "surgical_history_count", label: "Surgeries", sortable: true },
  { key: "actions", label: "Actions", sortable: false },
];

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

// Helper Functions
const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return "Invalid Date";
  }
};

const formatName = (firstName, lastName) => {
  const fullName = [firstName, lastName]
    .filter((name) => name && typeof name === "string")
    .map((name) => name.toLowerCase().replace(/(^|\s)\w/g, (char) => char.toUpperCase()))
    .join(" ");
  return fullName || "N/A";
};

const formatPrescriptionsCount = (prescriptions) => {
  if (!Array.isArray(prescriptions) || prescriptions.length === 0) return 0;
  return prescriptions.reduce((total, prescription) => {
    return total + (prescription.medications ? prescription.medications.length : 0);
  }, 0);
};

const formatAllergiesCount = (allergies) => {
  if (!Array.isArray(allergies) || allergies.length === 0) return 0;
  return allergies.reduce((total, group) => {
    return total + (group.allergy_items ? group.allergy_items.length : 0);
  }, 0);
};

const formatChronicConditionsCount = (chronic_conditions) => {
  if (!Array.isArray(chronic_conditions) || chronic_conditions.length === 0) return 0;
  return chronic_conditions.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatSurgicalHistoryCount = (surgical_history) => {
  if (!Array.isArray(surgical_history) || surgical_history.length === 0) return 0;
  return surgical_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const formatFamilyHistoryCount = (family_history) => {
  if (!Array.isArray(family_history) || family_history.length === 0) return 0;
  return family_history.reduce((total, group) => {
    return total + (group.items ? group.items.length : 0);
  }, 0);
};

const getLatestAppointmentDate = (appointments) => {
  if (!Array.isArray(appointments) || appointments.length === 0) return null;
  return appointments.reduce((latest, appt) => {
    const apptDate = new Date(appt.date);
    return !latest || apptDate > new Date(latest) ? appt.date : latest;
  }, null);
};

const getDoctorName = (doctors) => {
  if (!Array.isArray(doctors) || doctors.length === 0) return "N/A";
  const doctor = doctors[0]; // Use the first doctor for simplicity
  return formatName(doctor.first_name, doctor.last_name);
};

const sortData = (data, sortKey, sortDirection) => {
  if (!sortKey) return data;

  return [...data].sort((a, b) => {
    let valueA = null;
    let valueB = null;

    if (sortKey === "patient_name") {
      valueA = formatName(a.first_name, a.last_name).toLowerCase();
      valueB = formatName(b.first_name, b.last_name).toLowerCase();
    } else if (sortKey === "doctor_name") {
      valueA = getDoctorName(a.doctors).toLowerCase();
      valueB = getDoctorName(b.doctors).toLowerCase();
    } else if (sortKey === "latest_appointment_date") {
      valueA = getLatestAppointmentDate(a.appointments) ? new Date(getLatestAppointmentDate(a.appointments)).getTime() : 0;
      valueB = getLatestAppointmentDate(b.appointments) ? new Date(getLatestAppointmentDate(b.appointments)).getTime() : 0;
    } else if (sortKey === "prescriptions_count") {
      valueA = formatPrescriptionsCount(a.prescriptions);
      valueB = formatPrescriptionsCount(b.prescriptions);
    } else if (sortKey === "lab_results_count") {
      valueA = a.lab_results?.length || 0;
      valueB = b.lab_results?.length || 0;
    } else if (sortKey === "vital_signs_count") {
      valueA = a.vital_signs?.length || 0;
      valueB = b.vital_signs?.length || 0;
    } else if (sortKey === "allergies_count") {
      valueA = formatAllergiesCount(a.allergies);
      valueB = formatAllergiesCount(b.allergies);
    } else if (sortKey === "chronic_conditions_count") {
      valueA = formatChronicConditionsCount(a.chronic_conditions);
      valueB = formatChronicConditionsCount(b.chronic_conditions);
    } else if (sortKey === "surgical_history_count") {
      valueA = formatSurgicalHistoryCount(a.surgical_history);
      valueB = formatSurgicalHistoryCount(b.surgical_history);
    } else if (sortKey === "family_history_count") {
      valueA = formatFamilyHistoryCount(a.family_history);
      valueB = formatFamilyHistoryCount(b.family_history);
    } else if (sortKey === "created_at") {
      valueA = new Date(a.created_at).getTime();
      valueB = new Date(b.created_at).getTime();
    } else if (sortKey === "updated_at") {
      valueA = new Date(a.updated_at).getTime();
      valueB = new Date(b.updated_at).getTime();
    }

    if (sortDirection === "asc") {
      return valueA > valueB ? 1 : -1;
    }
    return valueA < valueB ? 1 : -1;
  });
};

// Component
const MedicalRecordList = () => {
  // State and Hooks
  const {
    data: medicalRecords = [],
    isLoading,
    error,
  } = useGetMedicalRecordsQuery();
  const [selectedMedicalRecord, setSelectedMedicalRecord] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Filter and Search State for the new SearchAndFilter component
  const [filters, setFilters] = useState({});
  const [dateRange, setDateRange] = useState({ start: null, end: null });

  // Functions to update filters, date range, and sort
  const updateFilter = useCallback((key, value) => {
    setFilters((prevFilters) => ({
      ...prevFilters,
      [key]: value,
    }));
    setCurrentPage(1); // Reset to first page when filters change
  }, []);

  const updateDateRange = useCallback((newDateRange) => {
    setDateRange(newDateRange);
    setCurrentPage(1); // Reset to first page when date range changes
  }, []);

  const updateSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setDateRange({ start: null, end: null });
    setSearchTerm("");
    setSortConfig({ key: null, direction: "asc" }); // Reset sort to default
  }, []);

  // Memoized unique values for filter dropdowns
  const getUniqueValues = useCallback((field) => {
    if (!Array.isArray(medicalRecords)) return [];
    const values = new Set();
    medicalRecords.forEach((record) => {
      if (field === 'patient_name') {
        const fullName = formatName(record.first_name, record.last_name);
        if (fullName !== "N/A") values.add(fullName);
      } else if (field === 'doctor_name') {
        const docName = getDoctorName(record.doctors);
        if (docName !== "N/A") values.add(docName);
      } else if (field === 'department') {
        if (record.department_name) values.add(record.department_name);
      } else if (record[field]) {
        values.add(record[field]);
      }
    });
    return Array.from(values).sort();
  }, [medicalRecords]);

  // Combine filters for data processing
  const getFilterCombinations = useCallback((record, currentFilters, currentDateRange) => {
    const matchesFilters = Object.entries(currentFilters).every(([key, value]) => {
      if (!value) return true; // Skip if filter is empty

      if (key === 'patient_name') {
        return formatName(record.first_name, record.last_name) === value;
      }
      if (key === 'doctor_name') {
        return getDoctorName(record.doctors) === value;
      }
      if (key === 'department') {
        return record.department_name === value;
      }
      // Add more specific field matches here if needed
      return record[key] === value;
    });

    const matchesDateRange = !currentDateRange.start || !currentDateRange.end ||
      (record.created_at && new Date(record.created_at) >= new Date(currentDateRange.start) && new Date(record.created_at) <= new Date(currentDateRange.end));

    return matchesFilters && matchesDateRange;
  }, []);


  // Use the original search and filter logic for the table data
  const {
    searchTerm,
    setSearchTerm,
    filteredData: searchFilteredData,
  } = useSearchAndFilter(
    Array.isArray(medicalRecords) ? medicalRecords : [],
    SEARCH_FIELDS,
    (record, term) => {
      const termLower = term.toLowerCase();
      return SEARCH_FIELDS.some((field) => {
        if (field === "first_name" || field === "last_name") {
          const value = record[field];
          return value && typeof value === "string" && value.toLowerCase().includes(termLower);
        }
        if (field === "prescriptions") {
          return record[field]?.some((prescription) =>
            prescription.medications?.some(
              (med) =>
                med.medication?.toLowerCase().includes(termLower) ||
                med.instructions?.toLowerCase().includes(termLower)
            ) || prescription.instructions?.toLowerCase().includes(termLower)
          );
        }
        if (field === "appointments") {
          return record[field]?.some(
            (appt) =>
              appt.doctor_name?.toLowerCase().includes(termLower) ||
              appt.service_type_name?.toLowerCase().includes(termLower)
          );
        }
        if (field === "lab_results") {
          return record[field]?.some(
            (lab) =>
              lab.test_name?.toLowerCase().includes(termLower) ||
              lab.notes?.toLowerCase().includes(termLower)
          );
        }
        if (field === "chronic_conditions") {
          return record[field]?.some((group) =>
            group.items?.some(
              (condition) =>
                condition.condition_name?.toLowerCase().includes(termLower) ||
                condition.current_treatment?.toLowerCase().includes(termLower)
            )
          );
        }
        if (field === "allergies") {
          return record[field]?.some((group) =>
            group.allergy_items?.some(
              (allergy) =>
                allergy.allergy_name?.toLowerCase().includes(termLower) ||
                allergy.reaction_description?.toLowerCase().includes(termLower)
            )
          );
        }
        if (field === "vital_signs") {
          return record[field]?.some(
            (vital) => vital.notes?.toLowerCase().includes(termLower)
          );
        }
        if (field === "doctors") {
          return record[field]?.some(
            (doctor) =>
              formatName(doctor.first_name, doctor.last_name).toLowerCase().includes(termLower) ||
              doctor.specialization?.toLowerCase().includes(termLower)
          );
        }
        if (field === "surgical_history") {
          return record[field]?.some((group) =>
            group.items?.some(
              (surgery) =>
                surgery.procedure_name?.toLowerCase().includes(termLower) ||
                surgery.indication?.toLowerCase().includes(termLower)
            )
          );
        }
        return false;
      });
    }
  );

  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  // Apply filters and sorting to the fetched data
  const processedRecords = useMemo(() => {
    const safeRecords = Array.isArray(medicalRecords)
      ? medicalRecords
      : (medicalRecords?.results ?? []);
    let processed = [...safeRecords];

    // Apply search term first
    if (searchTerm) {
      processed = searchFilteredData;
    }

    // Apply custom filters and date range
    processed = processed.filter((record) =>
      getFilterCombinations(record, filters, dateRange)
    );

    // Apply sorting
    processed = sortData(processed, sortConfig.key, sortConfig.direction);

    return processed;
  }, [medicalRecords, searchFilteredData, searchTerm, filters, dateRange, sortConfig, getFilterCombinations]);


  const totalResults = processedRecords.length; // Total results after all filtering and searching

  // Pagination calculations
  const totalPages = Math.ceil(totalResults / itemsPerPage);

  // Adjust current page if it's out of bounds after filtering
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    } else if (totalPages === 0) {
      setCurrentPage(1); // Reset to 1 if no results
    }
  }, [currentPage, totalPages]);

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedRecords.slice(startIndex, startIndex + itemsPerPage);
  }, [processedRecords, currentPage, itemsPerPage]);


  // Handlers
  const handleDelete = useCallback(
    (medical) => {
      openDeleteConfirmation({
        title: "Delete Medical Record",
        message: "Deleting medical records is not supported at this time.",
        itemName: formatName(medical.first_name, medical.last_name),
        confirmText: "OK",
        cancelText: "Close",
        loadingMessage: "",
        successMessage: "",
        errorMessage: "",
        onDelete: () => Promise.reject(new Error('Delete not supported')),
      });
    },
    [openDeleteConfirmation]
  );

  const handleView = useCallback((medical) => {
    setSelectedMedicalRecord(medical);
    setDetailOpen(true);
  }, []);

  const handleEdit = useCallback((medical) => {
    setSelectedMedicalRecord(medical);
    setUpdateOpen(true);
  }, []);

  const handleItemsPerPageChange = (e) => {
    const newItemsPerPage = Number(e.target.value);
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page when items per page changes
  };

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(totalPages);
  const goToPrevPage = () => goToPage(currentPage - 1);
  const goToNextPage = () => goToPage(currentPage + 1);

  // Loading State
  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading medical records...</p>
        </div>
      </div>
    );
  }

  // Error State
  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load medical records</h3>
          <p className="text-gray-600">Please try again later.</p>
        </div>
      </div>
    );
  }

  // Extract original records for SearchAndFilter component
  const originalResults = Array.isArray(medicalRecords) ? medicalRecords : [];

  return (
    <ErrorBoundary>
      <div className="space-y-2 mx-auto">
        {/* Header Section */}
        <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
                <DocumentTextIcon className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Medical Records</h1>
              </div>
            </div>

            {/* Search and Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <div className="relative min-w-0 flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search records by patient, doctor, medication, etc."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
                />
              </div>
              <button
                onClick={() => setCreateOpen(true)}
                disabled
                aria-disabled="true"
                className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:pointer-events-none"
                aria-label="Create Medical Record"
              >
                <PlusIcon className="h-5 w-5" />
                <span>Add Medical Record</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modals */}
        {isCreateOpen && (
          <MedicalRecordCreate closeModal={() => setCreateOpen(false)} />
        )}
        {isDetailOpen && (
          <MedicalRecordDetail
            medicalRecord={selectedMedicalRecord}
            onClose={() => setDetailOpen(false)}
          />
        )}
        {isUpdateOpen && (
          <MedicalRecordUpdate
            medicalRecord={selectedMedicalRecord}
            closeModal={() => setUpdateOpen(false)}
          />
        )}
        <DeleteConfirmation
          isOpen={isDeleteOpen}
          onClose={closeDeleteConfirmation}
          onConfirm={handleConfirmDelete}
          isLoading={isDeleting}
          {...deleteConfig}
        />

        {/* Table Section */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 table-auto">
              <thead className="bg-gray-50">
                <tr>
                  {TABLE_HEADERS.map((header) => (
                    <th
                      key={header.key}
                      className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      <div className="flex items-center">
                        {header.label}
                        {header.sortable && (
                          <button
                            onClick={() => updateSort(header.key)}
                            className="ml-1 focus:outline-none"
                          >
                            <ArrowsUpDownIcon className="h-4 w-4 text-gray-400" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {paginatedRecords.length === 0 ? (
                  <tr>
                    <td colSpan={TABLE_HEADERS.length} className="px-4 py-12 text-center">
                      <div className="text-center">
                        <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-semibold text-gray-900">No medical records found</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {searchTerm || Object.values(filters).some(Boolean) || dateRange.start ? "Try adjusting your search or filter criteria." : "Get started by creating a new medical record."}
                        </p>
                        {!searchTerm && !Object.values(filters).some(Boolean) && !dateRange.start && (
                          <div className="mt-6">
                            <button
                              onClick={() => setCreateOpen(true)}
                              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2"
                            >
                              <PlusIcon className="h-4 w-4" />
                              <span>Add Medical Record</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedRecords.map((medical) => (
                    <tr key={medical.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[150px] truncate" title={formatName(medical.first_name, medical.last_name)}>
                          <div className="w-6 h-6 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center flex-shrink-0 mr-2">
                            <span className="text-white font-semibold text-xs">
                              {medical.first_name?.charAt(0)?.toUpperCase() || "N/A"}
                            </span>
                          </div>
                          <div className="text-sm text-gray-900 font-light truncate">
                            {formatName(medical.first_name, medical.last_name)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[120px] truncate" title={`${formatFamilyHistoryCount(medical.family_history)} family history items`}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatFamilyHistoryCount(medical.family_history)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[120px] truncate" title={formatDate(getLatestAppointmentDate(medical.appointments))}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <CalendarDaysIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatDate(getLatestAppointmentDate(medical.appointments))}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={`${formatPrescriptionsCount(medical.prescriptions)} medications`}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <CpuChipIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatPrescriptionsCount(medical.prescriptions)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={medical.lab_results?.length || 0}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <BeakerIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {medical.lab_results?.length || 0}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={medical.vital_signs?.length || 0}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <UserIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {medical.vital_signs?.length || 0}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={formatAllergiesCount(medical.allergies)}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatAllergiesCount(medical.allergies)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={formatChronicConditionsCount(medical.chronic_conditions)}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <HeartIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatChronicConditionsCount(medical.chronic_conditions)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center max-w-[80px] truncate" title={formatSurgicalHistoryCount(medical.surgical_history)}>
                          <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mr-2">
                            <ClipboardDocumentListIcon className="h-4 w-4 text-emerald-600" />
                          </div>
                          <div className="text-sm text-gray-600 truncate">
                            {formatSurgicalHistoryCount(medical.surgical_history)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleView(medical)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            aria-label="View Medical Record"
                            title="View Details"
                          >
                            <EyeIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(medical)}
                            disabled
                            aria-disabled="true"
                            className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-gray-400 disabled:hover:bg-transparent disabled:pointer-events-none"
                            aria-label="Edit Medical Record"
                            title="Edit disabled"
                          >
                            <PencilSquareIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(medical)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500"
                            aria-label="Delete Medical Record"
                            title="Delete Medical Record"
                          >
                            <TrashIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalResults > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex items-center space-x-2 mb-4 sm:mb-0">
                <span className="text-sm text-gray-700">
                  Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * itemsPerPage, totalResults)}
                  </span>{' '}
                  of <span className="font-medium">{totalResults}</span> results
                </span>

                <select
                  value={itemsPerPage}
                  onChange={handleItemsPerPageChange}
                  className="text-sm border-gray-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option} per page
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={goToFirstPage}
                  disabled={currentPage === 1}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="First page"
                >
                  <ChevronDoubleLeftIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={goToPrevPage}
                  disabled={currentPage === 1}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Previous page"
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </button>

                <div className="flex items-center space-x-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => goToPage(pageNum)}
                        className={`px-3 py-1 text-sm rounded-md ${
                          currentPage === pageNum
                            ? 'bg-emerald-600 text-white'
                            : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <span className="px-2 text-gray-500">...</span>
                  )}

                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <button
                      onClick={() => goToPage(totalPages)}
                      className={`px-3 py-1 text-sm rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50`}
                    >
                      {totalPages}
                    </button>
                  )}
                </div>

                <button
                  onClick={goToNextPage}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Next page"
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={goToLastPage}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="p-1 rounded-md border border-gray-300 bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Last page"
                >
                  <ChevronDoubleRightIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default MedicalRecordList;