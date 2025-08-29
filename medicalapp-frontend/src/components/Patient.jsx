import React from "react";

const patients = [
  {
    id: 1,
    name: "John Doe",
    age: 34,
    gender: "Male",
    contact: "123-456-7890",
    doctor: "Dr. Emily Carter",
    status: "Active",
  },
  {
    id: 2,
    name: "Jane Smith",
    age: 28,
    gender: "Female",
    contact: "987-654-3210",
    doctor: "Dr. Mark Johnson",
    status: "Inactive",
  },
  {
    id: 3,
    name: "Michael Brown",
    age: 45,
    gender: "Male",
    contact: "555-123-4567",
    doctor: "Dr. Susan Lee",
    status: "Active",
  },
  {
    id: 4,
    name: "Joe John",
    age: 29,
    gender: "Male",
    contact: "575-183-4567",
    doctor: "Dr. Christoph Lee",
    status: "Active",
  },
  {
    id: 5,
    name: "Lina Brown",
    age: 35,
    gender: "Female",
    contact: "275-193-4767",
    doctor: "Dr. Henry Pierre",
    status: "Active",
  },
];

const Patient = () => {
  const handleEdit = (id) => {
    console.log("Edit patient:", id);
  };

  const handleView = (id) => {
    console.log("View patient:", id);
  };

  return (
    <div className="mt-0">
      <h3 className="text-base font-semibold mb-2">Patients List</h3>
      <div className="overflow-x-auto bg-white rounded shadow-md border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Patient ID</th>
              <th className="px-6 py-3">Name</th>
              <th className="px-6 py-3">Age</th>
              <th className="px-6 py-3">Gender</th>
              <th className="px-6 py-3">Contact</th>
              <th className="px-6 py-3">Doctor</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {patients.map((patient) => (
              <tr
                key={patient.id}
                className="hover:bg-gray-50 transition-colors duration-200"
              >
                <td className="px-6 py-4 font-medium text-gray-800">
                  {patient.id}
                </td>
                <td className="px-6 py-4">{patient.name}</td>
                <td className="px-6 py-4">{patient.age}</td>
                <td className="px-6 py-4">{patient.gender}</td>
                <td className="px-6 py-4">{patient.contact}</td>
                <td className="px-6 py-4">{patient.doctor}</td>
                <td className="px-6 py-4">
                  <span
                    className={`inline-block px-2 py-1 text-xs rounded-full ${
                      patient.status === "Active"
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                    }`}
                  >
                    {patient.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-center space-x-2">
                  <button
                    onClick={() => handleView(patient.id)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-600 rounded hover:bg-blue-200"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleEdit(patient.id)}
                    className="px-3 py-1 text-xs bg-yellow-100 text-yellow-600 rounded hover:bg-yellow-200"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Patient;
