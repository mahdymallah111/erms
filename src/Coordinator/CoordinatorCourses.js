import { useState, useEffect } from "react";
import axios from "axios";

export default function CoordinatorCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [form, setForm] = useState({
    course_code: "",
    course_name: "",
    credits: "",
    level: "",
    midterm_duration: "",
    final_duration: "",
  });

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

  const fetchCourses = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/coord/courses", {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setCourses(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error loading courses:", err);
      alert("Error loading courses: " + (err.response?.data?.message || err.message));
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      
      if (editingCourse) {
        await axios.put(`http://localhost:5000/api/coord/courses/${editingCourse.id}`, form, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        await axios.post("http://localhost:5000/api/coord/courses", form, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }
      
      setShowModal(false);
      setEditingCourse(null);
      setForm({
        course_code: "",
        course_name: "",
        credits: "",
        level: "",
        midterm_duration: "",
        final_duration: "",
      });
      fetchCourses();
      alert(editingCourse ? "Course updated!" : "Course added!");
    } catch (err) {
      alert(err.response?.data?.message || "Error saving course");
    }
  };

  const handleEdit = (course) => {
    setEditingCourse(course);
    setForm({
      course_code: course.course_code,
      course_name: course.course_name,
      credits: course.credits,
      level: course.level,
      midterm_duration: course.midterm_duration,
      final_duration: course.final_duration,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/coord/courses/${id}`, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      fetchCourses();
      alert("Course deleted");
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete – course may be used in offerings");
    }
  };

  const coordinatorInfo = getCoordinatorInfo();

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

  const departmentName = courses[0]?.department_name || "Your Department";

  return (
    <div className="coordinator-courses">
      <h1>Manage Courses - {departmentName}</h1>
      
      <button
        onClick={() => {
          setEditingCourse(null);
          setForm({
            course_code: "",
            course_name: "",
            credits: "",
            level: "",
            midterm_duration: "",
            final_duration: "",
          });
          setShowModal(true);
        }}
        className="add-course-btn"
      >
        + Add New Course
      </button>

      {loading ? (
        <p className="loading">Loading courses...</p>
      ) : courses.length === 0 ? (
        <p className="no-courses">No courses found for your department.</p>
      ) : (
        <table className="courses-table">
          <thead>
            <tr className="table-header">
              <th>Code</th>
              <th>Name</th>
              <th>Credits</th>
              <th>Level</th>
              <th>Midterm (min)</th>
              <th>Final (min)</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="table-row">
                <td>{c.course_code}</td>
                <td>{c.course_name}</td>
                <td className="text-center">{c.credits}</td>
                <td className="text-center">{c.level}</td>
                <td className="text-center">{c.midterm_duration}</td>
                <td className="text-center">{c.final_duration}</td>
                <td className="actions-cell">
                  <button 
                    onClick={() => handleEdit(c)} 
                    className="edit-btn"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={() => handleDelete(c.id)} 
                    className="delete-btn"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingCourse ? "Edit" : "Add"} Course</h2>
            <form onSubmit={handleSubmit} className="course-form">
              <input
                type="text"
                placeholder="Course Code (e.g. CSCI380)"
                value={form.course_code}
                onChange={(e) => setForm({ ...form, course_code: e.target.value })}
                required
                className="form-input"
              />
              <input
                type="text"
                placeholder="Course Name"
                value={form.course_name}
                onChange={(e) => setForm({ ...form, course_name: e.target.value })}
                required
                className="form-input"
              />
              <input
                type="number"
                placeholder="Credits"
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                required
                className="form-input"
              />
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                required
                className="form-input"
              >
                <option value="">Select Level</option>
                <option value="100">100</option>
                <option value="200">200</option>
                <option value="300">300</option>
                <option value="400">400</option>
              </select>
              <input
                type="number"
                placeholder="Midterm Duration (min)"
                value={form.midterm_duration}
                onChange={(e) => setForm({ ...form, midterm_duration: e.target.value })}
                required
                className="form-input"
              />
              <input
                type="number"
                placeholder="Final Duration (min)"
                value={form.final_duration}
                onChange={(e) => setForm({ ...form, final_duration: e.target.value })}
                required
                className="form-input"
              />
              <div className="form-actions">
                <button 
                  type="submit" 
                  className="save-btn"
                >
                  Save
                </button>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="cancel-btn"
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