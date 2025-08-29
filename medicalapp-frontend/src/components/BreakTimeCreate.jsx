import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useCreateBreakTimeMutation } from "../store/slices/breakTimeApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetWorkingHoursQuery } from "../store/slices/workingHoursApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import { useSelector } from "react-redux";
import {
  XMarkIcon,
  CalendarDaysIcon,
  UserGroupIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";

const BreakTimeCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    doctor: "",
    day_of_week: "",
    start_time: "",
    end_time: "",
    description: "",
    is_active: true,
  });

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // API queries and mutations
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: workingHours = [], isLoading: loadingWorkingHours } = useGetWorkingHoursQuery();
  const [createBreakTime, { isLoading: isCreating }] = useCreateBreakTimeMutation();

  // Get authenticated user
  const { currentUser } = useSelector((state) => state.auth);

  // Day of week options
  const DAY_CHOICES = [
    { value: 0, label: "Monday" },
    { value: 1, label: "Tuesday" },
    { value: 2, label: "Wednesday" },
    { value: 3, label: "Thursday" },
    { value: 4, label: "Friday" },
    { value: 5, label: "Saturday" },
    { value: 6, label: "Sunday" },
  ];

  // Sanitize backend messages to avoid unsafe content in toasts
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>"'`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  // Get working hours for selected doctor
  const selectedDoctorWorkingHours = useMemo(() => {
    if (!formData.doctor) return [];
    return workingHours.filter(
      (wh) => wh.doctor === parseInt(formData.doctor) || wh.doctor?.id === parseInt(formData.doctor)
    );
  }, [workingHours, formData.doctor]);

  // Get available days for the selected doctor
  const availableDays = useMemo(() => {
    const workingDays = selectedDoctorWorkingHours.map((wh) => wh.day_of_week);
    return DAY_CHOICES.filter((day) => workingDays.includes(day.value));
  }, [selectedDoctorWorkingHours]);

  // Get working hours for selected day
  const selectedDayWorkingHours = useMemo(() => {
    if (!formData.doctor || formData.day_of_week === "") return null;
    return selectedDoctorWorkingHours.find(
      (wh) => wh.day_of_week === parseInt(formData.day_of_week)
    );
  }, [selectedDoctorWorkingHours, formData.day_of_week]);

  // Auto-select current user as doctor if they are a doctor
  useEffect(() => {
    if (currentUser && doctors.length > 0) {
      const currentUserAsDoctor = doctors.find(
        (doctor) => doctor.id === currentUser.id || doctor.user?.id === currentUser.id
      );
      if (currentUserAsDoctor) {
        const doctorId = currentUserAsDoctor.id || currentUserAsDoctor.user?.id;
        setFormData((prev) => ({
          ...prev,
          doctor: doctorId.toString(),
          day_of_week: "",
          start_time: "",
          end_time: "",
        }));
        setSearchQuery(
          `Dr. ${currentUserAsDoctor.first_name || currentUserAsDoctor.user?.first_name} ${
            currentUserAsDoctor.last_name || currentUserAsDoctor.user?.last_name
          }`
        );
      }
    }
  }, [currentUser, doctors]);

  // Update search query when doctor changes
  useEffect(() => {
    if (formData.doctor && doctors.length > 0) {
      const selectedDoctor = doctors.find((doctor) => doctor.id === parseInt(formData.doctor));
      if (selectedDoctor) {
        setSearchQuery(
          `Dr. ${selectedDoctor.first_name || selectedDoctor.user?.first_name} ${
            selectedDoctor.last_name || selectedDoctor.user?.last_name
          }`
        );
      } else {
        setSearchQuery("");
      }
    }
  }, [formData.doctor, doctors]);

  // Reset dependent fields when doctor or day changes
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      day_of_week: "",
      start_time: "",
      end_time: "",
    }));
    setTouched((prev) => ({
      ...prev,
      day_of_week: false,
      start_time: false,
      end_time: false,
    }));
  }, [formData.doctor]);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      start_time: "",
      end_time: "",
    }));
    setTouched((prev) => ({
      ...prev,
      start_time: false,
      end_time: false,
    }));
  }, [formData.day_of_week]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.doctor) {
      newErrors.doctor = "Doctor is required";
    }

    if (!formData.day_of_week && formData.day_of_week !== 0) {
      newErrors.day_of_week = "Day of week is required";
    } else if (!selectedDayWorkingHours) {
      newErrors.day_of_week = "No working hours set for this day";
    }

    if (!formData.start_time) {
      newErrors.start_time = "Start time is required";
    } else if (selectedDayWorkingHours && formData.start_time < selectedDayWorkingHours.start_time) {
      newErrors.start_time = `Start time must be after ${selectedDayWorkingHours.start_time}`;
    }

    if (!formData.end_time) {
      newErrors.end_time = "End time is required";
    } else if (selectedDayWorkingHours && formData.end_time > selectedDayWorkingHours.end_time) {
      newErrors.end_time = `End time must be before ${selectedDayWorkingHours.end_time}`;
    } else if (formData.start_time && formData.end_time <= formData.start_time) {
      newErrors.end_time = "End time must be after start time";
    }

    setErrors(newErrors);
    return newErrors;
  }, [formData, selectedDayWorkingHours]);

  // Helper function to get input classes
  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName] && touched[fieldName];
    return `
      w-full px-4 py-3 border rounded-lg text-gray-900 placeholder-gray-400 text-sm
      focus:outline-none focus:ring-2 focus:border-transparent transition-all duration-200
      ${hasError
        ? 'border-red-300 focus:ring-red-500 bg-red-50'
        : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500 bg-white'}
    `.trim();
  };

  // Event handlers
  const handleInputChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : name === "doctor" ? parseInt(value) || "" : value,
      }));
      if (errors[name]) {
        setErrors((prev) => ({
          ...prev,
          [name]: undefined,
        }));
      }
    },
    [errors]
  );

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setIsDropdownOpen(true);
    if (errors.doctor) {
      setErrors((prev) => ({
        ...prev,
        doctor: undefined,
      }));
    }
  };

  const handleDoctorSelect = (doctor) => {
    const doctorId = doctor.id || doctor.user?.id;
    setFormData((prev) => ({
      ...prev,
      doctor: doctorId.toString(),
      day_of_week: "",
      start_time: "",
      end_time: "",
    }));
    setSearchQuery(
      `Dr. ${doctor.first_name || doctor.user?.first_name} ${doctor.last_name || doctor.user?.last_name}`
    );
    setIsDropdownOpen(false);
    setTouched((prev) => ({
      ...prev,
      doctor: true,
    }));
  };

  const handleInputBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));
    if (name === "doctor_search") {
      setTimeout(() => setIsDropdownOpen(false), 200);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
        closeModal();
      }
    },
    [closeModal]
  );

  // Format time for display
  const formatTimeForDisplay = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const hour = parseInt(hours);
    const period = hour >= 12 ? "PM" : "AM";
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${period}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setTouched({
      doctor: true,
      day_of_week: true,
      start_time: true,
      end_time: true,
    });

    const currentErrors = validateForm();
    if (Object.keys(currentErrors).length > 0) {
      const order = ["doctor_search", "day_of_week", "start_time", "end_time"]; // doctor_search maps to doctor
      for (const field of order) {
        const errKey = field === "doctor_search" ? "doctor" : field;
        if (currentErrors[errKey]) {
          document.getElementsByName(field)[0]?.focus();
          break;
        }
      }
      return;
    }

    const formattedData = {
      doctor: parseInt(formData.doctor),
      day_of_week: parseInt(formData.day_of_week),
      start_time: formData.start_time,
      end_time: formData.end_time,
      description: formData.description.trim() || null,
      is_active: formData.is_active,
    };

    console.log("Submitting payload:", formattedData); // Log payload for debugging

    const loadingToastId = showLoading("Creating break time...");
    try {
      await createBreakTime(formattedData).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Break time created successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      if (error?.data && typeof error.data === "object") {
        if (error.data.non_field_errors) {
          showError(sanitizeErrorMessage(error.data.non_field_errors[0]));
        } else if (error.data.detail) {
          showError(sanitizeErrorMessage(error.data.detail));
        } else {
          const backendErrors = {};
          Object.keys(error.data).forEach((key) => {
            const raw = Array.isArray(error.data[key]) ? error.data[key][0] : error.data[key];
            backendErrors[key] = sanitizeErrorMessage(raw);
          });
          setErrors(backendErrors);
          showError("Please check the form for errors");
        }
      } else {
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to create break time."));
      }
    }
  };

  // Filtered doctors based on search query
  const filteredDoctors = useMemo(() => {
    const term = searchQuery.toLowerCase();
    return doctors.filter((doctor) => {
      const firstName = doctor.first_name || doctor.user?.first_name || "";
      const lastName = doctor.last_name || doctor.user?.last_name || "";
      return `${firstName} ${lastName}`.toLowerCase().includes(term);
    });
  }, [searchQuery, doctors]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm px-4 pt-16 pb-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onKeyDown={handleKeyDown}
    >
      <div
        ref={modalRef}
        className="bg-white w-full max-w-4xl max-h-[calc(100vh-8rem)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-100 rounded-xl border border-emerald-200">
                <CalendarDaysIcon className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 id="modal-title" className="text-lg font-semibold text-gray-900">
                Create Break Time
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isCreating}
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Doctor Selection */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <UserGroupIcon className="h-4 w-4" />
                Doctor Selection
              </h4>
              <div className="space-y-2 relative">
                <label htmlFor="doctor_search" className="block text-sm font-medium text-gray-700">
                  Doctor <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="doctor_search"
                    name="doctor_search"
                    type="text"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder={loadingDoctors ? "Loading doctors..." : "Search for a doctor"}
                    className={`${getInputClasses("doctor")} pl-10`}
                    aria-invalid={Boolean(errors.doctor && touched.doctor)}
                    aria-describedby={errors.doctor && touched.doctor ? "doctor-error" : undefined}
                    disabled={isCreating || loadingDoctors}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {isDropdownOpen && searchQuery && (
                  <div
                    ref={searchRef}
                    className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                  >
                    {filteredDoctors.length > 0 ? (
                      filteredDoctors.map((doctor) => (
                        <div
                          key={doctor.id}
                          onClick={() => handleDoctorSelect(doctor)}
                          className="px-4 py-2 hover:bg-emerald-50 cursor-pointer text-sm text-gray-900 flex items-center gap-2"
                        >
                          <UserGroupIcon className="h-4 w-4 text-emerald-600" />
                          Dr. {doctor.first_name || doctor.user?.first_name}{" "}
                          {doctor.last_name || doctor.user?.last_name}
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        No doctors found
                      </div>
                    )}
                  </div>
                )}
                {errors.doctor && touched.doctor && (
                  <p id="doctor-error" className="flex items-center gap-2 text-sm text-red-600">
                    <ExclamationTriangleIcon className="h-4 w-4" />
                    {errors.doctor}
                  </p>
                )}
              </div>
            </div>

            {/* Schedule Information */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                <ClockIcon className="h-4 w-4" />
                Schedule Information
              </h4>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label htmlFor="day_of_week" className="block text-sm font-medium text-gray-700">
                    Day of Week <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="day_of_week"
                      name="day_of_week"
                      value={formData.day_of_week}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      disabled={!formData.doctor || availableDays.length === 0 || isCreating}
                      className={`${getInputClasses("day_of_week")} pl-10`}
                      aria-invalid={Boolean(errors.day_of_week && touched.day_of_week)}
                      aria-describedby={errors.day_of_week && touched.day_of_week ? "day_of_week-error" : undefined}
                    >
                      <option value="">
                        {!formData.doctor
                          ? "Select doctor first"
                          : availableDays.length === 0
                          ? "No working days available"
                          : "Select day"}
                      </option>
                      {availableDays.map((day) => (
                        <option key={day.value} value={day.value}>
                          {day.label}
                        </option>
                      ))}
                    </select>
                    <CalendarDaysIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.day_of_week && touched.day_of_week && (
                    <p id="day_of_week-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.day_of_week}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="start_time" className="block text-sm font-medium text-gray-700">
                    Start Time <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="start_time"
                      type="time"
                      name="start_time"
                      value={formData.start_time}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      min={selectedDayWorkingHours?.start_time}
                      max={selectedDayWorkingHours?.end_time}
                      step="60"
                      className={`${getInputClasses("start_time")} pl-10`}
                      aria-invalid={Boolean(errors.start_time && touched.start_time)}
                      aria-describedby={errors.start_time && touched.start_time ? "start_time-error" : undefined}
                      disabled={!selectedDayWorkingHours || isCreating}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.start_time && touched.start_time && (
                    <p id="start_time-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.start_time}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <label htmlFor="end_time" className="block text-sm font-medium text-gray-700">
                    End Time <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="end_time"
                      type="time"
                      name="end_time"
                      value={formData.end_time}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      min={formData.start_time || selectedDayWorkingHours?.start_time}
                      max={selectedDayWorkingHours?.end_time}
                      step="60"
                      className={`${getInputClasses("end_time")} pl-10`}
                      aria-invalid={Boolean(errors.end_time && touched.end_time)}
                      aria-describedby={errors.end_time && touched.end_time ? "end_time-error" : undefined}
                      disabled={!selectedDayWorkingHours || isCreating}
                    />
                    <ClockIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                  </div>
                  {errors.end_time && touched.end_time && (
                    <p id="end_time-error" className="flex items-center gap-2 text-sm text-red-600">
                      <ExclamationTriangleIcon className="h-4 w-4" />
                      {errors.end_time}
                    </p>
                  )}
                </div>
                <div className="space-y-2 lg:col-span-3">
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                    Break Description
                  </label>
                  <div className="relative">
                    <textarea
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      onBlur={handleInputBlur}
                      rows={3}
                      placeholder="Optional description for the break (e.g., Lunch break, Meeting, etc.)"
                      className={`${getInputClasses("description")} pl-10 pt-3 resize-none`}
                      aria-invalid={Boolean(errors.description && touched.description)}
                      aria-describedby={errors.description && touched.description ? "description-error" : undefined}
                      disabled={isCreating}
                      maxLength={255}
                    />
                    <DocumentTextIcon className="h-5 w-5 text-gray-400 absolute left-3 top-3 pointer-events-none" />
                  </div>
                  <div className="flex justify-between items-center">
                    {errors.description && touched.description && (
                      <p id="description-error" className="flex items-center gap-2 text-sm text-red-600">
                        <ExclamationTriangleIcon className="h-4 w-4" />
                        {errors.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 ml-auto">
                      {formData.description.length}/255 characters
                    </p>
                  </div>
                </div>
                <div className="flex items-center lg:col-span-3">
                  <input
                    type="checkbox"
                    id="is_active"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleInputChange}
                    onBlur={handleInputBlur}
                    className="h-4 w-4 text-emerald-600 border-gray-300 rounded focus:ring-emerald-500 focus:ring-2"
                    disabled={isCreating}
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm font-medium text-gray-700">
                    Active
                  </label>
                  <span className="ml-2 text-xs text-gray-500">
                    (Uncheck to create an inactive break time)
                  </span>
                </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-200 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 rounded-lg flex-shrink-0">
                  <InformationCircleIcon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Break Time Creation</h4>
                  <p className="text-sm text-blue-800">
                    ✓ Real-time validation ✓ Accurate scheduling within working hours ✓ Comprehensive break details
                  </p>
                </div>
              </div>
            </div>

            {/* Break Time Preview */}
            {formData.doctor && formData.day_of_week !== "" && formData.start_time && formData.end_time && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <ClockIcon className="h-4 w-4" />
                  Break Time Preview
                </h4>
                <div className="text-sm text-gray-800 space-y-1">
                  <p className="font-medium">
                    {doctors.find((doctor) => doctor.id === parseInt(formData.doctor))?.first_name}{" "}
                    {doctors.find((doctor) => doctor.id === parseInt(formData.doctor))?.last_name}
                  </p>
                  <p>
                    <span className="font-medium">Day:</span>{" "}
                    {DAY_CHOICES.find((day) => day.value === parseInt(formData.day_of_week))?.label}
                  </p>
                  <p>
                    <span className="font-medium">Time:</span> {formatTimeForDisplay(formData.start_time)} -{" "}
                    {formatTimeForDisplay(formData.end_time)}
                  </p>
                  {formData.description && (
                    <p>
                      <span className="font-medium">Description:</span> {formData.description}
                    </p>
                  )}
                  <p>
                    <span className="font-medium">Status:</span> {formData.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              disabled={isCreating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={
                isCreating ||
                !formData.doctor ||
                !formData.day_of_week ||
                !formData.start_time ||
                !formData.end_time ||
                !selectedDayWorkingHours
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isCreating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Creating...
                </>
              ) : (
                <>
                  <CalendarDaysIcon className="h-4 w-4" />
                  Create Break Time
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakTimeCreate;
