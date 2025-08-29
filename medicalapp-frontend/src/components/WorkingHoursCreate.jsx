import React, { useState, useRef, useCallback, useEffect } from "react";
import { useCreateWorkingHourMutation } from "../store/slices/workingHoursApi";
import { useGetDoctorsQuery } from "../store/slices/doctorApi";
import { toast } from "react-hot-toast";
import useClickOutside from "../hooks/useClickOutside";
import {
  XMarkIcon,
  ClockIcon,
  UserGroupIcon,
  CalendarIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

// Days of the week for the dropdown
const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const WorkingHoursCreate = ({ closeModal }) => {
  const modalRef = useRef(null);
  const searchRef = useRef(null);
  useClickOutside(modalRef, closeModal);

  // Form state
  const [formData, setFormData] = useState({
    doctor: "",
    day_of_week: "",
    start_time: "09:00",
    end_time: "17:00",
  });

  // Time slots state
  const [timeSlots, setTimeSlots] = useState([
    { day_of_week: 0, start_time: "09:00", end_time: "17:00" }
  ]);

  // Validation states
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { data: doctors = [], isLoading: loadingDoctors } = useGetDoctorsQuery();
  const [createWorkingHours, { isLoading: isCreating }] = useCreateWorkingHourMutation();

  // Filter doctors based on search query
  const filteredDoctors = doctors.filter(
    (doctor) =>
      `${doctor.first_name} ${doctor.last_name}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      doctor.specialization?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when field is edited
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined,
      }));
    }
  };

  // Handle time slot changes
  const handleTimeSlotChange = (index, field, value) => {
    const newTimeSlots = [...timeSlots];
    newTimeSlots[index] = {
      ...newTimeSlots[index],
      [field]: field === 'day_of_week' ? daysOfWeek.indexOf(value) : value
    };
    setTimeSlots(newTimeSlots);
  };

  // Add a new time slot
  const addTimeSlot = () => {
    setTimeSlots([
      ...timeSlots,
      { day_of_week: 0, start_time: "09:00", end_time: "17:00" },
    ]);
  };

  // Remove a time slot
  const removeTimeSlot = (index) => {
    if (timeSlots.length > 1) {
      const newTimeSlots = [...timeSlots];
      newTimeSlots.splice(index, 1);
      setTimeSlots(newTimeSlots);
    }
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      // Prepare the data for the API
      const workingHoursData = {
        doctor: formData.doctor,
        is_active: true,
        items: timeSlots.map((slot) => ({
          day_of_week: typeof slot.day_of_week === 'number' 
            ? slot.day_of_week 
            : daysOfWeek.indexOf(slot.day_of_week),
          start_time: slot.start_time,
          end_time: slot.end_time,
        })),
      };

      // Call the API
      await createWorkingHours(workingHoursData).unwrap();
      
      // Show success message and close the modal
      toast.success("Horaires créés avec succès");
      closeModal();
    } catch (error) {
      console.error("Error creating working hours:", error);
      toast.error(
        error?.data?.message || "Une erreur est survenue lors de la création des horaires"
      );
    }
  };

  // Form validation
  const validateForm = () => {
    const newErrors = {};

    if (!formData.doctor) {
      newErrors.doctor = "Doctor is required";
    }

    // Validate each time slot
    timeSlots.forEach((slot, index) => {
      if (slot.day_of_week === "") {
        newErrors[`timeSlot_${index}_day`] = "Day is required";
      }
      if (!slot.start_time) {
        newErrors[`timeSlot_${index}_start`] = "Start time is required";
      }
      if (!slot.end_time) {
        newErrors[`timeSlot_${index}_end`] = "End time is required";
      } else if (slot.start_time && slot.end_time <= slot.start_time) {
        newErrors[`timeSlot_${index}_end`] = "End time must be after start time";
      }
    });

    return newErrors;
  };

  // Format time for display
  const formatTime = (timeString) => {
    if (!timeString) return '';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${period}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div 
        ref={modalRef}
        className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <ClockIcon className="h-6 w-6 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800">
                Create Working Hours
              </h2>
            </div>
            <button
              onClick={closeModal}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              aria-label="Close"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>

          {/* Doctor Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Doctor
              <span className="text-red-500 ml-1">*</span>
            </label>
            <div className="relative" ref={searchRef}>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserGroupIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="Search doctors..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onFocus={() => setIsDropdownOpen(true)}
                />
              </div>
              
              {/* Doctor dropdown */}
              {isDropdownOpen && (
                <div className="absolute z-10 mt-1 w-full bg-white shadow-lg max-h-60 rounded-md py-1 text-base ring-1 ring-black ring-opacity-5 overflow-auto focus:outline-none sm:text-sm">
                  {loadingDoctors ? (
                    <div className="px-4 py-2 text-gray-500">Loading doctors...</div>
                  ) : filteredDoctors.length > 0 ? (
                    filteredDoctors.map((doctor) => (
                      <div
                        key={doctor.id}
                        className={`px-4 py-2 hover:bg-gray-100 cursor-pointer ${
                          formData.doctor === doctor.id ? 'bg-emerald-50' : ''
                        }`}
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            doctor: doctor.id,
                          }));
                          setSearchQuery(`${doctor.first_name} ${doctor.last_name}`);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-medium mr-3">
                            {doctor.first_name.charAt(0)}{doctor.last_name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              Dr. {doctor.first_name} {doctor.last_name}
                            </div>
                            <div className="text-sm text-gray-500">
                              {doctor.specialization || 'General Practitioner'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-2 text-gray-500">No doctors found</div>
                  )}
                </div>
              )}
            </div>
            {errors.doctor && (
              <p className="mt-1 text-sm text-red-600">{errors.doctor}</p>
            )}
          </div>

          {/* Time Slots Section */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-800">Time Slots</h3>
              <button
                type="button"
                onClick={addTimeSlot}
                className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              >
                <PlusIcon className="-ml-0.5 mr-1.5 h-4 w-4" />
                Add Time Slot
              </button>
            </div>

            {timeSlots.map((slot, index) => (
              <div key={index} className="bg-gray-50 p-4 rounded-lg mb-4 relative">
                {timeSlots.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeTimeSlot(index)}
                    className="absolute top-2 right-2 text-gray-400 hover:text-red-500"
                    aria-label="Remove time slot"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Day of Week */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Day of Week <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full rounded-md border-gray-300 shadow-sm focus:border-emerald-500 focus:ring-emerald-500"
                      value={daysOfWeek[slot.day_of_week] || ''}
                      onChange={(e) => handleTimeSlotChange(index, 'day_of_week', e.target.value)}
                    >
                      <option value="">Select a day</option>
                      {daysOfWeek.map((day, i) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                    {errors[`timeSlot_${index}_day`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_day`]}</p>
                    )}
                  </div>

                  {/* Start Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Start Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="time"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        value={slot.start_time}
                        onChange={(e) => handleTimeSlotChange(index, 'start_time', e.target.value)}
                      />
                    </div>
                    {errors[`timeSlot_${index}_start`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_start`]}</p>
                    )}
                  </div>

                  {/* End Time */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      End Time <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="time"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500"
                        value={slot.end_time}
                        onChange={(e) => handleTimeSlotChange(index, 'end_time', e.target.value)}
                        min={slot.start_time}
                      />
                    </div>
                    {errors[`timeSlot_${index}_end`] && (
                      <p className="mt-1 text-sm text-red-600">{errors[`timeSlot_${index}_end`]}</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Form Actions */}
          <div className="mt-8 flex justify-end space-x-3">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
              disabled={isCreating}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50"
              disabled={isCreating || !formData.doctor || timeSlots.length === 0}
            >
              {isCreating ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating...
                </>
              ) : (
                'Create Schedule'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkingHoursCreate;
