// admin/AdminEnrollments.js
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "../styles/AdminEnrollments.css";

function AdminEnrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    student_id: "",
    section_id: ""
  });
  
  // Dropdown data
  const [students, setStudents] = useState([]);
  const [sections, setSections] = useState([]);
  
  // Search filters
  const [studentSearch, setStudentSearch] = useState("");
  const [sectionSearch, setSectionSearch] = useState("");
  
  // Stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    fullSections: 0
  });

  // Fetch functions wrapped in useCallback
  const fetchEnrollments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/enrollments");
      setEnrollments(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching enrollments:", err);
      alert("Error loading enrollments");
      setLoading(false);
    }
  }, []);

  const fetchStudents = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/enrollments/students?search=${studentSearch}`);
      setStudents(res.data);
    } catch (err) {
      console.error("Error fetching students:", err);
    }
  }, [studentSearch]);

  const fetchSections = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/enrollments/sections?search=${sectionSearch}`);
      setSections(res.data);
    } catch (err) {
      console.error("Error fetching sections:", err);
    }
  }, [sectionSearch]);

  // Update stats function
  const updateStats = useCallback((data, sectionsData) => {
    const activeStudents = [...new Set(data.map(e => e.student_id))].length;
    const fullSections = sectionsData.filter(s => s.available_seats <= 0).length;
    
    setStats({
      total: data.length,
      active: activeStudents,
      fullSections: fullSections
    });
  }, []);

  // Initial data fetch
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [enrollmentsRes, studentsRes, sectionsRes] = await Promise.all([
          axios.get("http://localhost:5000/api/enrollments"),
          axios.get("http://localhost:5000/api/enrollments/students?search="),
          axios.get("http://localhost:5000/api/enrollments/sections?search=")
        ]);
        
        setEnrollments(enrollmentsRes.data);
        setStudents(studentsRes.data);
        setSections(sectionsRes.data);
        updateStats(enrollmentsRes.data, sectionsRes.data);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching initial data:", err);
        alert("Error loading data");
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [updateStats]);

  // Handle search changes
  useEffect(() => {
    fetchStudents();
  }, [studentSearch, fetchStudents]);

  useEffect(() => {
    fetchSections();
  }, [sectionSearch, fetchSections]);

  // Update stats when enrollments or sections change
  useEffect(() => {
    if (enrollments.length > 0 || sections.length > 0) {
      updateStats(enrollments, sections);
    }
  }, [enrollments, sections, updateStats]);

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post("http://localhost:5000/api/enrollments", form);
      alert("Student enrolled successfully!");
      setShowForm(false);
      setForm({ student_id: "", section_id: "" });
      setStudentSearch("");
      setSectionSearch("");
      
      // Refresh data
      const [enrollmentsRes, sectionsRes] = await Promise.all([
        axios.get("http://localhost:5000/api/enrollments"),
        axios.get("http://localhost:5000/api/enrollments/sections?search=")
      ]);
      
      setEnrollments(enrollmentsRes.data);
      setSections(sectionsRes.data);
      updateStats(enrollmentsRes.data, sectionsRes.data);
    } catch (err) {
      alert(err.response?.data?.message || "Error enrolling student");
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    if (!window.confirm("Remove this enrollment?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/enrollments/${id}`);
      alert("Enrollment removed!");
      
      // Refresh data
      const [enrollmentsRes, sectionsRes] = await Promise.all([
        axios.get("http://localhost:5000/api/enrollments"),
        axios.get("http://localhost:5000/api/enrollments/sections?search=")
      ]);
      
      setEnrollments(enrollmentsRes.data);
      setSections(sectionsRes.data);
      updateStats(enrollmentsRes.data, sectionsRes.data);
    } catch (err) {
      alert(err.response?.data?.message || "Error removing enrollment");
    }
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Get selected student name
  const getSelectedStudentName = () => {
    const student = students.find(s => s.id === parseInt(form.student_id));
    return student ? student.full_name : "";
  };

  // Get selected section info
  const getSelectedSectionInfo = () => {
    const section = sections.find(s => s.id === parseInt(form.section_id));
    return section ? `${section.course_code} - Section ${section.section_number}` : "";
  };

  return (
    <div className="admin-enrollments-container">
      <div className="enrollments-header">
        <h1 className="page-title">Enrollment Management</h1>
        <p className="page-subtitle">Manage student course enrollments and section assignments</p>
      </div>
      
      {/* Stats Cards */}
      <div className="enrollments-stats">
        <div className="stat-card">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Enrollments</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.active}</div>
          <div className="stat-label">Active Students</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.fullSections}</div>
          <div className="stat-label">Full Sections</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{sections.length}</div>
          <div className="stat-label">Available Sections</div>
        </div>
      </div>

      {/* Controls */}
      <div className="enrollments-controls">
        <div className="controls-left">
          <button 
            onClick={() => setShowForm(true)} 
            className="add-enrollment-btn"
          >
            <span className="btn-icon">+</span> Enroll Student
          </button>
        </div>
      </div>

      {/* Enrollments Table */}
      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading enrollments...</p>
        </div>
      ) : (
        <div className="enrollments-table-container">
          <table className="enrollments-table">
            <thead>
              <tr className="table-header-row">
                <th className="table-header">Student</th>
                <th className="table-header">Course & Section</th>
                <th className="table-header">Department</th>
                <th className="table-header">Enrolled On</th>
                <th className="table-header">Status</th>
                <th className="table-header">Actions</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.length === 0 ? (
                <tr className="no-data-row">
                  <td colSpan="6" className="no-data-cell">
                    <div className="empty-state">
                      <div className="empty-icon">📚</div>
                      <h3>No Enrollments Found</h3>
                      <p>Start by enrolling a student in a course section</p>
                      <button 
                        onClick={() => setShowForm(true)} 
                        className="empty-action-btn"
                      >
                        + Enroll First Student
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                enrollments.map(enrollment => (
                  <tr key={enrollment.id} className="table-data-row">
                    <td className="student-cell">
                      <div className="student-info">
                        <div className="student-name">{enrollment.student_name}</div>
                        <div className="student-id">ID: {enrollment.university_id}</div>
                      </div>
                    </td>
                    <td className="course-cell">
                      <div className="course-info">
                        <div className="course-code">{enrollment.course_code}</div>
                        <div className="course-name">{enrollment.course_name}</div>
                        <div className="section-info">
                          <span className="section-badge">Section {enrollment.section_number}</span>
                          {enrollment.instructor_name && (
                            <span className="instructor-name">Instructor: {enrollment.instructor_name}</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="department-cell">
                      <span className="department-badge">{enrollment.student_department}</span>
                    </td>
                    <td className="date-cell">
                      <div className="enrollment-date">{formatDate(enrollment.enrolled_at)}</div>
                    </td>
                    <td className="status-cell">
                      <span className="status-badge active">Active</span>
                    </td>
                    <td className="actions-cell">
                      <button 
                        onClick={() => handleDelete(enrollment.id)} 
                        className="delete-enrollment-btn"
                        title="Remove enrollment"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Enrollment Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="enrollment-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Enroll Student in Section</h2>
              <button 
                onClick={() => setShowForm(false)} 
                className="modal-close-btn"
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="enrollment-form">
              {/* Student Selection */}
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-text">Select Student</span>
                    <span className="label-required">*</span>
                  </label>
                  <div className="search-wrapper">
                    <input
                      type="text"
                      placeholder="Search student by name or ID..."
                      value={studentSearch}
                      onChange={e => setStudentSearch(e.target.value)}
                      className="form-search-input"
                    />
                  </div>
                  <div className="select-wrapper">
                    <select
                      value={form.student_id}
                      onChange={e => setForm({...form, student_id: e.target.value})}
                      required
                      className="form-select"
                      size="6"
                    >
                      <option value="">Choose a student</option>
                      {students.map(student => (
                        <option key={student.id} value={student.id} className="student-option">
                          <div className="option-content">
                            <span className="option-name">{student.full_name}</span>
                            <span className="option-id">ID: {student.university_id}</span>
                          </div>
                        </option>
                      ))}
                    </select>
                    {students.length === 0 && studentSearch && (
                      <div className="no-results">No students found matching "{studentSearch}"</div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Section Selection */}
              <div className="form-section">
                <div className="form-group">
                  <label className="form-label">
                    <span className="label-text">Select Section</span>
                    <span className="label-required">*</span>
                  </label>
                  <div className="search-wrapper">
                    <input
                      type="text"
                      placeholder="Search section by course code or name..."
                      value={sectionSearch}
                      onChange={e => setSectionSearch(e.target.value)}
                      className="form-search-input"
                    />
                  </div>
                  <div className="select-wrapper">
                    <select
                      value={form.section_id}
                      onChange={e => setForm({...form, section_id: e.target.value})}
                      required
                      className="form-select"
                      size="6"
                    >
                      <option value="">Choose a section</option>
                      {sections.map(section => (
                        <option 
                          key={section.id} 
                          value={section.id}
                          disabled={section.available_seats <= 0}
                          className={`section-option ${section.available_seats <= 0 ? 'full' : ''}`}
                        >
                          <div className="option-content">
                            <div className="option-main">
                              <span className="option-course">{section.course_code}</span>
                              <span className="option-section">Section {section.section_number}</span>
                            </div>
                            <div className="option-details">
                              <span className="option-name">{section.course_name}</span>
                              <span className="option-seats">
                                ({section.enrolled_count || 0}/{section.max_capacity || 100} seats)
                              </span>
                              {section.available_seats <= 0 && (
                                <span className="option-full">FULL</span>
                              )}
                            </div>
                          </div>
                        </option>
                      ))}
                    </select>
                    {sections.length === 0 && sectionSearch && (
                      <div className="no-results">No sections found matching "{sectionSearch}"</div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Selected Info Preview */}
              {(form.student_id || form.section_id) && (
                <div className="selection-preview">
                  {form.student_id && (
                    <div className="preview-item">
                      <span className="preview-label">Selected Student:</span>
                      <span className="preview-value">
                        {getSelectedStudentName()}
                      </span>
                    </div>
                  )}
                  {form.section_id && (
                    <div className="preview-item">
                      <span className="preview-label">Selected Section:</span>
                      <span className="preview-value">
                        {getSelectedSectionInfo()}
                      </span>
                    </div>
                  )}
                </div>
              )}
              
              <div className="form-actions">
                <button type="submit" className="form-save-btn">
                  Enroll Student
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowForm(false);
                    setStudentSearch("");
                    setSectionSearch("");
                  }} 
                  className="form-cancel-btn"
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

export default AdminEnrollments;