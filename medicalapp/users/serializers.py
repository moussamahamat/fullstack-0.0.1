from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import (
    User, Doctor, Patient, Employee, Appointment, Hospital, Department,
    WorkingHours, BreakTime, DayOff, Config, ServiceType, AppointmentStatus,
    Prescription, Medication, LabResult, LabResultItem, Billing, BillingItem, Payment,
    InsuranceProvider, RecurringAppointment, AppointmentWaitlist,
    VitalSign, PatientAllergy, PatientAllergyItem, SurgicalHistory, SurgicalHistoryItem,
    ChronicCondition, ChronicConditionItem, FamilyMedicalHistory, FamilyMedicalHistoryItem, WorkingHoursItems
)
from .security import SecurityManager
import logging

logger = logging.getLogger(__name__)


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Get the user
        authenticate_kwargs = {
            self.username_field: attrs[self.username_field],
            'password': attrs['password'],
        }

        try:
            authenticate_kwargs['request'] = self.context['request']
        except KeyError:
            pass

        self.user = authenticate(**authenticate_kwargs)

        if not self.user:
            raise serializers.ValidationError('Invalid credentials')

        # Check if user is active
        if not self.user.is_active:
            raise serializers.ValidationError('User account is disabled')

        # Continue with token generation
        data = super().validate(attrs)

        # Add custom claims
        data['user'] = {
            'id': self.user.id,
            'email': self.user.email,
            'role': self.user.role,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
        }

        return data


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    confirm_password = serializers.CharField(write_only=True, required=False)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'created_at'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def validate(self, data):
        # Only run password checks if a non-empty password is provided (supports PATCH without password change)
        password = data.get('password', None)
        if isinstance(password, str):
            password = password.strip()

        if password:
            # Accept multiple common confirmation keys from frontend
            # Prefer validated data, but fall back to initial_data to support write-only fields being omitted by DRF
            confirm = data.get('confirm_password', None)
            if confirm is None and hasattr(self, 'initial_data'):
                for key in [
                    'confirm_password', 'confirmPassword', 'password_confirm',
                    'passwordConfirmation', 'password2', 'confirm', 'passwordConfirm'
                ]:
                    if key in self.initial_data:
                        confirm = self.initial_data.get(key)
                        break
            if isinstance(confirm, str):
                confirm = confirm.strip()

            if confirm in (None, ''):
                # Be lenient during updates: if confirm is missing/empty, assume it matches password
                confirm = password

            if password != confirm:
                # Field-specific error instead of generic non_field_errors
                raise serializers.ValidationError({'confirm_password': ["Passwords don't match."]})

            try:
                validate_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})

            # Put back the normalized password value
            data['password'] = password
            data['confirm_password'] = confirm

        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        user = User(**validated_data)
        if password:
            try:
                user.set_password(password)
            except ValidationError as e:
                # Normalize Django ValidationError from model password checks to DRF 400
                raise serializers.ValidationError({'password': e.messages})
        user.save()
        return user

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            try:
                instance.set_password(password)
            except ValidationError as e:
                # Normalize Django ValidationError from model password checks to DRF 400
                raise serializers.ValidationError({'password': e.messages})
        instance.save()
        return instance


class DoctorSerializer(UserSerializer):
    upcoming_appointments_count = serializers.SerializerMethodField()
    next_appointment = serializers.SerializerMethodField()
    department_name = serializers.SerializerMethodField()

    class Meta:
        model = Doctor
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'gender', 'date_of_birth', 'specialization', 'license_number', 'department', 'department_name', 'phone_number',
            'address', 'years_of_experience', 'consultation_fee', 'qualifications',
            'upcoming_appointments_count', 'next_appointment'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def create(self, validated_data):
        # Remove fields handled by password flow
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Extract doctor-specific fields
        doctor_specific = {}
        for f in ['specialization', 'license_number', 'department', 'years_of_experience',
                  'consultation_fee', 'qualifications']:
            if f in validated_data:
                doctor_specific[f] = validated_data.pop(f)

        # Create Doctor instance
        doctor = Doctor(**validated_data, **doctor_specific)
        if password:
            doctor.set_password(password)
        doctor.save()
        return doctor

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)

        # Update base fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Ensure doctor-specific fields use validated_data (not raw initial_data)
        for f in ['specialization', 'license_number', 'department', 'years_of_experience',
                  'consultation_fee', 'qualifications']:
            if f in validated_data:
                setattr(instance, f, validated_data.get(f))

        if password:
            instance.set_password(password)
        instance.save()
        return instance

    def get_upcoming_appointments_count(self, obj):
        return getattr(obj, 'upcoming_appointments_count', 0)

    def get_next_appointment(self, obj):
        return getattr(obj, 'next_appointment', None)

    def get_department_name(self, obj):
        """Get department name"""
        return obj.department.name if obj.department else None


