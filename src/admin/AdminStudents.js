import { useState, useEffect } from "react";
import axios from "axios";
import "../styles/AdminStudents.css";

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    university_id: "",
    email: "",
    password: "",
    phone_number: "",
    department_id: "",
    status: "active"
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [studentsRes, deptsRes] = await Promise.all([
          axios.get("http://localhost:5000/api/students"),
          axios.get("http://localhost:5000/api/departments")
        ]);
        setStudents(studentsRes.data);
        setDepartments(deptsRes.data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching data:", err);
        alert("Error loading data");
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredStudents = students.filter(student => {
    const matchesSearch = searchTerm === "" || 
      student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.university_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDept = selectedDept === "all" || student.department_id === selectedDept;
    const matchesStatus = selectedStatus === "all" || student.status === selectedStatus;
    
    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingStudent) {
        await axios.put(`http://localhost:5000/api/students/${editingStudent.id}`, form);
        alert("Student updated!");
      } else {
        await axios.post("http://localhost:5000/api/students", form);
        alert("Student added!");
      }
      
      setShowModal(false);
      resetForm();
      
      const res = await axios.get("http://localhost:5000/api/students");
      setStudents(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Error saving student");
    }
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setForm({
      full_name: student.full_name,
      university_id: student.university_id,
      email: student.email,
      password: "",
      phone_number: student.phone_number || "",
      department_id: student.department_id,
      status: student.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/students/${id}`);
      alert("Student deleted!");
      const res = await axios.get("http://localhost:5000/api/students");
      setStudents(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete student");
    }
  };

  const resetForm = () => {
    setForm({
      full_name: "",
      university_id: "",
      email: "",
      password: "",
      phone_number: "",
      department_id: "",
      status: "active"
    });
    setEditingStudent(null);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedDept("all");
    setSelectedStatus("all");
  };

  return (
    <div className="admin-students-container">
      <div className="admin-students-header">
        <h1 className="page-title">Student Management</h1>
        <p className="page-subtitle">Manage student accounts, enrollments, and status</p>
      </div>
      
      <div className="students-controls">
        <div className="filter-section">
          <div className="search-container">
            <input
              type="text"
              placeholder="Search by name, ID, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <select 
              value={selectedDept} 
              onChange={(e) => setSelectedDept(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.department_name}</option>
              ))}
            </select>
          </div>
          
          <div className="filter-group">
            <select 
              value={selectedStatus} 
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          
          <button onClick={clearFilters} className="clear-filters-btn">
            Clear Filters
          </button>
        </div>
        
        <div className="action-section">
          <button 
            onClick={() => {
              resetForm();
              setShowModal(true);
            }} 
            className="add-student-btn"
          >
            <span className="btn-icon">+</span> Add New Student
          </button>
        </div>
      </div>

      <div className="students-stats">
        <div className="stat-card">
          <div className="stat-value">{students.length}</div>
          <div className="stat-label">Total Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{students.filter(s => s.status === 'active').length}</div>
          <div className="stat-label">Active Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{students.filter(s => s.status === 'inactive').length}</div>
          <div className="stat-label">Inactive Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {students.reduce((total, student) => total + (student.enrollment_count || 0), 0)}
          </div>
          <div className="stat-label">Total Enrollments</div>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading students...</p>
        </div>
      ) : (
        <div className="students-table-container">
          <table className="students-table">
            <thead>
              <tr className="table-header-row">
                <th className="table-header">Name</th>
                <th className="table-header">Student ID</th>
                <th className="table-header">Email</th>
                <th className="table-header">Department</th>
                <th className="table-header">Enrollments</th>
                <th className="table-header">Status</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr className="no-data-row">
                  <td colSpan="7" className="no-data-cell">
                    {searchTerm || selectedDept !== "all" || selectedStatus !== "all" 
                      ? "No students found matching your filters" 
                      : "No students found. Add your first student!"}
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => (
                  <tr key={student.id} className="table-data-row">
                    <td className="student-name-cell">
                      <div className="student-name">{student.full_name}</div>
                    </td>
                    <td className="student-id-cell">
                      <span className="student-id-badge">{student.university_id}</span>
                    </td>
                    <td className="student-email-cell">
                      <a href={`mailto:${student.email}`} className="student-email">
                        {student.email}
                      </a>
                    </td>
                    <td className="student-dept-cell">
                      <span className="dept-label">{student.department_name}</span>
                    </td>
                    <td className="enrollment-cell">
                      <span className={`enrollment-count ${student.enrollment_count ? 'has-enrollments' : 'no-enrollments'}`}>
                        {student.enrollment_count || 0}
                      </span>
                    </td>
                    <td className="status-cell">
                      <span className={`status-badge ${student.status}`}>
                        {student.status}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <div className="action-buttons">
                        <button 
                          onClick={() => handleEdit(student)} 
                          className="edit-student-btn"
                          title="Edit student"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDelete(student.id)} 
                          className="delete-student-btn"
                          title="Delete student"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="student-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingStudent ? "Edit Student" : "Add New Student"}</h2>
              <button 
                onClick={() => setShowModal(false)} 
                className="modal-close-btn"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="student-form">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="full_name" className="form-label">
                    Full Name *
                  </label>
                  <input
                    id="full_name"
                    type="text"
                    placeholder="Enter full name"
                    value={form.full_name}
                    onChange={e => setForm({...form, full_name: e.target.value})}
                    className="form-input"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="university_id" className="form-label">
                    University ID *
                  </label>
                  <input
                    id="university_id"
                    type="text"
                    placeholder="e.g., 20230001"
                    value={form.university_id}
                    onChange={e => setForm({...form, university_id: e.target.value})}
                    className="form-input"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    Email *
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="student@university.edu"
                    value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                    className="form-input"
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="password" className="form-label">
                    {editingStudent ? "New Password" : "Password *"}
                    {editingStudent && <span className="hint-text"> (leave blank to keep current)</span>}
                  </label>
                  <input
                    id="password"
                    type="password"
                    placeholder={editingStudent ? "Enter new password" : "Enter password"}
                    value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})}
                    className="form-input"
                    required={!editingStudent}
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="phone_number" className="form-label">
                    Phone Number
                  </label>
                  <input
                    id="phone_number"
                    type="text"
                    placeholder="+1 (555) 123-4567"
                    value={form.phone_number}
                    onChange={e => setForm({...form, phone_number: e.target.value})}
                    className="form-input"
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="department_id" className="form-label">
                    Department *
                  </label>
                  <select
                    id="department_id"
                    value={form.department_id}
                    onChange={e => setForm({...form, department_id: e.target.value})}
                    className="form-input"
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept.id} value={dept.id}>{dept.department_name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label htmlFor="status" className="form-label">
                    Status
                  </label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={e => setForm({...form, status: e.target.value})}
                    className="form-input"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              
              <div className="modal-actions">
                <button type="submit" className="modal-save-btn">
                  {editingStudent ? "Update Student" : "Create Student"}
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="modal-cancel-btn"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}