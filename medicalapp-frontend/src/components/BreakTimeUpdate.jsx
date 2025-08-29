import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import useClickOutside from "../hooks/useClickOutside";
import { useUpdateBreakTimeMutation } from "../store/slices/breakTimeApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { useGetWorkingHoursQuery } from "../store/slices/workingHoursApi";
import { showSuccess, showError, showLoading } from "../utils/toast";
import { toast } from "react-hot-toast";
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

const BreakTimeUpdate = ({ breakTime, closeModal }) => {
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
  const [doctorSearchTerm, setDoctorSearchTerm] = useState("");
  const [showDoctorDropdown, setShowDoctorDropdown] = useState(false);

  // Track initial data population
  const [initialDataSet, setInitialDataSet] = useState(false);

  // API queries and mutations
  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const { data: workingHours = [], isLoading: loadingWorkingHours } = useGetWorkingHoursQuery();
  const [updateBreakTime, { isLoading: isUpdating }] = useUpdateBreakTimeMutation();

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

  // Sanitize backend messages to avoid unsafe content in UI/toasts
  const sanitizeErrorMessage = useCallback((msg) => {
    if (!msg) return "An unexpected error occurred";
    try {
      return String(msg).replace(/[<>'"`]/g, "").slice(0, 300);
    } catch {
      return "An unexpected error occurred";
    }
  }, []);

  // Normalize time format for <input type="time">
  const normalizeTime = (time) => {
    if (!time) return "";
    // Handle formats like "12:00:00" or "12:00"
    const [hours, minutes] = time.split(":");
    return `${hours}:${minutes.padStart(2, "0")}`;
  };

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

  // Initialize form data
  useEffect(() => {
    if (breakTime && !initialDataSet) {
      console.log("Initial breakTime prop:", breakTime);
      const doctorId =
        typeof breakTime.doctor === "object"
          ? (breakTime.doctor.id || breakTime.doctor.user?.id || "").toString()
          : (breakTime.doctor || "").toString();
      const dayOfWeek =
        breakTime.day_of_week !== undefined && breakTime.day_of_week !== null
          ? breakTime.day_of_week.toString()
          : "";
      const startTime = normalizeTime(breakTime.start_time);
      const endTime = normalizeTime(breakTime.end_time);
      setFormData({
        doctor: doctorId,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        description: breakTime.description || "",
        is_active: breakTime.is_active !== undefined ? breakTime.is_active : true,
      });
      console.log("Initialized formData:", {
        doctor: doctorId,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        description: breakTime.description || "",
        is_active: breakTime.is_active !== undefined ? breakTime.is_active : true,
      });
      // Set doctor search term if doctors data is available
      if (doctors.length > 0) {
        const currentDoctor = doctors.find(
          (d) => (d.user?.id || d.id).toString() === doctorId
        );
        if (currentDoctor) {
          const firstName = currentDoctor.user?.first_name || currentDoctor.first_name || "";
          const lastName = currentDoctor.user?.last_name || currentDoctor.last_name || "";
          setDoctorSearchTerm(`Dr. ${firstName} ${lastName}`.trim());
        }
      }
      setInitialDataSet(true);
    }
  }, [breakTime, initialDataSet, doctors]);

  // Update doctor search term when doctors data loads
  useEffect(() => {
    if (initialDataSet && formData.doctor && doctors.length > 0) {
      const currentDoctor = doctors.find(
        (d) => (d.user?.id || d.id).toString() === formData.doctor
      );
      if (currentDoctor) {
        const firstName = currentDoctor.user?.first_name || currentDoctor.first_name || "";
        const lastName = currentDoctor.user?.last_name || currentDoctor.last_name || "";
        setDoctorSearchTerm(`Dr. ${firstName} ${lastName}`.trim());
      }
    }
  }, [doctors, initialDataSet, formData.doctor]);

  // Validation function
  const validateForm = useCallback(() => {
    const newErrors = {};

    if (!formData.doctor) {
      newErrors.doctor = "Doctor is required";
    }

    if (!formData.day_of_week && formData.day_of_week !== "0") {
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
        [name]: type === "checkbox" ? checked : value,
        ...(name === "day_of_week" && initialDataSet ? { start_time: "", end_time: "" } : {}),
      }));
      if (errors[name]) {
        setErrors((prev) => ({
          ...prev,
          [name]: undefined,
        }));
      }
    },
    [errors, initialDataSet]
  );

  const handleDoctorSearchChange = (e) => {
    setDoctorSearchTerm(e.target.value);
    setShowDoctorDropdown(e.target.value.length > 0);
    if (errors.doctor) {
      setErrors((prev) => ({
        ...prev,
        doctor: undefined,
      }));
    }
  };

  const handleDoctorSelect = (doctor) => {
    const doctorId = doctor.user?.id || doctor.id;
    setFormData((prev) => ({
      ...prev,
      doctor: doctorId.toString(),
      day_of_week: "",
      start_time: "",
      end_time: "",
    }));
    const firstName = doctor.user?.first_name || doctor.first_name || "";
    const lastName = doctor.user?.last_name || doctor.last_name || "";
    setDoctorSearchTerm(`Dr. ${firstName} ${lastName}`.trim());
    setShowDoctorDropdown(false);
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
      setTimeout(() => setShowDoctorDropdown(false), 200);
    }
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        setShowDoctorDropdown(false);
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
      const order = ["doctor_search", "day_of_week", "start_time", "end_time", "description"]; // map doctor_search -> doctor
      for (const field of order) {
        const errKey = field === "doctor_search" ? "doctor" : field;
        if (currentErrors[errKey]) {
          document.getElementsByName(field)[0]?.focus();
          break;
        }
      }
      showError("Please fix the errors in the form");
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

    console.log("Submitting payload:", formattedData);

    const loadingToastId = showLoading("Updating break time...");
    try {
      await updateBreakTime({ id: breakTime.id, ...formattedData }).unwrap();
      toast.dismiss(loadingToastId);
      showSuccess("Break time updated successfully!");
      closeModal();
    } catch (error) {
      toast.dismiss(loadingToastId);
      console.error("Submission error:", error, "Data:", error?.data);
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
        showError(sanitizeErrorMessage(error?.data?.message || "Failed to update break time."));
      }
    }
  };

  // Filtered doctors based on search query
  const filteredDoctors = useMemo(() => {
    const term = doctorSearchTerm.toLowerCase();
    return doctors.filter((doctor) => {
      const firstName = doctor.user?.first_name || doctor.first_name || "";
      const lastName = doctor.user?.last_name || doctor.last_name || "";
      return `${firstName} ${lastName}`.toLowerCase().includes(term);
    });
  }, [doctorSearchTerm, doctors]);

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
                Update Break Time
              </h3>
            </div>
            <button
              onClick={closeModal}
              className="p-2.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-xl transition-all duration-200"
              aria-label="Close modal"
              disabled={isUpdating}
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
                    value={doctorSearchTerm}
                    onChange={handleDoctorSearchChange}
                    onBlur={handleInputBlur}
                    onFocus={() => setShowDoctorDropdown(doctorSearchTerm.length > 0)}
                    placeholder={loadingDoctors ? "Loading doctors..." : "Search for a doctor"}
                    className={`${getInputClasses("doctor")} pl-10`}
                    aria-invalid={Boolean(errors.doctor && touched.doctor)}
                    aria-describedby={errors.doctor && touched.doctor ? "doctor-error" : undefined}
                    disabled={isUpdating || loadingDoctors}
                  />
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
                </div>
                {showDoctorDropdown && doctorSearchTerm && (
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
                          Dr. {doctor.first_name || doctor.user?.first_name || ""}{" "}
                          {doctor.last_name || doctor.user?.last_name || ""}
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
                      disabled={!formData.doctor || availableDays.length === 0 || isUpdating}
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
                      disabled={!selectedDayWorkingHours || isUpdating}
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
                      disabled={!selectedDayWorkingHours || isUpdating}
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
                      disabled={isUpdating}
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
                    disabled={isUpdating}
                  />
                  <label htmlFor="is_active" className="ml-2 text-sm font-medium text-gray-700">
                    Active
                  </label>
                  <span className="ml-2 text-xs text-gray-500">
                    (Uncheck to deactivate this break time)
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
                  <h4 className="text-sm font-medium text-blue-900 mb-1">Smart Break Time Update</h4>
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
                    {doctors.find((doctor) => doctor.id === parseInt(formData.doctor))?.first_name || ""}{" "}
                    {doctors.find((doctor) => doctor.id === parseInt(formData.doctor))?.last_name || ""}
                  </p>
                  <p>
                    <span className="font-medium">Day:</span>{" "}
                    {DAY_CHOICES.find((day) => day.value === parseInt(formData.day_of_week))?.label || ""}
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
              disabled={isUpdating}
              className="w-full sm:w-auto px-5 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={
                isUpdating ||
                !formData.doctor ||
                formData.day_of_week === "" ||
                !formData.start_time ||
                !formData.end_time ||
                !selectedDayWorkingHours
              }
              className="w-full sm:w-auto px-5 py-2 text-sm bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Updating...
                </>
              ) : (
                <>
                  <CalendarDaysIcon className="h-4 w-4" />
                  Update Break Time
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BreakTimeUpdate;