class PatientSerializer(UserSerializer):
    upcoming_appointments_count = serializers.SerializerMethodField()
    last_appointment = serializers.SerializerMethodField()
    age = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'date_of_birth', 'gender', 'phone_number', 'address',
            'social_security_number', 'emergency_contact', 'blood_type',
            'allergies', 'medical_history', 'upcoming_appointments_count',
            'last_appointment', 'age'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }

    def create(self, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        patient = Patient(**validated_data)
        if password:
            try:
                patient.set_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})
        patient.save()
        return patient

    def update(self, instance, validated_data):
        validated_data.pop('confirm_password', None)
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            try:
                instance.set_password(password)
            except ValidationError as e:
                raise serializers.ValidationError({'password': e.messages})
        instance.save()
        return instance
    def get_upcoming_appointments_count(self, obj):
        return getattr(obj, 'upcoming_appointments_count', 0)

    def get_last_appointment(self, obj):
        return getattr(obj, 'last_appointment', None)

    def get_age(self, obj):
        if obj.date_of_birth:
            from datetime import date
            today = date.today()
            return today.year - obj.date_of_birth.year - ((today.month, today.day) < (obj.date_of_birth.month, obj.date_of_birth.day))
        return None


class EmployeeSerializer(UserSerializer):
    class Meta:
        model = Employee
        fields = [
            'id', 'email', 'first_name', 'last_name', 'role', 'password', 'confirm_password',
            'is_active', 'department', 'position', 'phone_number', 'address',
            'hire_date', 'salary', 'employee_id'
        ]
        extra_kwargs = {
            'password': {'write_only': True},
            'confirm_password': {'write_only': True},
        }


class AppointmentSerializer(serializers.ModelSerializer):
    status_display = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()
    service_type_name = serializers.SerializerMethodField()
    start_time_display = serializers.SerializerMethodField()
    end_time_display = serializers.SerializerMethodField()
    duration = serializers.SerializerMethodField()
    doctor_specialization = serializers.SerializerMethodField()
    confirmed_by_name = serializers.SerializerMethodField()
    cancelled_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = '__all__'

    def get_status_display(self, obj):
        """Get the human-readable status name"""
        if obj.status:
            return obj.status.name
        return 'pending'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"{obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_service_type_name(self, obj):
        """Get service type name"""
        if obj.service_type:
            return obj.service_type.name
        return 'General Consultation'

    def get_start_time_display(self, obj):
        """Get formatted start time"""
        if obj.start_time:
            return obj.start_time.strftime('%H:%M')
        return None

    def get_end_time_display(self, obj):
        """Get formatted end time"""
        if obj.end_time:
            return obj.end_time.strftime('%H:%M')
        return None

    def get_duration(self, obj):
        """Calculate appointment duration in minutes"""
        if obj.start_time and obj.end_time:
            from datetime import datetime, timedelta
            start = datetime.combine(datetime.min, obj.start_time)
            end = datetime.combine(datetime.min, obj.end_time)
            duration = end - start
            return int(duration.total_seconds() / 60)
        return None

    def get_doctor_specialization(self, obj):
        """Get doctor specialization"""
        if obj.doctor and hasattr(obj.doctor, 'specialization'):
            return obj.doctor.specialization
        try:
            from .models import Doctor
            doctor = Doctor.objects.get(id=obj.doctor.id)
            return doctor.specialization if doctor.specialization else None
        except:
            return None

    def get_confirmed_by_name(self, obj):
        """Get name of person who confirmed the appointment"""
        if obj.confirmed_by:
            return f"{obj.confirmed_by.first_name} {obj.confirmed_by.last_name}".strip()
        return None

    def get_cancelled_by_name(self, obj):
        """Get name of person who cancelled the appointment"""
        if obj.cancelled_by:
            return f"{obj.cancelled_by.first_name} {obj.cancelled_by.last_name}".strip()
        return None


