import { useState, useEffect, useCallback } from "react";
import axios from "axios";

export default function CoordinatorStudents() {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courseOfferings, setCourseOfferings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [form, setForm] = useState({
    full_name: "",
    university_id: "",
    email: "",
    password: "",
    phone_number: "",
    department_id: "",
    status: "active"
  });

  const [enrollForm, setEnrollForm] = useState({
    course_offering_id: ""
  });

  // Get coordinator's info from token
  const getCoordinatorInfo = () => {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return {
          department_id: payload.department_id,
          role: payload.role
        };
      }
    } catch (error) {
      console.error("Error parsing token:", error);
    }
    return null;
  };

  // Fetch only students from coordinator's department - using useCallback to avoid dependency issues
  const fetchStudents = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const coordinatorInfo = getCoordinatorInfo();
      
      if (!coordinatorInfo) {
        alert("Authentication error");
        return;
      }

      // Get all students and filter by department on frontend
      const res = await axios.get("http://localhost:5000/api/students", {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      // Filter students by coordinator's department
      const departmentStudents = res.data.filter(student => 
        student.department_id === coordinatorInfo.department_id
      );
      
      setStudents(departmentStudents);
      setLoading(false);
    } catch (err) {
      console.log(err);
      alert("Error loading students");
      setLoading(false);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/departments");
      setDepartments(res.data);
    } catch (err) {
      console.log(err);
    }
  }, []);

  const fetchCourseOfferings = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/course_offerings");
      setCourseOfferings(res.data);
    } catch (err) {
      console.log(err);
    }
  }, []);

  useEffect(() => {
    // Fetch all data on component mount
    fetchStudents();
    fetchDepartments();
    fetchCourseOfferings();
  }, [fetchStudents, fetchDepartments, fetchCourseOfferings]);

  // Submit add/edit student - AUTO-SET department_id to coordinator's department
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const coordinatorInfo = getCoordinatorInfo();
      
      if (!coordinatorInfo) {
        alert("Authentication error");
        return;
      }

      // Always set department_id to coordinator's department
      const payload = { 
        ...form, 
        department_id: coordinatorInfo.department_id 
      };
      
      if (!payload.password) delete payload.password;

      if (editingStudent) {
        await axios.put(`http://localhost:5000/api/students/${editingStudent.id}`, payload, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        await axios.post("http://localhost:5000/api/students", payload, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }

      setShowModal(false);
      setEditingStudent(null);
      setForm({
        full_name: "",
        university_id: "",
        email: "",
        password: "",
        phone_number: "",
        department_id: "",
        status: "active"
      });
      fetchStudents();
      alert(editingStudent ? "Student updated!" : "Student added!");
    } catch (err) {
      alert(err.response?.data?.message || "Error saving student");
    }
  };

  const handleEdit = (st) => {
    setEditingStudent(st);
    setForm({
      full_name: st.full_name,
      university_id: st.university_id,
      email: st.email,
      password: "",
      phone_number: st.phone_number || "",
      department_id: st.department_id || "",
      status: st.status || "active"
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/students/${id}`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      fetchStudents();
      alert("Student deleted");
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete student");
    }
  };

  // Enroll modal controls
  const openEnrollModal = (student) => {
    setSelectedStudent(student);
    setEnrollForm({ course_offering_id: "" });
    setShowEnrollModal(true);
  };

  const handleEnroll = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      await axios.post("http://localhost:5000/api/enrollments", {
        student_id: selectedStudent.id,
        course_offering_id: enrollForm.course_offering_id
      }, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setShowEnrollModal(false);
      fetchStudents();
      alert("Student enrolled!");
    } catch (err) {
      alert(err.response?.data?.message || "Error enrolling student");
    }
  };

  const handleUnenroll = async (enrollmentId) => {
    if (!window.confirm("Remove this enrollment?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/enrollments/${enrollmentId}`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      fetchStudents();
      alert("Enrollment removed");
    } catch (err) {
      alert(err.response?.data?.message || "Cannot remove enrollment");
    }
  };

  const coordinatorInfo = getCoordinatorInfo();
  const departmentName = departments.find(d => d.id === coordinatorInfo?.department_id)?.department_name || "Your Department";

  if (!coordinatorInfo) {
    return (
      <div className="auth-error">
        <h2>Authentication Error</h2>
        <p>Unable to verify your credentials. Please log in again.</p>
      </div>
    );
  }

  if (coordinatorInfo.role !== 2) {
    return (
      <div className="access-denied">
        <h2>Access Denied</h2>
        <p>You must be a department coordinator to view this page.</p>
      </div>
    );
  }

  return (
    <div className="coordinator-students">
      <h1>Manage Students - {departmentName}</h1>

      <button
        onClick={() => {
          setEditingStudent(null);
          setForm({
            full_name: "",
            university_id: "",
            email: "",
            password: "",
            phone_number: "",
            department_id: coordinatorInfo.department_id, // Auto-set department
            status: "active"
          });
          setShowModal(true);
        }}
        className="add-student-btn"
      >
        + Add New Student
      </button>

      {loading ? (
        <p className="loading">Loading...</p>
      ) : (
        <table className="students-table">
          <thead>
            <tr className="table-header">
              <th>Name</th>
              <th>University ID</th>
              <th>Email</th>
              <th>Status</th>
              <th>Enrollments</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="table-row">
                <td>{s.full_name}</td>
                <td>{s.university_id}</td>
                <td>{s.email}</td>
                <td className="status-cell">
                  <span className={`status-badge ${s.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                    {s.status || "active"}
                  </span>
                </td>
                <td className="enrollments-cell">
                  {s.enrollments && s.enrollments.length ? (
                    <div className="enrollments-list">
                      {s.enrollments.map((en) => (
                        <div key={en.id} className="enrollment-item">
                          <b>{en.course_code}</b> — {en.course_name} ({en.semester_name})
                          <button
                            onClick={() => handleUnenroll(en.id)}
                            className="unenroll-btn"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="no-enrollments">No enrollments</span>
                  )}
                </td>

                <td className="actions-cell">
                  <button
                    onClick={() => handleEdit(s)}
                    className="edit-btn"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(s.id)}
                    className="delete-btn"
                  >
                    Delete
                  </button>

                  <button
                    onClick={() => openEnrollModal(s)}
                    className="enroll-btn"
                  >
                    Enroll
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Student Add/Edit Modal - HIDDEN DEPARTMENT SELECTOR */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingStudent ? "Edit Student" : "Add Student"}</h2>
            <p className="department-info"><strong>Department:</strong> {departmentName}</p>

            <form onSubmit={handleSubmit} className="student-form">
              <input 
                type="text" 
                placeholder="Full Name" 
                value={form.full_name} 
                onChange={(e)=>setForm({...form, full_name: e.target.value})} 
                required 
                className="form-input" 
              />
              <input 
                type="text" 
                placeholder="University ID (e.g. 202300001)" 
                value={form.university_id} 
                onChange={(e)=>setForm({...form, university_id: e.target.value})} 
                required 
                className="form-input" 
              />
              <input 
                type="email" 
                placeholder="Email" 
                value={form.email} 
                onChange={(e)=>setForm({...form, email: e.target.value})} 
                required 
                className="form-input" 
              />
              <input 
                type="password" 
                placeholder={editingStudent ? "New Password (leave blank to keep)" : "Password"} 
                value={form.password} 
                onChange={(e)=>setForm({...form, password: e.target.value})} 
                {...(!editingStudent ? { required: true } : {})} 
                className="form-input" 
              />
              <input 
                type="text" 
                placeholder="Phone Number" 
                value={form.phone_number} 
                onChange={(e)=>setForm({...form, phone_number: e.target.value})} 
                className="form-input" 
              />

              <select 
                value={form.status} 
                onChange={(e)=>setForm({...form, status: e.target.value})} 
                className="form-input"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              <div className="form-actions">
                <button type="submit" className="save-btn">Save</button>
                <button type="button" onClick={()=>setShowModal(false)} className="cancel-btn">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Enroll Modal */}
      {showEnrollModal && selectedStudent && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Enroll {selectedStudent.full_name}</h2>

            <form onSubmit={handleEnroll} className="enroll-form">
              <select 
                value={enrollForm.course_offering_id} 
                onChange={(e)=>setEnrollForm({...enrollForm, course_offering_id: e.target.value})} 
                required 
                className="form-input"
              >
                <option value="">Select Course Offering</option>
                {courseOfferings.map(co => (
                  <option key={co.id} value={co.id}>
                    {co.course_code} - {co.course_name} ({co.semester_name})
                  </option>
                ))}
              </select>

              <div className="form-actions">
                <button type="submit" className="save-btn">Enroll</button>
                <button type="button" onClick={() => setShowEnrollModal(false)} className="cancel-btn">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}