
import React from 'react';
import { useSelector } from 'react-redux';
import Cards from '../components/Cards.jsx';
import RecentAppointmentsTable from '../components/RecentAppointmentsTable';
import AppointmentList from '../components/AppointmentList';
import MedicalGraph from '../components/MedicalGraph';

const DoctorDashboard = () => {
  const user = useSelector((state) => state.auth.user);

  return (
    <div className="p-0 animate-fade-in">
      <div className="space-y-2">
        <div className="bg-white rounded-lg shadow-sm py-2 px-4">
          <h1 className="text-base font-bold text-gray-900 uppercase">
            Welcome back, Dr. {user?.first_name || user?.username}
          </h1>
          <p className="text-sm text-gray-600">
            {user?.role === 'admin' ? 'Administrator Dashboard' : 'Doctor Dashboard'}
          </p>
        </div>
        
        <Cards />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RecentAppointmentsTable />
          <MedicalGraph />
        </div>
        
        <AppointmentList />
      </div>
    </div>
  );
};

export default React.memo(DoctorDashboard);