class HospitalSerializer(serializers.ModelSerializer):
    class Meta:
        model = Hospital
        fields = '__all__'


class DepartmentSerializer(serializers.ModelSerializer):
    hospital_name = serializers.SerializerMethodField()
    head_of_department_name = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = '__all__'

    def get_hospital_name(self, obj):
        """Get hospital name"""
        return obj.hospital.name if obj.hospital else None

    def get_head_of_department_name(self, obj):
        """Get head of department full name"""
        if obj.headed_department:
            return f"{obj.headed_department.first_name} {obj.headed_department.last_name}".strip()
        return None


class WorkingHoursItemsSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkingHoursItems
        fields = ['day_of_week', 'start_time', 'end_time']

    def validate(self, data):
        if data['start_time'] >= data['end_time']:
            raise serializers.ValidationError("Start time must be before end time.")
        return data

class WorkingHoursSerializer(serializers.ModelSerializer):
    items = WorkingHoursItemsSerializer(many=True)

    class Meta:
        model = WorkingHours
        fields = ['doctor', 'is_active', 'items']

    def validate_doctor(self, value):
        if value.role != 'doctor':
            raise serializers.ValidationError("Working hours can only be assigned to doctors.")
        return value

    def create(self, validated_data):
        items_data = validated_data.pop('items', [])
        working_hours = WorkingHours.objects.create(**validated_data)
        
        # Create all time slots
        working_hours_items = []
        for item_data in items_data:
            working_hours_items.append(WorkingHoursItems(working_hours=working_hours, **item_data))
        
        if working_hours_items:
            WorkingHoursItems.objects.bulk_create(working_hours_items)
        
        # Refresh the instance to get the ID and related data
        working_hours.refresh_from_db()
        return working_hours

class BreakTimeSerializer(serializers.ModelSerializer):
    doctor_name = serializers.SerializerMethodField()
    day_of_week_display = serializers.SerializerMethodField()

    class Meta:
        model = BreakTime
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return None

    def get_day_of_week_display(self, obj):
        """Get formatted day of week display"""
        days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        return days[obj.day_of_week] if 0 <= obj.day_of_week <= 6 else obj.day_of_week


class DayOffSerializer(serializers.ModelSerializer):
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = DayOff
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return None


class ConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = Config
        fields = '__all__'


class ServiceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceType
        fields = '__all__'


class AppointmentStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentStatus
        fields = '__all__'


class MedicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medication
        fields = '__all__'


class LabResultItemSerializer(serializers.ModelSerializer):
    lab_result_test_code = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = LabResultItem
        fields = '__all__'

    def get_lab_result_test_code(self, obj):
        """Get the test code from the parent lab result."""
        return obj.lab_result.test_code if obj.lab_result else None

    def get_patient_name(self, obj):
        """Get the patient name from the parent lab result."""
        if obj.lab_result and obj.lab_result.patient:
            return f"{obj.lab_result.patient.first_name} {obj.lab_result.patient.last_name}"
        return None


class PrescriptionSerializer(serializers.ModelSerializer):
    medications = MedicationSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = Prescription
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def to_representation(self, instance):
        """Ensure medications are always included in the response."""
        data = super().to_representation(instance)
        # Force include medications even if empty
        if 'medications' not in data:
            data['medications'] = []
        return data


