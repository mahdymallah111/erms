// <DOCUMENT filename="AdminCourses.js">
import { useState, useEffect } from "react";
import axios from "axios";
import "../styles/AdminCourses.css";

export default function AdminCourses() {
  const [activeTab, setActiveTab] = useState("courses");
  const [offerings, setOfferings] = useState([]);
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [sections, setSections] = useState({}); // { offeringId: [sections] }
  const [loading, setLoading] = useState(true);
  const [allSections, setAllSections] = useState([]); // For sections tab

  // Filters
  const [search, setSearch] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");

  // Modals
  const [showOfferingModal, setShowOfferingModal] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showBulkSectionsModal, setShowBulkSectionsModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [selectedOffering, setSelectedOffering] = useState(null);

  // Forms
  const [offeringForm, setOfferingForm] = useState({
    course_id: "",
    semester_id: "",
    max_students: 100,
    status: "draft",
    sections: [{ section_number: "01", instructor_id: "", max_capacity: 30 }]
  });

  const [sectionForm, setSectionForm] = useState({
    section_number: "",
    instructor_id: "",
    max_capacity: 30
  });

  const [courseForm, setCourseForm] = useState({
    course_code: "",
    course_name: "",
    credits: 3,
    level: "100",
    midterm_duration: 90,
    final_duration: 120,
    department_id: ""
  });

  const [bulkSectionsForm, setBulkSectionsForm] = useState({
    offering_id: "",
    section_count: 1,
    base_capacity: 30
  });

  // Fetch all data
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      const [offeringsRes, coursesRes, instructorsRes, semestersRes] = await Promise.all([
        axios.get("http://localhost:5000/api/admin/course-offerings"),
        axios.get("http://localhost:5000/api/admin/courses"),
        axios.get("http://localhost:5000/api/instructors"),
        axios.get("http://localhost:5000/api/semesters")
      ]);
      
      setOfferings(offeringsRes.data);
      setCourses(coursesRes.data);
      setInstructors(instructorsRes.data);
      setSemesters(semestersRes.data);
      setLoading(false);
    } catch (err) {
      alert("Error loading data");
      setLoading(false);
    }
  };

  // Fetch sections for an offering
  const fetchSections = async (offeringId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/course-offerings/${offeringId}/sections`);
      setSections(prev => ({ ...prev, [offeringId]: response.data }));
      return response.data;
    } catch (err) {
      console.error("Error fetching sections:", err);
      return [];
    }
  };

  // Fetch all sections for sections tab
  const fetchAllSections = async () => {
    try {
      const response = await axios.get("http://localhost:5000/api/admin/sections");
      setAllSections(response.data);
    } catch (err) {
      console.error("Error fetching all sections:", err);
      setAllSections([]);
    }
  };

  // COURSE CRUD
  const handleSaveCourse = async () => {
    try {
      if (editingCourse) {
        await axios.put(`http://localhost:5000/api/admin/courses/${editingCourse.id}`, courseForm);
      } else {
        await axios.post("http://localhost:5000/api/admin/courses", courseForm);
      }
      setShowCourseModal(false);
      setEditingCourse(null);
      setCourseForm({
        course_code: "",
        course_name: "",
        credits: 3,
        level: "100",
        midterm_duration: 90,
        final_duration: 120,
        department_id: ""
      });
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving course");
    }
  };

  const handleDeleteCourse = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/admin/courses/${id}`);
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete course");
    }
  };

  // OFFERING CRUD
  const handleCreateOffering = async () => {
    try {
      // Filter out sections without instructor
      const validSections = offeringForm.sections.filter(s => s.instructor_id);
      
      if (validSections.length === 0) {
        alert("Please add at least one section with an instructor");
        return;
      }

      const response = await axios.post("http://localhost:5000/api/admin/course-offerings", {
        ...offeringForm,
        sections: validSections
      });

      alert(response.data.message);
      setShowOfferingModal(false);
      setOfferingForm({
        course_id: "",
        semester_id: "",
        max_students: 100,
        status: "draft",
        sections: [{ section_number: "01", instructor_id: "", max_capacity: 30 }]
      });
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || "Error creating offering");
    }
  };
// In handleUpdateStatus function:
const handleUpdateStatus = async (id, currentStatus) => {
  try {
    const newStatus = currentStatus === "published" ? "draft" : "published";
    
    // Get the current offering to preserve max_students
    const offering = offerings.find(o => o.id === id);
    
    await axios.put(`http://localhost:5000/api/admin/course-offerings/${id}`, {
      max_students: offering.max_students, // Include existing max_students
      status: newStatus
    });
    
    fetchAllData();
  } catch (err) {
    alert(err.response?.data?.message || "Error updating status");
  }
};

  const handleDeleteOffering = async (id) => {
    if (!window.confirm("Delete this course offering and all its sections?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/admin/course-offerings/${id}`);
      fetchAllData();
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete offering");
    }
  };

  // SECTION CRUD
  const handleAddSection = async () => {
    if (!sectionForm.section_number || !sectionForm.instructor_id) {
      alert("Please fill all required fields");
      return;
    }

    try {
      const offeringId = selectedOffering || sectionForm.offering_id;
      if (!offeringId) {
        alert("Please select an offering");
        return;
      }

      await axios.post(
        `http://localhost:5000/api/course-offerings/${offeringId}/sections`,
        {
          section_number: sectionForm.section_number,
          instructor_id: sectionForm.instructor_id,
          max_capacity: sectionForm.max_capacity
        }
      );
      
      alert("Section added successfully");
      setShowSectionModal(false);
      setSectionForm({ section_number: "", instructor_id: "", max_capacity: 30 });
      fetchSections(offeringId);
      if (activeTab === "sections") fetchAllSections();
    } catch (err) {
      alert(err.response?.data?.message || "Error adding section");
    }
  };

  const handleDeleteSection = async (sectionId, offeringId) => {
    if (!window.confirm("Delete this section?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/sections/${sectionId}`);
      alert("Section deleted successfully");
      fetchSections(offeringId);
      if (activeTab === "sections") fetchAllSections();
    } catch (err) {
      alert(err.response?.data?.message || "Cannot delete section");
    }
  };

  const handleUpdateSection = async (sectionId, offeringId, updates) => {
    try {
      await axios.put(`http://localhost:5000/api/sections/${sectionId}`, updates);
      alert("Section updated successfully");
      fetchSections(offeringId);
      if (activeTab === "sections") fetchAllSections();
    } catch (err) {
      alert("Error updating section");
    }
  };

  // BULK SECTIONS
  const handleCreateBulkSections = async () => {
    try {
      const { offering_id, section_count, base_capacity } = bulkSectionsForm;
      
      if (!offering_id || section_count < 1) {
        alert("Please select an offering and enter valid section count");
        return;
      }

      // Get existing sections to determine starting number
      const existingSections = await fetchSections(offering_id);
      const existingNumbers = existingSections.map(s => parseInt(s.section_number)).sort((a, b) => a - b);
      const startNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;

      // Prepare sections data
      const sectionsData = [];
      for (let i = 0; i < section_count; i++) {
        const sectionNumber = (startNumber + i).toString().padStart(2, '0');
        sectionsData.push({
          section_number: sectionNumber,
          instructor_id: null,
          max_capacity: base_capacity
        });
      }

      // Create sections in bulk
      const response = await axios.post("http://localhost:5000/api/admin/sections/bulk", {
        offering_id,
        sections_data: sectionsData
      });

      alert(response.data.message);
      setShowBulkSectionsModal(false);
      setBulkSectionsForm({
        offering_id: "",
        section_count: 1,
        base_capacity: 30
      });
      
      // Refresh data
      fetchSections(offering_id);
      if (activeTab === "sections") fetchAllSections();
    } catch (err) {
      alert(err.response?.data?.message || "Error creating sections");
    }
  };

  // Filter offerings
  const filteredOfferings = offerings.filter(o => {
    const matchesSearch = search === "" || 
      o.course_code.toLowerCase().includes(search.toLowerCase()) ||
      o.course_name.toLowerCase().includes(search.toLowerCase()) ||
      o.department_name.toLowerCase().includes(search.toLowerCase());
    
    const matchesSemester = selectedSemester === "" || o.semester_id === Number(selectedSemester);
    
    return matchesSearch && matchesSemester;
  });

  // Filter courses
  const filteredCourses = courses.filter(c => 
    search === "" ||
    c.course_code.toLowerCase().includes(search.toLowerCase()) ||
    c.course_name.toLowerCase().includes(search.toLowerCase())
  );

  // Filter sections for sections tab
  const filteredSections = allSections.filter(s => {
    if (search === "") return true;
    
    return (
      s.course_code.toLowerCase().includes(search.toLowerCase()) ||
      s.course_name.toLowerCase().includes(search.toLowerCase()) ||
      (s.instructor_name && s.instructor_name.toLowerCase().includes(search.toLowerCase())) ||
      s.section_number.includes(search)
    );
  });

  // Generate next section number
  const getNextSectionNumber = (offeringId) => {
    const existingSections = sections[offeringId] || [];
    const sectionNumbers = existingSections.map(s => parseInt(s.section_number)).sort((a, b) => a - b);
    
    if (sectionNumbers.length === 0) return "01";
    
    const lastNumber = sectionNumbers[sectionNumbers.length - 1];
    const nextNumber = lastNumber + 1;
    return nextNumber.toString().padStart(2, '0');
  };

  // Load sections when switching to sections tab
  useEffect(() => {
    if (activeTab === "sections" && offerings.length > 0) {
      fetchAllSections();
    }
  }, [activeTab, offerings]);

  return (
    <div className="admin-courses-page">
      <div className="page-header">
        <h1>Course Management</h1>
        <div className="tabs">
          <button 
            className={activeTab === "courses" ? "tab active" : "tab"} 
            onClick={() => setActiveTab("courses")}
          >
            Base Courses ({courses.length})
          </button>
          <button 
            className={activeTab === "offerings" ? "tab active" : "tab"} 
            onClick={() => setActiveTab("offerings")}
          >
            Course Offerings ({offerings.length})
          </button>
          <button 
            className={activeTab === "sections" ? "tab active" : "tab"} 
            onClick={() => setActiveTab("sections")}
          >
            Manage Sections ({allSections.length})
          </button>
        </div>
      </div>

      {/* Controls - Different for each tab */}
      <div className="controls">
        <div className="filter-controls">
          <input
            type="text"
            placeholder={
              activeTab === "sections" 
                ? "Search sections by course, instructor, or section number..." 
                : activeTab === "offerings"
                ? "Search offerings by course code, name, or department..."
                : "Search courses by code or name..."
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
          
          {activeTab === "offerings" && (
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="semester-select"
            >
              <option value="">All Semesters</option>
              {semesters.map(sem => (
                <option key={sem.id} value={sem.id}>
                  {sem.semester_name} {sem.is_current && "(Current)"}
                </option>
              ))}
            </select>
          )}
        </div>
        
        <div className="action-buttons">
          {activeTab === "courses" && (
            <button 
              className="add-btn"
              onClick={() => {
                setEditingCourse(null);
                setCourseForm({
                  course_code: "",
                  course_name: "",
                  credits: 3,
                  level: "100",
                  midterm_duration: 90,
                  final_duration: 120,
                  department_id: ""
                });
                setShowCourseModal(true);
              }}
            >
              + Add Course
            </button>
          )}
          
          {activeTab === "offerings" && (
            <>
              <button 
                className="add-btn"
                onClick={() => setShowOfferingModal(true)}
              >
                + Create Offering
              </button>
              <button 
                className="bulk-btn"
                onClick={() => setShowBulkSectionsModal(true)}
              >
                + Bulk Add Sections
              </button>
            </>
          )}
          
          {activeTab === "sections" && (
            <button 
              className="add-btn"
              onClick={() => {
                setShowSectionModal(true);
                setSelectedOffering("");
              }}
            >
              + Add Single Section
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading data...</div>
      ) : (
        <>
          {/* === COURSES TAB === */}
          {activeTab === "courses" && (
            <div className="tab-content">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Credits</th>
                    <th>Level</th>
                    <th>Department</th>
                    <th>Midterm/Final</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="empty-message">
                        {search ? "No courses found matching your search" : "No courses found"}
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.course_code}</strong></td>
                        <td>{c.course_name}</td>
                        <td>{c.credits}</td>
                        <td>{c.level}</td>
                        <td>{c.department_name || "—"}</td>
                        <td>{c.midterm_duration}/{c.final_duration} min</td>
                        <td>
                          <button 
                            className="edit-btn"
                            onClick={() => {
                              setEditingCourse(c);
                              setCourseForm({
                                course_code: c.course_code,
                                course_name: c.course_name,
                                credits: c.credits,
                                level: c.level,
                                midterm_duration: c.midterm_duration,
                                final_duration: c.final_duration,
                                department_id: c.department_id
                              });
                              setShowCourseModal(true);
                            }}
                          >
                            Edit
                          </button>
                          <button 
                            className="delete-btn"
                            onClick={() => handleDeleteCourse(c.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* === OFFERINGS TAB === */}
          {activeTab === "offerings" && (
            <div className="tab-content">
              <div className="offerings-list">
                {filteredOfferings.length === 0 ? (
                  <div className="empty-state">
                    <p>{search || selectedSemester ? "No offerings found matching your criteria" : "No course offerings found"}</p>
                    <button onClick={() => setShowOfferingModal(true)}>
                      Create your first offering
                    </button>
                  </div>
                ) : (
                  filteredOfferings.map(offering => (
                    <div key={offering.id} className="offering-card">
                      <div className="offering-header">
                        <div>
                          <h3>{offering.course_code} - {offering.course_name}</h3>
                          <div className="offering-meta">
                            <span>Semester: {offering.semester_name}</span>
                            <span>Department: {offering.department_name}</span>
                            <span>Level: {offering.level}</span>
                            <span>Credits: {offering.credits}</span>
                          </div>
                        </div>
                        <div className="offering-actions">
                          <span className={`status-badge ${offering.status}`}>
                            {offering.status.toUpperCase()}
                          </span>
                          <button 
                            onClick={() => handleUpdateStatus(offering.id, offering.status)}
                            className="status-btn"
                          >
                            {offering.status === "published" ? "Unpublish" : "Publish"}
                          </button>
                          <button 
                            onClick={() => {
                              setSelectedOffering(offering.id);
                              setSectionForm({
                                section_number: getNextSectionNumber(offering.id),
                                instructor_id: "",
                                max_capacity: 30
                              });
                              setShowSectionModal(true);
                            }}
                            className="add-section-btn"
                          >
                            + Add Section
                          </button>
                          <button 
                            onClick={() => handleDeleteOffering(offering.id)}
                            className="delete-btn"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="offering-details">
                        <div className="detail-row">
                          <span>Max Students: {offering.max_students}</span>
                          <span>Total Enrolled: {offering.total_enrolled || 0}</span>
                          <span>Sections: {offering.section_count || 0}</span>
                          <span>Created: {new Date(offering.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Sections List */}
                      <div className="sections-list">
                        <h4>Sections</h4>
                        <button 
                          onClick={() => {
                            setSelectedOffering(offering.id);
                            fetchSections(offering.id);
                          }}
                          className="load-sections-btn"
                        >
                          {sections[offering.id] ? "Refresh" : "Load"} Sections
                        </button>
                        
                        {sections[offering.id] && sections[offering.id].length > 0 ? (
                          <table className="sections-table">
                            <thead>
                              <tr>
                                <th>Section</th>
                                <th>Instructor</th>
                                <th>Capacity</th>
                                <th>Enrolled</th>
                                <th>Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {sections[offering.id].map(section => (
                                <tr key={section.id}>
                                  <td>Section {section.section_number}</td>
                                  <td>{section.instructor_name || "—"}</td>
                                  <td>{section.max_capacity}</td>
                                  <td>{section.enrolled_students}</td>
                                  <td>
                                    <button 
                                      className="edit-btn"
                                      onClick={() => {
                                        const newInstructor = prompt("Enter new instructor ID (or leave empty):", section.instructor_id || "");
                                        if (newInstructor !== null) {
                                          handleUpdateSection(section.id, offering.id, {
                                            instructor_id: newInstructor || null
                                          });
                                        }
                                      }}
                                    >
                                      Assign
                                    </button>
                                    <button 
                                      className="delete-btn"
                                      onClick={() => handleDeleteSection(section.id, offering.id)}
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <p className="no-sections">No sections added yet</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* === SECTIONS TAB === */}
          {activeTab === "sections" && (
            <div className="tab-content">
              <table className="sections-master-table">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Semester</th>
                    <th>Section</th>
                    <th>Instructor</th>
                    <th>Capacity</th>
                    <th>Enrolled</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSections.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="empty-message">
                        {search ? "No sections found matching your search" : "No sections found. Create some sections first."}
                      </td>
                    </tr>
                  ) : (
                    filteredSections.map(section => (
                      <tr key={section.id}>
                        <td>
                          <div className="course-info">
                            <strong>{section.course_code}</strong>
                            <div className="course-name">{section.course_name}</div>
                          </div>
                        </td>
                        <td>{section.semester_name}</td>
                        <td>
                          <span className="section-badge">
                            Section {section.section_number}
                          </span>
                        </td>
                        <td>
                          {section.instructor_name || "—"}
                          {section.instructor_email && (
                            <div className="instructor-email">{section.instructor_email}</div>
                          )}
                        </td>
                        <td>{section.max_capacity}</td>
                        <td>
                          <span className={`enrollment ${section.enrolled_students >= section.max_capacity ? 'full' : ''}`}>
                            {section.enrolled_students}
                          </span>
                        </td>
                        <td>
                          <span className="status-active">Active</span>
                        </td>
                        <td>
                          <div className="section-actions">
                            <button 
                              className="assign-btn"
                              onClick={() => {
                                const newInstructor = prompt("Enter instructor ID:", section.instructor_id || "");
                                if (newInstructor !== null) {
                                  handleUpdateSection(section.id, section.course_offering_id, {
                                    instructor_id: newInstructor || null
                                  });
                                }
                              }}
                            >
                              Assign
                            </button>
                            <button 
                              className="edit-btn"
                              onClick={() => {
                                const newCapacity = prompt("Enter new capacity:", section.max_capacity);
                                if (newCapacity && !isNaN(newCapacity)) {
                                  handleUpdateSection(section.id, section.course_offering_id, {
                                    max_capacity: parseInt(newCapacity)
                                  });
                                }
                              }}
                            >
                              Edit
                            </button>
                            <button 
                              className="delete-btn"
                              onClick={() => handleDeleteSection(section.id, section.course_offering_id)}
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
        </>
      )}

      {/* === MODALS === */}

      {/* Course Modal */}
      {showCourseModal && (
        <div className="modal-overlay" onClick={() => setShowCourseModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingCourse ? "Edit Course" : "Add New Course"}</h2>
            <form onSubmit={(e) => { e.preventDefault(); handleSaveCourse(); }}>
              <input 
                placeholder="Course Code (e.g. CSCI300)" 
                value={courseForm.course_code} 
                onChange={e => setCourseForm({ ...courseForm, course_code: e.target.value })} 
                required 
              />
              <input 
                placeholder="Course Name" 
                value={courseForm.course_name} 
                onChange={e => setCourseForm({ ...courseForm, course_name: e.target.value })} 
                required 
              />
              <input 
                type="number" 
                placeholder="Credits" 
                value={courseForm.credits} 
                onChange={e => setCourseForm({ ...courseForm, credits: e.target.value })} 
                required 
              />
              <select 
                value={courseForm.level} 
                onChange={e => setCourseForm({ ...courseForm, level: e.target.value })} 
                required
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
                value={courseForm.midterm_duration} 
                onChange={e => setCourseForm({ ...courseForm, midterm_duration: e.target.value })} 
                required 
              />
              <input 
                type="number" 
                placeholder="Final Duration (min)" 
                value={courseForm.final_duration} 
                onChange={e => setCourseForm({ ...courseForm, final_duration: e.target.value })} 
                required 
              />
              <select 
                value={courseForm.department_id} 
                onChange={e => setCourseForm({ ...courseForm, department_id: e.target.value })} 
                required
              >
                <option value="">Select Department</option>
                {courses[0]?.department_name && courses.map(c => (
                  <option key={c.department_id} value={c.department_id}>{c.department_name}</option>
                ))}
              </select>
              <div className="modal-actions">
                <button type="submit">Save Course</button>
                <button type="button" onClick={() => setShowCourseModal(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Offering Modal */}
      {showOfferingModal && (
        <div className="modal-overlay" onClick={() => setShowOfferingModal(false)}>
          <div className="modal large-modal" onClick={(e) => e.stopPropagation()}>
            <h2>Create New Course Offering</h2>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Select Course *</label>
                <select 
                  value={offeringForm.course_id}
                  onChange={e => setOfferingForm({...offeringForm, course_id: e.target.value})}
                  required
                >
                  <option value="">Choose a course...</option>
                  {courses.map(course => (
                    <option key={course.id} value={course.id}>
                      {course.course_code} - {course.course_name} ({course.department_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Select Semester *</label>
                <select 
                  value={offeringForm.semester_id}
                  onChange={e => setOfferingForm({...offeringForm, semester_id: e.target.value})}
                  required
                >
                  <option value="">Choose a semester...</option>
                  {semesters.map(sem => (
                    <option key={sem.id} value={sem.id}>
                      {sem.semester_name} {sem.is_current && "(Current)"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Max Students (Overall)</label>
                <input 
                  type="number"
                  value={offeringForm.max_students}
                  onChange={e => setOfferingForm({...offeringForm, max_students: e.target.value})}
                  min="1"
                />
              </div>

              <div className="form-group">
                <label>Initial Status</label>
                <select 
                  value={offeringForm.status}
                  onChange={e => setOfferingForm({...offeringForm, status: e.target.value})}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>

              {/* Sections Section */}
              <div className="sections-form">
                <h3>Add Sections</h3>
                {offeringForm.sections.map((section, index) => (
                  <div key={index} className="section-form-row">
                    <div className="form-group">
                      <label>Section Number</label>
                      <input 
                        type="text"
                        value={section.section_number}
                        onChange={e => {
                          const newSections = [...offeringForm.sections];
                          newSections[index].section_number = e.target.value;
                          setOfferingForm({...offeringForm, sections: newSections});
                        }}
                        placeholder="e.g., 01"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Instructor *</label>
                      <select 
                        value={section.instructor_id}
                        onChange={e => {
                          const newSections = [...offeringForm.sections];
                          newSections[index].instructor_id = e.target.value;
                          setOfferingForm({...offeringForm, sections: newSections});
                        }}
                        required
                      >
                        <option value="">Select instructor...</option>
                        {instructors.map(instructor => (
                          <option key={instructor.id} value={instructor.id}>
                            {instructor.full_name} ({instructor.department_name})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Section Capacity</label>
                      <input 
                        type="number"
                        value={section.max_capacity}
                        onChange={e => {
                          const newSections = [...offeringForm.sections];
                          newSections[index].max_capacity = e.target.value;
                          setOfferingForm({...offeringForm, sections: newSections});
                        }}
                        min="1"
                      />
                    </div>

                    {index > 0 && (
                      <button 
                        type="button"
                        className="remove-section-btn"
                        onClick={() => {
                          const newSections = offeringForm.sections.filter((_, i) => i !== index);
                          setOfferingForm({...offeringForm, sections: newSections});
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}

                <button 
                  type="button"
                  className="add-another-btn"
                  onClick={() => {
                    const lastSection = offeringForm.sections[offeringForm.sections.length - 1];
                    const lastNumber = parseInt(lastSection.section_number) || 0;
                    const nextNumber = (lastNumber + 1).toString().padStart(2, '0');
                    
                    setOfferingForm({
                      ...offeringForm,
                      sections: [
                        ...offeringForm.sections,
                        { section_number: nextNumber, instructor_id: "", max_capacity: 30 }
                      ]
                    });
                  }}
                >
                  + Add Another Section
                </button>
              </div>
            </div>

            <div className="modal-actions">
              <button onClick={handleCreateOffering} className="save-btn">
                Create Offering
              </button>
              <button onClick={() => setShowOfferingModal(false)} className="cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Section Modal */}
      {showSectionModal && (
        <div className="modal-overlay" onClick={() => setShowSectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add New Section</h2>
            
            {!selectedOffering && (
              <div className="form-group">
                <label>Select Offering *</label>
                <select 
                  value={sectionForm.offering_id || ""}
                  onChange={e => setSectionForm({...sectionForm, offering_id: e.target.value})}
                  required
                >
                  <option value="">Choose an offering...</option>
                  {offerings.map(offering => (
                    <option key={offering.id} value={offering.id}>
                      {offering.course_code} - {offering.semester_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Section Number *</label>
              <input 
                type="text"
                value={sectionForm.section_number}
                onChange={e => setSectionForm({...sectionForm, section_number: e.target.value})}
                placeholder="e.g., 02"
                required
              />
            </div>

            <div className="form-group">
              <label>Select Instructor *</label>
              <select 
                value={sectionForm.instructor_id}
                onChange={e => setSectionForm({...sectionForm, instructor_id: e.target.value})}
                required
              >
                <option value="">Choose an instructor...</option>
                {instructors.map(instructor => (
                  <option key={instructor.id} value={instructor.id}>
                    {instructor.full_name} ({instructor.department_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Section Capacity</label>
              <input 
                type="number"
                value={sectionForm.max_capacity}
                onChange={e => setSectionForm({...sectionForm, max_capacity: e.target.value})}
                min="1"
              />
            </div>

            <div className="modal-actions">
              <button onClick={handleAddSection} className="save-btn">
                {selectedOffering ? "Add Section" : "Add Section to Offering"}
              </button>
              <button onClick={() => setShowSectionModal(false)} className="cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Add Sections Modal */}
      {showBulkSectionsModal && (
        <div className="modal-overlay" onClick={() => setShowBulkSectionsModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Bulk Add Sections</h2>
            
            <div className="form-group">
              <label>Select Offering *</label>
              <select 
                value={bulkSectionsForm.offering_id}
                onChange={e => setBulkSectionsForm({...bulkSectionsForm, offering_id: e.target.value})}
                required
              >
                <option value="">Choose an offering...</option>
                {offerings.map(offering => (
                  <option key={offering.id} value={offering.id}>
                    {offering.course_code} - {offering.semester_name} ({offering.course_name})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Number of Sections to Create *</label>
              <input 
                type="number"
                value={bulkSectionsForm.section_count}
                onChange={e => setBulkSectionsForm({...bulkSectionsForm, section_count: e.target.value})}
                min="1"
                max="20"
                required
              />
            </div>

            <div className="form-group">
              <label>Default Capacity per Section</label>
              <input 
                type="number"
                value={bulkSectionsForm.base_capacity}
                onChange={e => setBulkSectionsForm({...bulkSectionsForm, base_capacity: e.target.value})}
                min="1"
              />
            </div>

            <div className="modal-notes">
              <p><strong>Note:</strong> Sections will be numbered sequentially starting from the next available number.</p>
              <p>Instructors can be assigned later using the "Assign" button in the sections tab.</p>
            </div>

            <div className="modal-actions">
              <button onClick={handleCreateBulkSections} className="save-btn">
                Create Sections
              </button>
              <button onClick={() => setShowBulkSectionsModal(false)} className="cancel-btn">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}