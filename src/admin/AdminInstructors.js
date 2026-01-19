import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "../styles/AdminInstructors.css";

export default function AdminInstructors() {
  const [instructors, setInstructors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState(null);
  const [activeInstructorDetails, setActiveInstructorDetails] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [form, setForm] = useState({
    full_name: "", university_id: "", email: "", password: "",
    phone_number: "", office_location: "", department_id: "", status: "active"
  });

  const token = localStorage.getItem("token");

  const fetchInstructors = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/admin/instructors", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setInstructors(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error loading instructors:", err);
      alert("Error loading instructors. Check console for details.");
    }
  }, [token]);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/departments");
      setDepartments(res.data);
    } catch (err) {
      console.error("Error loading departments:", err);
    }
  }, []);

  const fetchInstructorDetails = useCallback(async (instructorId) => {
    try {
      const res = await axios.get(
        `http://localhost:5000/api/admin/instructors/${instructorId}/details`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      return res.data;
    } catch (err) {
      console.error("Error fetching instructor details:", err);
      throw err;
    }
  }, [token]);

  useEffect(() => {
    fetchInstructors();
    fetchDepartments();
  }, [fetchInstructors, fetchDepartments]);

  const filteredInstructors = instructors.filter(i =>
    i.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.university_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.department_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSave = async () => {
    try {
      if (!form.full_name || !form.university_id || !form.email || !form.department_id) {
        alert("Please fill all required fields");
        return;
      }

      if (!editingInstructor && !form.password) {
        alert("Password is required for new instructor");
        return;
      }

      const apiUrl = editingInstructor
        ? `http://localhost:5000/api/admin/instructors/${editingInstructor.id}`
        : "http://localhost:5000/api/admin/instructors";

      const method = editingInstructor ? "put" : "post";

      await axios[method](apiUrl, form, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setShowModal(false);
      setEditingInstructor(null);
      setForm({
        full_name: "", university_id: "", email: "", password: "",
        phone_number: "", office_location: "", department_id: "", status: "active"
      });
      fetchInstructors();
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Error saving instructor";
      alert(errorMsg);
      console.error("Save error:", err);
    }
  };

  const handleEdit = (ins) => {
    setEditingInstructor(ins);
    setForm({
      full_name: ins.full_name || "",
      university_id: ins.university_id || "",
      email: ins.email || "",
      password: "",
      phone_number: ins.phone_number || "",
      office_location: ins.office_location || "",
      department_id: ins.department_id || "",
      status: ins.status || "active"
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this instructor?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/admin/instructors/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchInstructors();
    } catch (err) {
      const errorMsg = err.response?.data?.message || "Cannot delete instructor";
      alert(errorMsg);
    }
  };

  const handleViewDetails = async (instructor) => {
    setLoadingDetails(true);
    try {
      const data = await fetchInstructorDetails(instructor.id);
      setActiveInstructorDetails(data);
      setShowDetailsModal(true);
    } catch (err) {
      alert("Error loading instructor details: " + (err.response?.data?.message || err.message));
    } finally {
      setLoadingDetails(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString();
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="admin-instructors-page">
      <div className="page-header">
        <h1>Instructor Management</h1>
        <div className="stats">
          <div className="stat">
            <strong>{instructors.length}</strong> Total Instructors
          </div>
          <div className="stat">
            <strong>
              {instructors.filter(i => i.status === "active").length}
            </strong> Active
          </div>
          <div className="stat">
            <strong>
              {instructors.reduce((sum, i) => sum + (i.courses_taught || 0), 0)}
            </strong> Total Sections
          </div>
        </div>
      </div>

      <div className="controls-bar">
        <input
          type="text"
          placeholder="Search by name, ID, email, or department..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <button 
          className="add-btn"
          onClick={() => {
            setEditingInstructor(null);
            setForm({
              full_name: "", university_id: "", email: "", password: "",
              phone_number: "", office_location: "", department_id: "", status: "active"
            });
            setShowModal(true);
          }}
        >
          + Add New Instructor
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading instructors...</div>
      ) : (
        <div className="table-container">
          <table className="instructors-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>University ID</th>
                <th>Email</th>
                <th>Department</th>
                <th>Sections</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredInstructors.length === 0 ? (
                <tr>
                  <td colSpan="8" className="no-data">
                    No instructors found matching your search
                  </td>
                </tr>
              ) : (
                filteredInstructors.map(ins => (
                  <tr key={ins.id} className={ins.status === "inactive" ? "inactive" : ""}>
                    <td>
                      <div className="instructor-name">
                        <strong>{ins.full_name}</strong>
                        {ins.office_location && (
                          <small>Office: {ins.office_location}</small>
                        )}
                      </div>
                    </td>
                    <td>{ins.university_id}</td>
                    <td>
                      <a href={`mailto:${ins.email}`} className="email-link">
                        {ins.email}
                      </a>
                    </td>
                    <td>
                      <span className="department-badge">
                        {ins.department_name || "—"}
                      </span>
                    </td>
                    <td>
                      <span className={`section-count ${ins.courses_taught > 0 ? "has-sections" : ""}`}>
                        {ins.courses_taught || 0}
                      </span>
                    </td>
                    <td>{ins.phone_number || "—"}</td>
                    <td>
                      <span className={`status-badge status-${ins.status}`}>
                        {ins.status || "active"}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button 
                          className="view-btn"
                          onClick={() => handleViewDetails(ins)}
                          title="View sections"
                          disabled={loadingDetails}
                        >
                          {loadingDetails && activeInstructorDetails?.instructor?.id === ins.id ? 
                            "Loading..." : "View Sections"}
                        </button>
                        <button 
                          className="edit-btn"
                          onClick={() => handleEdit(ins)}
                        >
                          Edit
                        </button>
                        <button 
                          className="delete-btn"
                          onClick={() => handleDelete(ins.id)}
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
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingInstructor ? "Edit Instructor" : "Add New Instructor"}</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input 
                    type="text" 
                    value={form.full_name}
                    onChange={e => setForm({...form, full_name: e.target.value})}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>University ID *</label>
                  <input 
                    type="text" 
                    value={form.university_id}
                    onChange={e => setForm({...form, university_id: e.target.value})}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>Email *</label>
                  <input 
                    type="email" 
                    value={form.email}
                    onChange={e => setForm({...form, email: e.target.value})}
                    required
                  />
                </div>
                
                <div className="form-group">
                  <label>
                    {editingInstructor ? "New Password (leave blank to keep current)" : "Password *"}
                  </label>
                  <input 
                    type="password" 
                    value={form.password}
                    onChange={e => setForm({...form, password: e.target.value})}
                    {...(!editingInstructor && { required: true })}
                  />
                </div>
                
                <div className="form-group">
                  <label>Phone Number</label>
                  <input 
                    type="tel" 
                    value={form.phone_number}
                    onChange={e => setForm({...form, phone_number: e.target.value})}
                  />
                </div>
                
                <div className="form-group">
                  <label>Office Location</label>
                  <input 
                    type="text" 
                    value={form.office_location}
                    onChange={e => setForm({...form, office_location: e.target.value})}
                  />
                </div>
                
                <div className="form-group">
                  <label>Department *</label>
                  <select 
                    value={form.department_id}
                    onChange={e => setForm({...form, department_id: e.target.value})}
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.department_name} ({d.department_code})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Status</label>
                  <select 
                    value={form.status}
                    onChange={e => setForm({...form, status: e.target.value})}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              
              <div className="modal-actions">
                <button type="submit" className="save-btn">
                  {editingInstructor ? "Update Instructor" : "Create Instructor"}
                </button>
                <button 
                  type="button" 
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailsModal && activeInstructorDetails && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content details-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Instructor Details</h2>
              <button className="close-btn" onClick={() => setShowDetailsModal(false)}>×</button>
            </div>
            
            <div className="instructor-info">
              <div className="info-row">
                <strong>Name:</strong> {activeInstructorDetails.instructor.full_name}
              </div>
              <div className="info-row">
                <strong>ID:</strong> {activeInstructorDetails.instructor.university_id}
              </div>
              <div className="info-row">
                <strong>Email:</strong> {activeInstructorDetails.instructor.email}
              </div>
              <div className="info-row">
                <strong>Department:</strong> {activeInstructorDetails.instructor.department_name}
              </div>
              <div className="info-row">
                <strong>Phone:</strong> {activeInstructorDetails.instructor.phone_number || "—"}
              </div>
              <div className="info-row">
                <strong>Office:</strong> {activeInstructorDetails.instructor.office_location || "—"}
              </div>
              <div className="info-row">
                <strong>Status:</strong> 
                <span className={`status-badge status-${activeInstructorDetails.instructor.status}`}>
                  {activeInstructorDetails.instructor.status}
                </span>
              </div>
              {activeInstructorDetails.stats && (
                <div className="info-row stats-row">
                  <strong>Statistics:</strong>
                  <div className="stats-details">
                    <span>Sections: {activeInstructorDetails.stats.totalSections}</span>
                    <span>Total Capacity: {activeInstructorDetails.stats.totalCapacity}</span>
                    <span>Enrolled: {activeInstructorDetails.stats.totalEnrolled}</span>
                    <span>Fill Rate: {activeInstructorDetails.stats.enrollmentRate}%</span>
                  </div>
                </div>
              )}
            </div>
            
            <div className="sections-section">
              <h3>Teaching Sections ({activeInstructorDetails.sections?.length || 0})</h3>
              
              {activeInstructorDetails.sections?.length > 0 ? (
                <div className="sections-list">
                  {activeInstructorDetails.sections.map(section => (
                    <div key={section.id} className="section-card">
                      <div className="section-header">
                        <strong>{section.course_code} - Section {section.section_number}</strong>
                        <span className="semester">{section.semester_name}</span>
                      </div>
                      <div className="section-details">
                        <div className="detail">
                          <span>Course:</span> {section.course_name}
                        </div>
                        <div className="detail">
                          <span>Credits:</span> {section.credits}
                        </div>
                        <div className="detail">
                          <span>Level:</span> {section.level}
                        </div>
                        <div className="detail">
                          <span>Department:</span> {section.department_name}
                        </div>
                        <div className="detail">
                          <span>Capacity:</span> {section.max_capacity} students
                        </div>
                        <div className="detail">
                          <span>Enrollment:</span> 
                          <span className={`enrollment ${section.enrolled_students > section.max_capacity ? "full" : ""}`}>
                            {section.enrolled_students} / {section.max_capacity}
                          </span>
                        </div>
                        <div className="detail">
                          <span>Semester:</span> {section.semester_name} ({formatDate(section.start_date)} - {formatDate(section.end_date)})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-sections">
                  No teaching assignments for this semester
                </div>
              )}
            </div>
            
            <div className="modal-actions">
              <button 
                className="close-btn"
                onClick={() => setShowDetailsModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}