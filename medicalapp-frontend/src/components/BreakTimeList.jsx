import React, { useState } from "react";
import {
  useGetBreakTimesQuery,
  useDeleteBreakTimeMutation,
} from "../store/slices/breakTimeApi";

import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CalendarDaysIcon,
  UserIcon,
  ClockIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/solid";

import BreakTimeCreate from "./BreakTimeCreate";
import BreakTimeUpdate from "./BreakTimeUpdate";
import BreakTimeDetail from "./BreakTimeDetail";
import DeleteConfirmation from "./DeleteConfirmation";
import SearchAndFilter, { useSearchAndFilter } from "../hooks/SearchAndFilter";
import useDeleteConfirmation from "../hooks/useDeleteConfirmation";

const getDayName = (dayNum) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days[dayNum] || 'Unknown';
};

const BreakTimeList = () => {
  const {
    data: breakTimes,
    isLoading,
    error,
  } = useGetBreakTimesQuery();

  const [deleteBreakTime] = useDeleteBreakTimeMutation();
  const [selectBreakTime, setSelectBreakTime] = useState(null);
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isUpdateOpen, setUpdateOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Search and Filter functionality
  const {
    searchTerm,
    setSearchTerm,
    filteredData,
  } = useSearchAndFilter(
    breakTimes || [],
    [
      "day_of_week",
      "doctor_name",
      "day_of_week_display",
      "start_time",
      "end_time",
      "description",
      "is_active",
    ]
  );

  // Pagination logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredData?.slice(indexOfFirstItem, indexOfLastItem) || [];
  const totalPages = Math.ceil(filteredData?.length / itemsPerPage) || 1;

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(Number(e.target.value));
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  // Delete confirmation hook
  const {
    isOpen: isDeleteOpen,
    isLoading: isDeleting,
    deleteConfig,
    openDeleteConfirmation,
    closeDeleteConfirmation,
    handleConfirmDelete,
  } = useDeleteConfirmation();

  const handleDelete = (breaktime) => {
    openDeleteConfirmation({
      title: "Delete Break Time",
      message: "Are you sure you want to delete this break time? This action cannot be undone.",
      itemName: `${breaktime.doctor_name} - ${breaktime.day_of_week_display}`,
      confirmText: "Delete Break Time",
      cancelText: "Cancel",
      loadingMessage: "Deleting break time…",
      successMessage: "Break time deleted successfully.",
      errorMessage: "Failed to delete break time.",
      onDelete: () => deleteBreakTime(breaktime.id).unwrap(),
    });
  };

  // Helper function to format status display
  const getStatusDisplay = (isActive) => {
    return isActive ? "Active" : "Inactive";
  };

  // Helper function to get status badge styling
  const getStatusBadgeClass = (isActive) => {
    return isActive
      ? "inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800"
      : "inline-flex px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800";
  };

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="bg-white rounded-xl p-4 border border-gray-50 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl flex items-center justify-center">
              <CalendarDaysIcon className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-600">Break Times</h1>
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
              className="btn-emerald inline-flex items-center text-sm justify-center gap-2"
              aria-label="Create Break Time"
            >
              <PlusIcon className="h-5 w-5" />
              <span>Add Break Time</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isCreateOpen && (
        <BreakTimeCreate closeModal={() => setCreateOpen(false)} />
      )}
      {isDetailOpen && (
        <BreakTimeDetail
          breakTime={selectBreakTime}
          onClose={() => setDetailOpen(false)}
        />
      )}
      {isUpdateOpen && (
        <BreakTimeUpdate
          breakTime={selectBreakTime}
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
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-gray-700 text-left">
              <tr>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Doctor</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Day</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Start Time</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">End Time</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Description</th>
                <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="px-4 py-4 text-right text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center text-gray-500">
                    Loading break times...
                  </td>
                </tr>
              ) : currentItems?.length > 0 ? (
                currentItems.map((breaktime) => (
                  <tr key={breaktime.id} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-white text-sm font-medium">
                            {(() => {
                              const doctorName = breaktime.doctor_name || 
                                (breaktime.doctor ? `${breaktime.doctor.first_name || ''} ${breaktime.doctor.last_name || ''}`.trim() : null);
                              return doctorName ? doctorName.charAt(0).toUpperCase() : 'D';
                            })()}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 font-normal capitalize">
                          {(() => {
                            if (breaktime.doctor_name) {
                              return `Dr. ${breaktime.doctor_name}`;
                            } else if (breaktime.doctor) {
                              const fullName = `${breaktime.doctor.first_name || ''} ${breaktime.doctor.last_name || ''}`.trim();
                              return fullName ? `Dr. ${fullName}` : 'Unknown Doctor';
                            } else {
                              return 'Unknown Doctor';
                            }
                          })()}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4" title={breaktime.day_of_week_display || breaktime.get_day_of_week_display || "N/A"}>
                      <div className="flex items-center">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <CalendarDaysIcon className="h-3 w-3 mr-1" />
                          {breaktime.day_of_week_display || breaktime.get_day_of_week_display || getDayName(breaktime.day_of_week) || "N/A"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4" title={breaktime.start_time || "N/A"}>
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-gradient-to-r from-amber-600 to-amber-700 rounded-lg flex items-center justify-center mr-3">
                          <ClockIcon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          {breaktime.start_time || "N/A"}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4" title={breaktime.end_time || "N/A"}>
                      <div className="flex items-center">
                        <div className="w-4 h-4 bg-gradient-to-r from-amber-600 to-amber-700 rounded-lg flex items-center justify-center mr-3">
                          <ClockIcon className="h-4 w-4 text-white" />
                        </div>
                        <div>
                          {breaktime.end_time || "N/A"}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 max-w-xs" title={breaktime.description || "No description"}>
                      {breaktime.description || "No description"}
                    </td>
                    <td className="px-4 py-4" title={getStatusDisplay(breaktime.is_active)}>
                      <span className={getStatusBadgeClass(breaktime.is_active)}>
                        {getStatusDisplay(breaktime.is_active)}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => {
                            setSelectBreakTime(breaktime);
                            setDetailOpen(true);
                          }}
                          aria-label="View Break Time Details"
                          className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
                          title="View Details"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectBreakTime(breaktime);
                            setUpdateOpen(true);
                          }}
                          aria-label="Edit Break Time"
                          className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all duration-200"
                          title="Edit"
                        >
                          <PencilSquareIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(breaktime)}
                          aria-label="Delete Break Time"
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all duration-200"
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-semibold text-gray-600">No break times found</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        {searchTerm
                          ? "Try adjusting your search terms."
                          : "Get started by creating a new break time."}
                      </p>
                      {!searchTerm && (
                        <div className="mt-6">
                          <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-emerald inline-flex items-center gap-2 text-sm"
                          >
                            <PlusIcon className="h-4 w-4" />
                            Add Break Time
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredData?.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
            <div className="flex items-center space-x-2 mb-4 sm:mb-0">
              <span className="text-sm text-gray-600">Items per page:</span>
              <select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                className="text-sm border border-gray-300 rounded-md px-6 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size} per page
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Showing <span className="font-medium">{indexOfFirstItem + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min(indexOfLastItem, filteredData.length)}
                </span>{' '}
                of <span className="font-medium">{filteredData.length}</span> results
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`p-1 rounded-md ${currentPage === 1 ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronLeftIcon className="h-5 w-5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => handlePageChange(page)}
                  className={`px-3 py-1 rounded-md text-sm ${currentPage === page ? 'bg-emerald-600 text-white' : 'text-gray-600 hover:bg-gray-200'}`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`p-1 rounded-md ${currentPage === totalPages ? 'text-gray-400 cursor-not-allowed' : 'text-gray-600 hover:bg-gray-200'}`}
              >
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BreakTimeList;
