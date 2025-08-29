import React, { useState, useMemo } from "react";
import { toast } from "react-hot-toast";
import {
  useGetWorkingHoursQuery,
  useDeleteWorkingHourMutation,
} from "../store/slices/workingHoursApi";

import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ClockIcon,
  CalendarDaysIcon,
  CalendarIcon,
  UserIcon,
  PauseCircleIcon,
  ExclamationTriangleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronDoubleLeftIcon,
  ChevronDoubleRightIcon,
} from "@heroicons/react/24/solid";

import WorkingHoursCreate from "./WorkingHoursCreate";
import WorkingHoursUpdate from "./WorkingHoursUpdate";
import WorkingHoursDetail from "./WorkingHoursDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";

// Pagination constants
const ITEMS_PER_PAGE_OPTIONS = [5, 10, 20, 50, 100];
const DEFAULT_ITEMS_PER_PAGE = 10;

const WorkingHoursList = () => {
  const {
    data: workingHours,
    isLoading,
    error,
  } = useGetWorkingHoursQuery();

  const [deleteWorkingHours] = useDeleteWorkingHourMutation();
  const [selectedWorkingHours, setSelectedWorkingHours] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(DEFAULT_ITEMS_PER_PAGE);

  // Search and Filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    workingHours || [],
    ['doctor_name', 'day_of_week', 'start_time', 'end_time', 'created_at', 'updated_at']
  );

  // Pagination calculations
  const totalItems = filteredData?.length || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Adjust current page if it's out of bounds after filtering
  React.useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredData?.slice(startIndex, startIndex + itemsPerPage) || [];
  }, [filteredData, currentPage, itemsPerPage]);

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

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (workingHoursId) => {
    // Ensure we have a valid ID (handle both object and direct ID cases)
    const id = workingHoursId?.id || workingHoursId;
    
    if (!id) {
      console.error('No valid working hours ID provided for deletion');
      toast.error('Cannot delete: Invalid working hours ID');
      return;
    }
    
    // Find the working hours data for display purposes
    const workingHoursData = workingHours?.find(wh => wh.id === id);
    
    // Extract display information with fallbacks
    const doctorName = workingHoursData?.doctor_name || 
                      (workingHoursData?.doctor?.first_name && workingHoursData?.doctor?.last_name 
                        ? `Dr. ${workingHoursData.doctor.first_name} ${workingHoursData.doctor.last_name}`
                        : 'Working Hours');
    
    const dayDisplay = workingHoursData?.day_of_week_display || 
                      workingHoursData?.get_day_of_week_display || 
                      'No day specified';

    // Open the confirmation dialog
    openDeleteConfirmation({
      title: "Delete Working Hours",
      message: "Are you sure you want to delete this working hours schedule? This action cannot be undone.",
      itemName: `${doctorName} - ${dayDisplay}`,
      confirmText: "Delete Working Hours",
      cancelText: "Cancel",
      loadingMessage: "Deleting working hours…",
      successMessage: "Working hours deleted successfully.",
      errorMessage: "Failed to delete working hours.",
      onDelete: async () => {
        try {
          console.log('Attempting to delete working hours with ID:', id);
          const result = await deleteWorkingHours(id).unwrap();
          console.log('Successfully deleted working hours:', result);
          // Invalidate the query to refresh the list
          refetch();
          toast.success("Working hours deleted successfully!");
          return result;
        } catch (error) {
          console.error('Error deleting working hours:', {
            error,
            status: error?.status,
            data: error?.data,
            workingHoursId: id
          });
          const errorMessage = error?.data?.error || error?.data?.message || 'Failed to delete working hours';
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      },
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    try {
      // Handle both HH:MM and HH:MM:SS formats
      const timeParts = timeString.split(':');
      const hours = parseInt(timeParts[0]);
      const minutes = timeParts[1];
      const period = hours >= 12 ? 'PM' : 'AM';
      const displayHours = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
      return `${displayHours}:${minutes} ${period}`;
    } catch {
      return timeString;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Invalid date';
    }
  };

  const getLatestUpdateDate = (workingHours) => {
    const dates = [];
    
    // Check working hours updated_at
    if (workingHours.updated_at) {
      dates.push(new Date(workingHours.updated_at));
    }

    // Check break_times for the most recent update
    if (workingHours.break_times && workingHours.break_times.length > 0) {
      workingHours.break_times.forEach(bt => {
        if (bt.updated_at) {
          dates.push(new Date(bt.updated_at));
        }
        if (!bt.updated_at && bt.created_at) {
          dates.push(new Date(bt.created_at));
        }
      });
    }

    // Fallback to working hours created_at
    if (workingHours.created_at && dates.length === 0) {
      dates.push(new Date(workingHours.created_at));
    }

    // Return the most recent date
    if (dates.length > 0) {
      const latestDate = new Date(Math.max(...dates));
      return latestDate.toISOString();
    }

    return null;
  };

  const getDayName = (dayNum) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days[dayNum] || 'Unknown';
  };

  const getDayColor = (day) => {
    switch (day?.toLowerCase()) {
      case 'monday':
        return 'bg-blue-100 text-blue-800';
      case 'tuesday':
        return 'bg-green-100 text-green-800';
      case 'wednesday':
        return 'bg-yellow-100 text-yellow-800';
      case 'thursday':
        return 'bg-purple-100 text-purple-800';
      case 'friday':
        return 'bg-pink-100 text-pink-800';
      case 'saturday':
        return 'bg-orange-100 text-orange-800';
      case 'sunday':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatBreakDuration = (startTime, endTime) => {
    try {
      const start = new Date(`1970-01-01T${startTime}`);
      const end = new Date(`1970-01-01T${endTime}`);
      const diffMs = end - start;
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      const hours = Math.floor(diffMinutes / 60);
      const minutes = diffMinutes % 60;

      if (hours > 0) {
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
      }
      return `${minutes}m`;
    } catch {
      return 'Invalid';
    }
  };

  const renderBreakTimes = (breakTimes) => {
    if (!breakTimes || breakTimes.length === 0) {
      return (
        <div className="flex items-center text-gray-400">
          <ExclamationTriangleIcon className="h-4 w-4 mr-1" />
          <span className="text-xs">No breaks</span>
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {breakTimes.slice(0, 2).map((breakTime, idx) => (
          <div
            key={`break-${breakTime.id || idx}-${breakTime.start_time || ''}-${breakTime.end_time || ''}`}
            className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium border mr-1 mb-1 ${
              breakTime.is_active
                ? 'bg-orange-50 text-orange-700 border-orange-200'
                : 'bg-gray-50 text-gray-500 border-gray-200'
            } transition-colors duration-150`}
          >
            <PauseCircleIcon className={`h-3 w-3 mr-1 ${
              breakTime.is_active ? 'text-orange-500' : 'text-gray-400'
            }`} />
            <span className="font-semibold mr-1">
              {formatTime(breakTime.start_time)} - {formatTime(breakTime.end_time)}
            </span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full ${
              breakTime.is_active
                ? 'bg-orange-100 text-orange-600'
                : 'bg-gray-100 text-gray-500'
            }`}>
              {formatBreakDuration(breakTime.start_time, breakTime.end_time)}
            </span>
            {!breakTime.is_active && (
              <span className="ml-1 text-xs bg-red-100 text-red-600 px-1 py-0.5 rounded-full">
                Inactive
              </span>
            )}
          </div>
        ))}
        {breakTimes.length > 2 && (
          <div className="text-xs text-gray-500 mt-1">
            +{breakTimes.length - 2} more breaks
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          <p className="text-gray-600 font-medium">Loading working hours...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Failed to load working hours</h3>
          <p className="text-gray-600">Please try again later</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <ClockIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-normal text-gray-600">Working Hours & Break Times</h1>
            </div>
          </div>

          {/* Search and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Search Box */}
            <div className="relative min-w-0 sm:min-w-[320px]">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search doctors, days, times..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all duration-200 shadow-sm hover:shadow-md"
              />
            </div>

            {/* Create Button */}
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center text-sm justify-center gap-2 px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              aria-label="Create Working Hours"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Schedule</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <WorkingHoursCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <WorkingHoursDetail
          workingHours={selectedWorkingHours}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <WorkingHoursUpdate
          workingHours={selectedWorkingHours}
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
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Doctor
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Day of Week
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Start Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  End Time
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[200px]">
                  <div className="flex items-center gap-1">
                    <PauseCircleIcon className="h-4 w-4 text-orange-500" />
                    Break Times
                  </div>
                </th>
                <th className="px-4 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  <div className="flex items-center gap-1">
                    <CalendarIcon className="h-4 w-4 text-blue-500" />
                    Last Updated
                  </div>
                </th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {paginatedData?.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-12">
                    <div className="text-center">
                      <ClockIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No working hours found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new schedule.'}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Schedule
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedData?.map((workinghours, index) => (
                  <tr key={`working-hours-${workinghours.id}-${workinghours.day_of_week || 'unknown'}-${workinghours.start_time || ''}-${index}`} 
                     className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-4">
                          <span className="text-white font-semibold text-sm">
                            {(workinghours.doctor_name || workinghours.doctor?.first_name)?.charAt(0)?.toUpperCase() || 'D'}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {workinghours.doctor_name ? (
                              `Dr. ${workinghours.doctor_name}`
                            ) : workinghours.doctor ? (
                              `Dr. ${workinghours.doctor.first_name} ${workinghours.doctor.last_name || ''}`.trim()
                            ) : (
                              'Unknown Doctor'
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        {workinghours.day_of_week !== undefined && workinghours.day_of_week !== null ? (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getDayColor(workinghours.get_day_of_week_display || workinghours.day_of_week_display)}`}>
                            <CalendarDaysIcon className="h-3 w-3 mr-1" />
                            {workinghours.get_day_of_week_display || workinghours.day_of_week_display || getDayName(workinghours.day_of_week)}
                          </span>
                        ) : (
                          <span className="text-gray-500 italic">No day specified</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {workinghours.start_time ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-green-500 mr-2" />
                            <span className="font-medium">{formatTime(workinghours.start_time)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {workinghours.end_time ? (
                          <div className="flex items-center">
                            <ClockIcon className="h-4 w-4 text-red-500 mr-2" />
                            <span className="font-medium">{formatTime(workinghours.end_time)}</span>
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">Not set</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        {workinghours.start_time && workinghours.end_time ? (
                          (() => {
                            try {
                              const start = new Date(`1970-01-01T${workinghours.start_time}`);
                              const end = new Date(`1970-01-01T${workinghours.end_time}`);
                              const diffMs = end - start;
                              const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                              const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                              return (
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-xs font-medium">
                                  {diffHours > 0 ? `${diffHours}h ` : ''}{diffMinutes > 0 ? `${diffMinutes}m` : ''}
                                </span>
                              );
                            } catch {
                              return <span className="text-gray-500 italic">Invalid time</span>;
                            }
                          })()
                        ) : (
                          <span className="text-gray-500 italic">Cannot calculate</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="min-w-[180px]">
                        {renderBreakTimes(workinghours.break_times)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-sm text-gray-600">
                        <div className="flex items-center">
                          <CalendarIcon className="h-4 w-4 text-blue-500 mr-2" />
                          <span>{formatDate(getLatestUpdateDate(workinghours))}</span>
                        </div>
                        {getLatestUpdateDate(workinghours) && !workinghours.updated_at && workinghours.break_times?.length > 0 && (
                          <div className="text-xs text-gray-400 mt-1">
                            From break time
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectedWorkingHours(workinghours);
                            setDetailOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          aria-label="View Working Hours"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedWorkingHours(workinghours);
                            setUpdateOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all duration-200"
                          aria-label="Edit Working Hours"
                          title="Edit Schedule"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            const workingHoursId = workinghours?.id;
                            console.log('Delete button clicked with ID:', workingHoursId);
                            if (workingHoursId) {
                              handleDelete(workingHoursId);
                            } else {
                              console.error('No ID found for working hours:', workinghours);
                              toast.error('Cannot delete: Invalid working hours ID');
                            }
                          }}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          aria-label="Delete Working Hours"
                          title="Delete Schedule"
                          disabled={!workinghours?.id}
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
        {filteredData?.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-sm text-gray-700">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(currentPage * itemsPerPage, totalItems)}
                </span>{' '}
                of <span className="font-medium">{totalItems}</span> results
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
  );
};

export default WorkingHoursList;