class LabResultSerializer(serializers.ModelSerializer):
    lab_result_items = LabResultItemSerializer(many=True, read_only=True)
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()
    doctor_specialization = serializers.SerializerMethodField()
    test_date_display = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()
    abnormal_items_count = serializers.SerializerMethodField()
    # Expose patient demographic fields directly for frontend convenience
    patient_date_of_birth = serializers.SerializerMethodField()
    patient_gender = serializers.SerializerMethodField()
    patient_phone_number = serializers.SerializerMethodField()
    patient_address = serializers.SerializerMethodField()
    patient_age = serializers.SerializerMethodField()
    # Expose hospital information (via doctor -> department -> hospital)
    hospital_name = serializers.SerializerMethodField()
    hospital_address = serializers.SerializerMethodField()
    hospital_email = serializers.SerializerMethodField()
    hospital_phone = serializers.SerializerMethodField()
    hospital_website = serializers.SerializerMethodField()
    hospital = serializers.SerializerMethodField()

    class Meta:
        model = LabResult
        fields = '__all__'

    def get_patient_name(self, obj):
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}"
        return None

    def get_doctor_name(self, obj):
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}"
        return None

    def get_patient_date_of_birth(self, obj):
        try:
            return obj.patient.date_of_birth if obj.patient else None
        except Exception:
            return None

    def get_patient_gender(self, obj):
        try:
            return obj.patient.gender if obj.patient else None
        except Exception:
            return None

    def get_patient_phone_number(self, obj):
        try:
            return obj.patient.phone_number if obj.patient else None
        except Exception:
            return None

    def get_patient_address(self, obj):
        try:
            return obj.patient.address if obj.patient else None
        except Exception:
            return None

    def get_patient_age(self, obj):
        try:
            dob = obj.patient.date_of_birth if obj.patient else None
            if dob:
                from datetime import date
                today = date.today()
                return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
            return None
        except Exception:
            return None

    # --- Hospital helpers ---
    def _get_hospital(self, obj):
        """Resolve hospital via doctor -> department -> hospital.
        Note: LabResult.doctor is a ForeignKey to User, while Doctor is a
        multi-table subclass of User. Accessing subclass fields (department)
        requires fetching the Doctor instance.
        """
        try:
            # First attempt: resolve hospital via the lab result's doctor (if any)
            doctor_instance = None
            doctor_user = getattr(obj, 'doctor', None)
            if doctor_user:
                # If we already have a Doctor instance attached to the User via inheritance
                # Django provides reverse accessor as lowercase subclass name: user.doctor
                if hasattr(doctor_user, 'doctor'):
                    doctor_instance = getattr(doctor_user, 'doctor', None)
                else:
                    # Fallback: fetch Doctor row by matching the same PK
                    from .models import Doctor
                    try:
                        doctor_instance = Doctor.objects.select_related('department__hospital').get(id=doctor_user.id)
                    except Doctor.DoesNotExist:
                        doctor_instance = None
            if hasattr(doctor_user, 'doctor') and doctor_user.doctor:
                doctor_instance = doctor_user.doctor
            if doctor_instance and doctor_instance.department and doctor_instance.department.hospital:
                return doctor_instance.department.hospital

            # Secondary fallback: infer hospital from patient's most recent appointment (like MedicalRecordSerializer)
            try:
                recent_appointment = obj.patient.patient_appointments.select_related('doctor').order_by('-date', '-start_time').first()
                if recent_appointment and recent_appointment.doctor:
                    # Try direct department on user
                    if hasattr(recent_appointment.doctor, 'department') and recent_appointment.doctor.department and recent_appointment.doctor.department.hospital:
                        return recent_appointment.doctor.department.hospital
                    # Otherwise resolve Doctor subclass
                    from .models import Doctor as DoctorModel
                    try:
                        appt_doctor = DoctorModel.objects.select_related('department__hospital').get(id=recent_appointment.doctor.id)
                        if appt_doctor.department and appt_doctor.department.hospital:
                            return appt_doctor.department.hospital
                    except DoctorModel.DoesNotExist:
                        pass
            except Exception:
                pass

            # Final fallback: use a default active hospital if present
            from .models import Hospital
            default_hospital = Hospital.objects.filter(is_active=True).first()
            if default_hospital:
                return default_hospital
        except Exception:
            pass
        return None

    def get_hospital_name(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.name if hospital else None

    def get_hospital_address(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.address if hospital else None

    def get_hospital_email(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.email if hospital else None

    def get_hospital_phone(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.phone if hospital else None

    def get_hospital_website(self, obj):
        hospital = self._get_hospital(obj)
        return hospital.website if hospital else None

    def get_hospital(self, obj):
        """Return full hospital object like in MedicalRecordSerializer"""
        try:
            hospital = self._get_hospital(obj)
            if hospital:
                return HospitalSerializer(hospital).data
            return None
        except Exception:
            return None

    def get_doctor_specialization(self, obj):
        """Get doctor specialization"""
        if obj.doctor and hasattr(obj.doctor, 'specialization'):
            return obj.doctor.specialization
        try:
            from .models import Doctor
            doctor = Doctor.objects.get(id=obj.doctor.id)
            return doctor.specialization if doctor.specialization else None
        except:
            return None

    def get_test_date_display(self, obj):
        """Get formatted test date"""
        if obj.created_at:
            return obj.created_at.strftime('%Y-%m-%d %H:%M')
        return None

    def get_total_items(self, obj):
        """Get total number of lab result items"""
        return obj.lab_result_items.count()

    def get_abnormal_items_count(self, obj):
        """Get count of abnormal results"""
        return obj.lab_result_items.filter(is_abnormal=True).count()

    def to_representation(self, instance):
        """Ensure lab_result_items are always included in the response."""
        data = super().to_representation(instance)
        # Force include lab_result_items even if empty
        if 'lab_result_items' not in data:
            data['lab_result_items'] = []
        return data


class BillingItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = BillingItem
        fields = ['id', 'billing', 'description', 'code', 'quantity', 'unit_price', 'discount', 'tax_rate', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class BillingSerializer(serializers.ModelSerializer):
    # Expose items as read-only list to mirror simple CRUD pattern
    items = BillingItemSerializer(many=True, read_only=True)
    hospital_details = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    patient_address = serializers.SerializerMethodField()
    patient_phone = serializers.SerializerMethodField()
    patient_email = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = Billing
        fields = '__all__'
        read_only_fields = ['id', 'amount', 'bill_number', 'paid_amount', 'created_at', 'updated_at']

    def get_hospital_details(self, obj):
        """Get hospital details from the first available hospital"""
        try:
            hospital = Hospital.objects.filter(is_active=True).first()
            if hospital:
                return HospitalSerializer(hospital).data
        except Exception:
            pass
        return None

    def get_patient_name(self, obj):
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return None

    def get_patient_address(self, obj):
        if obj.patient:
            return obj.patient.address
        return None

    def get_patient_phone(self, obj):
        if obj.patient:
            return obj.patient.phone_number
        return None

    def get_patient_email(self, obj):
        if obj.patient:
            return obj.patient.email
        return None

    def get_doctor_name(self, obj):
        if obj.appointment and obj.appointment.doctor:
            return f"Dr. {obj.appointment.doctor.first_name} {obj.appointment.doctor.last_name}".strip()
        return None


class PaymentSerializer(serializers.ModelSerializer):
    processed_by_name = serializers.SerializerMethodField()
    billing_patient_name = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = '__all__'

    def get_processed_by_name(self, obj):
        """Get processor full name"""
        if obj.processed_by:
            return f"{obj.processed_by.first_name} {obj.processed_by.last_name}".strip()
        return None

    def get_billing_patient_name(self, obj):
        """Get patient name from billing"""
        if obj.billing and obj.billing.patient:
            return f"{obj.billing.patient.first_name} {obj.billing.patient.last_name}".strip()
        return None


class InsuranceProviderSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = InsuranceProvider
        fields = '__all__'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return None


class RecurringAppointmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecurringAppointment
        fields = '__all__'


class AppointmentWaitlistSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppointmentWaitlist
        fields = '__all__'


class VitalSignSerializer(serializers.ModelSerializer):
    recorded_by_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    bmi = serializers.SerializerMethodField()
    measurement_date_display = serializers.SerializerMethodField()

    class Meta:
        model = VitalSign
        fields = '__all__'

    def get_recorded_by_name(self, obj):
        """Get name of person who recorded the vital signs"""
        if obj.recorded_by:
            return f"{obj.recorded_by.first_name} {obj.recorded_by.last_name}".strip()
        return 'Medical Staff'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_bmi(self, obj):
        """Calculate BMI if height and weight are available"""
        if obj.weight and obj.height:
            try:
                height_m = float(obj.height)
                weight_kg = float(obj.weight)
                if height_m > 0:
                    bmi = weight_kg / (height_m ** 2)
                    return round(bmi, 1)
            except (ValueError, ZeroDivisionError):
                pass
        return None

    def get_measurement_date_display(self, obj):
        """Get formatted measurement date"""
        if obj.measurement_date:
            return obj.measurement_date.strftime('%Y-%m-%d %H:%M')
        return None


# Import additional models for nested serializers
from .models import (
    User, Doctor, Patient, Employee, Appointment, Hospital, Department,
    WorkingHours, BreakTime, DayOff, Config, ServiceType, AppointmentStatus,
    Prescription, Medication, LabResult, LabResultItem, Billing, BillingItem, Payment,
    InsuranceProvider, RecurringAppointment, AppointmentWaitlist,
    VitalSign, PatientAllergy, PatientAllergyItem, SurgicalHistory, SurgicalHistoryItem,
    ChronicCondition, ChronicConditionItem, FamilyMedicalHistory, FamilyMedicalHistoryItem
)

class PatientAllergyItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PatientAllergyItem
        fields = '__all__'

class PatientAllergySerializer(serializers.ModelSerializer):
    allergy_items = PatientAllergyItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_allergies = serializers.SerializerMethodField()
    severe_allergies_count = serializers.SerializerMethodField()

    class Meta:
        model = PatientAllergy
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_allergies(self, obj):
        """Get total number of allergy items"""
        return obj.allergy_items.count()

    def get_severe_allergies_count(self, obj):
        """Get count of severe allergies"""
        return obj.allergy_items.filter(severity='severe').count()

    def to_representation(self, instance):
        """Ensure items are always included in the response."""
        data = super().to_representation(instance)
        # Force include items even if empty
        if 'allergy_items' not in data:
            data['allergy_items'] = []
        return data

class SurgicalHistoryItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurgicalHistoryItem
        fields = '__all__'

    def validate(self, data):
        """Custom validation for surgical history items."""
        # Ensure surgical_history exists if provided
        if 'surgical_history' in data and data['surgical_history']:
            try:
                if hasattr(data['surgical_history'], 'id'):
                    SurgicalHistory.objects.get(id=data['surgical_history'].id)
                else:
                    SurgicalHistory.objects.get(id=data['surgical_history'])
            except SurgicalHistory.DoesNotExist:
                raise serializers.ValidationError({'surgical_history': 'Surgical history does not exist.'})

        return data

class SurgicalHistorySerializer(serializers.ModelSerializer):
    items = SurgicalHistoryItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_surgeries = serializers.SerializerMethodField()
    recent_surgery = serializers.SerializerMethodField()

    class Meta:
        model = SurgicalHistory
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_surgeries(self, obj):
        """Get total number of surgeries"""
        return obj.items.count()

    def get_recent_surgery(self, obj):
        """Get most recent surgery date"""
        recent_item = obj.items.order_by('-procedure_date').first()
        if recent_item and recent_item.procedure_date:
            return recent_item.procedure_date.strftime('%Y-%m-%d')
        return None

    def validate(self, data):
        """Custom validation for surgical history."""
        # Ensure patient exists if provided
        if 'patient' in data and data['patient']:
            try:
                Patient.objects.get(id=data['patient'].id)
            except Patient.DoesNotExist:
                raise serializers.ValidationError({'patient': 'Patient does not exist.'})

        return data

    def to_representation(self, instance):
        """Ensure items are always included in the response."""
        data = super().to_representation(instance)
        # Force include items even if empty
        if 'items' not in data:
            data['items'] = []
        return data

class ChronicConditionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChronicConditionItem
        fields = '__all__'

class ChronicConditionSerializer(serializers.ModelSerializer):
    items = ChronicConditionItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_conditions = serializers.SerializerMethodField()
    severe_conditions_count = serializers.SerializerMethodField()

    class Meta:
        model = ChronicCondition
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_conditions(self, obj):
        """Get total number of chronic conditions"""
        return obj.items.count()

    def get_severe_conditions_count(self, obj):
        """Get count of severe conditions"""
        return obj.items.filter(severity='severe').count()

class FamilyMedicalHistoryItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FamilyMedicalHistoryItem
        fields = '__all__'

class FamilyMedicalHistorySerializer(serializers.ModelSerializer):
    items = FamilyMedicalHistoryItemSerializer(many=True, read_only=True)
    doctor_name = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    total_items = serializers.SerializerMethodField()
    deceased_count = serializers.SerializerMethodField()

    class Meta:
        model = FamilyMedicalHistory
        fields = '__all__'

    def get_doctor_name(self, obj):
        """Get doctor full name"""
        if obj.doctor:
            return f"Dr. {obj.doctor.first_name} {obj.doctor.last_name}".strip()
        return 'No doctor assigned'

    def get_patient_name(self, obj):
        """Get patient full name"""
        if obj.patient:
            return f"{obj.patient.first_name} {obj.patient.last_name}".strip()
        return 'Unknown Patient'

    def get_total_items(self, obj):
        """Get total number of family history items"""
        return obj.items.count()

    def get_deceased_count(self, obj):
        """Get count of deceased family members"""
        return obj.items.filter(is_deceased=True).count()


class AppointmentRescheduleSerializer(serializers.Serializer):
    """Serializer for rescheduling an appointment."""
    date = serializers.DateField(required=True)
    start_time = serializers.TimeField(required=True)
    end_time = serializers.TimeField(required=True)

    def validate(self, attrs):
        start = attrs['start_time']
        end = attrs['end_time']
        if start >= end:
            raise serializers.ValidationError({'end_time': ['End time must be after start time.']})
        return attrs


class MedicalRecordSerializer(serializers.ModelSerializer):
    """Comprehensive medical record serializer that combines all patient data"""
    appointments = AppointmentSerializer(many=True, read_only=True, source='patient_appointments')
    prescriptions = PrescriptionSerializer(many=True, read_only=True, source='patient_prescriptions')
    lab_results = LabResultSerializer(many=True, read_only=True, source='patient_lab_results')
    allergies = PatientAllergySerializer(many=True, read_only=True, source='patient_allergies')
    chronic_conditions = ChronicConditionSerializer(many=True, read_only=True)
    surgical_history = SurgicalHistorySerializer(many=True, read_only=True, source='surgical_histories')
    family_history = FamilyMedicalHistorySerializer(many=True, read_only=True, source='family_histories')
    insurance_provider = serializers.SerializerMethodField()
    vital_signs = VitalSignSerializer(many=True, read_only=True)
    doctors = serializers.SerializerMethodField()
    hospital = serializers.SerializerMethodField()
    age = serializers.SerializerMethodField()

    class Meta:
        model = Patient
        fields = [
            'id', 'first_name', 'last_name', 'date_of_birth', 'blood_type', 'phone_number', 'address', 'gender',
            'emergency_contact', 'social_security_number', 'allergies', 'medical_history', 'age',
            'insurance_provider', 'appointments', 'prescriptions', 'lab_results',
            'patient_allergies', 'chronic_conditions', 'surgical_history', 'family_history',
            'vital_signs', 'doctors', 'hospital', 'created_at', 'updated_at'
        ]

    def get_doctors(self, obj):
        """Get all doctors who have treated this patient"""
        logger.debug(f"Fetching doctors for patient: {obj.id}")
        try:
            # Get doctors from appointments
            appointment_doctors = User.objects.filter(
                role='doctor',
                doctor_appointments__patient=obj
            ).distinct()

            # Get doctors from prescriptions
            prescription_doctors = User.objects.filter(
                role='doctor',
                doctor_prescriptions__patient=obj
            ).distinct()

            # Get doctors from lab results
            lab_doctors = User.objects.filter(
                role='doctor',
                doctor_lab_results__patient=obj
            ).distinct()

            # Combine all doctors
            all_doctor_ids = set()
            for qs in [appointment_doctors, prescription_doctors, lab_doctors]:
                all_doctor_ids.update(qs.values_list('id', flat=True))

            if all_doctor_ids:
                doctors = User.objects.filter(id__in=all_doctor_ids, role='doctor')
                logger.debug(f"Found {doctors.count()} doctors")
                return DoctorSerializer(doctors, many=True).data

            logger.debug("No doctors found")
            return []
        except Exception as e:
            logger.error(f"Error fetching doctors for patient {obj.id}: {str(e)}")
            return []

    def get_insurance_provider(self, obj):
        """Get the patient's current valid insurance provider"""
        logger.debug(f"Fetching insurance provider for patient: {obj.id}")
        try:
            from django.utils import timezone
            insurance = obj.insurance_policies.filter(
                valid_until__gte=timezone.now().date()
            ).order_by('-valid_until').first()
            if insurance:
                logger.debug(f"Found valid insurance: {insurance.id}")
                return InsuranceProviderSerializer(insurance).data
            logger.debug("No valid insurance found")
            return None
        except Exception as e:
            logger.error(f"Error fetching insurance for patient {obj.id}: {str(e)}")
            return None

    def get_hospital(self, obj):
        """Get hospital information from the most recent appointment or system default"""
        logger.debug(f"Fetching hospital for patient: {obj.id}")
        try:
            # Try to get hospital from the most recent appointment
            recent_appointment = obj.patient_appointments.select_related(
                'doctor'
            ).order_by('-date', '-start_time').first()

            if recent_appointment and recent_appointment.doctor:
                # Check if the doctor is a Doctor instance and has a department
                try:
                    if hasattr(recent_appointment.doctor, 'department') and recent_appointment.doctor.department:
                        doctor_obj = recent_appointment.doctor
                        if doctor_obj.department and doctor_obj.department.hospital:
                            logger.debug(f"Found hospital from recent appointment: {doctor_obj.department.hospital.id}")
                            return HospitalSerializer(doctor_obj.department.hospital).data
                    else:
                        # Try to get Doctor model instance
                        try:
                            doctor_obj = Doctor.objects.get(id=recent_appointment.doctor.id)
                            if doctor_obj.department and doctor_obj.department.hospital:
                                logger.debug(f"Found hospital from doctor lookup: {doctor_obj.department.hospital.id}")
                                return HospitalSerializer(doctor_obj.department.hospital).data
                        except Doctor.DoesNotExist:
                            pass
                except Exception as e:
                    logger.debug(f"Error accessing doctor department: {str(e)}")

            # Fallback to the first active hospital in the system
            default_hospital = Hospital.objects.filter(is_active=True).first()
            if default_hospital:
                logger.debug(f"Using default hospital: {default_hospital.id}")
                return HospitalSerializer(default_hospital).data

            logger.debug("No hospital found")
            return None
        except Exception as e:
            logger.error(f"Error fetching hospital for patient {obj.id}: {str(e)}")
            return None

    def get_age(self, obj):
        """Calculate patient's age"""
        if obj.date_of_birth:
            from datetime import date
            today = date.today()
            return today.year - obj.date_of_birth.year - ((today.month, today.day) < (obj.date_of_birth.month, obj.date_of_birth.day))
        return None

    def to_representation(self, instance):
        """Override to add debugging and ensure all data is properly serialized"""
        logger.debug(f"Serializing medical record for patient: {instance.id}")
        try:
            ret = super().to_representation(instance)
            logger.debug(f"Successfully serialized medical record for patient: {instance.id}")
            return ret
        except Exception as e:
            logger.error(f"Error serializing medical record for patient {instance.id}: {str(e)}")
            raise
