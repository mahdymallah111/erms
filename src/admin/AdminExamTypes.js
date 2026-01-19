import { useState, useEffect } from "react";
import axios from "axios";
import "../styles/AdminExamTypes.css";

export default function AdminExamTypes() {
  const [examTypes, setExamTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingExamType, setEditingExamType] = useState(null);
  const [error, setError] = useState("");

  // Form state
  const [form, setForm] = useState({
    type_name: "",
    allowed_days: [],
    time_slots: [],
    slots_per_day: 4,
    start_date: "",
  });

  // Available days and time slot templates
  const availableDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const timeSlotTemplates = [
    "08:30-09:45",
    "10:00-11:15", 
    "13:00-14:15",
    "14:30-15:45",
    "08:00-10:00",
    "09:00-11:00",
    "10:30-12:30",
    "13:00-15:00",
    "15:30-17:30"
  ];

  // Fetch exam types
  const fetchExamTypes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get("http://localhost:5000/api/exam-types", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExamTypes(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error loading exam types:", err);
      setError("Failed to load exam types");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamTypes();
  }, []);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  // Handle day selection
  const handleDayToggle = (day) => {
    setForm(prev => {
      const newDays = prev.allowed_days.includes(day)
        ? prev.allowed_days.filter(d => d !== day)
        : [...prev.allowed_days, day];
      return { ...prev, allowed_days: newDays };
    });
  };

  // Handle time slot changes
  const handleTimeSlotChange = (index, value) => {
    setForm(prev => {
      const newTimeSlots = [...prev.time_slots];
      newTimeSlots[index] = value;
      return { ...prev, time_slots: newTimeSlots };
    });
  };

  // Add time slot
  const addTimeSlot = () => {
    setForm(prev => ({
      ...prev,
      time_slots: [...prev.time_slots, ""]
    }));
  };

  // Remove time slot
  const removeTimeSlot = (index) => {
    setForm(prev => ({
      ...prev,
      time_slots: prev.time_slots.filter((_, i) => i !== index)
    }));
  };

  // Reset form
  const resetForm = () => {
    setForm({
      type_name: "",
      allowed_days: [],
      time_slots: [],
      slots_per_day: 4,
      start_date: "",
    });
    setEditingExamType(null);
    setError("");
  };

  // Open modal for editing
  const handleEdit = (examType) => {
    setEditingExamType(examType);
    setForm({
      type_name: examType.type_name,
      allowed_days: examType.allowed_days_array || [],
      time_slots: examType.time_slots_array || [],
      slots_per_day: examType.slots_per_day || 4,
      start_date: examType.start_date || "",
    });
    setShowModal(true);
  };

  // Submit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validate form
    if (!form.type_name) {
      setError("Exam type name is required");
      return;
    }

    if (form.allowed_days.length === 0) {
      setError("At least one day must be selected");
      return;
    }

    if (form.time_slots.length === 0) {
      setError("At least one time slot is required");
      return;
    }

    // Validate time slot format
    const timeSlotRegex = /^([01]?[0-9]|2[0-3]):[0-5][0-9]-([01]?[0-9]|2[0-3]):[0-5][0-9]$/;
    for (const slot of form.time_slots) {
      if (!timeSlotRegex.test(slot)) {
        setError(`Invalid time slot format: ${slot}. Use HH:MM-HH:MM format`);
        return;
      }
    }

    try {
      const token = localStorage.getItem("token");
      const config = {
        headers: { Authorization: `Bearer ${token}` }
      };

      if (editingExamType) {
        // Update
        await axios.put(
          `http://localhost:5000/api/exam-types/${editingExamType.id}`,
          form,
          config
        );
        alert("Exam type updated successfully!");
      } else {
        // Create
        await axios.post(
          "http://localhost:5000/api/exam-types",
          form,
          config
        );
        alert("Exam type created successfully!");
      }

      // Refresh data and close modal
      fetchExamTypes();
      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error("Error saving exam type:", err);
      setError(err.response?.data?.message || "Failed to save exam type");
    }
  };

  // Delete exam type
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this exam type? This cannot be undone.")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`http://localhost:5000/api/exam-types/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      alert("Exam type deleted successfully!");
      fetchExamTypes();
    } catch (err) {
      console.error("Error deleting exam type:", err);
      alert(err.response?.data?.message || "Failed to delete exam type");
    }
  };

  // Format time slots for display
  const formatTimeSlots = (slots) => {
    if (!slots) return [];
    if (Array.isArray(slots)) return slots;
    return slots.split(',').filter(s => s.trim() !== "");
  };

  return (
    <div className="admin-exam-types-container">
 <div className="admin-exam-types-header">
  <h1>Examination Framework Configuration</h1>
  <p className="subtitle">
    Define institutional examination temporal parameters and scheduling constraints
  </p>
  
  <div className="config-warning-card">
    <div className="warning-card-header">
      <div className="card-icon">🏛️</div>
      <div className="card-title-section">
        <h3>Institutional Configuration</h3>
        <div className="card-subtitle">Core Examination Framework Settings</div>
      </div>
    </div>
    <div className="warning-card-content">
      <p className="warning-note-red">
        <strong>Note:</strong> These parameters define the institutional examination 
        framework and affect all automated scheduling. Changes should be made 
        judiciously as they represent university-wide standards.
      </p>
      
      <div className="card-actions">
        <div className="action-item">
          <span className="action-icon">📞</span>
          <span className="action-text">Consult with Academic Affairs for major changes</span>
        </div>
        <div className="action-item">
          <span className="action-icon">📋</span>
          <span className="action-text">Document all configuration changes</span>
        </div>
      </div>
    </div>
  </div>
</div>
  

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading exam types...</p>
        </div>
      ) : (
        <div className="exam-types-table-container">
          <table className="exam-types-table">
            <thead>
              <tr className="exam-types-table-header">
                <th>Exam Type</th>
                <th>Allowed Days</th>
                <th>Time Slots</th>
                <th>Slots/Day</th>
                <th>Start Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {examTypes.length === 0 ? (
                <tr className="no-data-row">
                  <td colSpan="6" className="no-data-cell">
                    No exam types found. Click "Add New Exam Type" to create one.
                  </td>
                </tr>
              ) : (
                examTypes.map((type) => (
                  <tr key={type.id} className="exam-types-table-row">
                    <td className="type-name-cell">
                      <span className={`type-badge ${type.type_name}`}>
                        {type.type_name.toUpperCase()}
                      </span>
                    </td>
                    <td className="days-cell">
                      <div className="days-list">
                        {(type.allowed_days_array || formatTimeSlots(type.allowed_days)).map(day => (
                          <span key={day} className="day-tag">
                            {day}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="slots-cell">
                      <div className="time-slots-list">
                        {(type.time_slots_array || formatTimeSlots(type.time_slots)).map((slot, idx) => (
                          <span key={idx} className="time-slot-tag">
                            {slot}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="slots-per-day-cell">
                      <span className="slots-count">{type.slots_per_day}</span>
                    </td>
                    <td className="start-date-cell">
                      {new Date(type.start_date).toLocaleDateString()}
                    </td>
                    <td className="actions-cell">
                      <div className="action-buttons">
                        <button
                          onClick={() => handleEdit(type)}
                          className="edit-btn"
                          title="Edit exam type"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(type.id)}
                          className="delete-btn"
                          title="Delete exam type"
                        >
                          🗑️ Delete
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

      {/* MODAL */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingExamType ? "Edit Exam Type" : "Add New Exam Type"}</h2>
              <button 
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="modal-close-btn"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="exam-type-form">
              <div className="form-section">
                <h3>Basic Information</h3>
                <div className="form-grid">
                  <div className="form-group">
                    <label htmlFor="type_name">Exam Type Name *</label>
                    <select
                      id="type_name"
                      name="type_name"
                      value={form.type_name}
                      onChange={handleInputChange}
                      required
                      className="form-input"
                    >
                      <option value="">Select exam type</option>
                      <option value="midterm">Midterm</option>
                      <option value="final">Final</option>
                      <option value="quiz">Quiz</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="slots_per_day">Slots Per Day *</label>
                    <input
                      type="number"
                      id="slots_per_day"
                      name="slots_per_day"
                      min="1"
                      max="10"
                      value={form.slots_per_day}
                      onChange={handleInputChange}
                      required
                      className="form-input"
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="start_date">Start Date *</label>
                    <input
                      type="date"
                      id="start_date"
                      name="start_date"
                      value={form.start_date}
                      onChange={handleInputChange}
                      required
                      className="form-input"
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h3>Allowed Days *</h3>
                <p className="form-hint">Select days when exams can be scheduled</p>
                <div className="days-selector">
                  {availableDays.map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleDayToggle(day)}
                      className={`day-button ${
                        form.allowed_days.includes(day) ? "selected" : ""
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                {form.allowed_days.length > 0 && (
                  <div className="selected-days">
                    <strong>Selected:</strong> {form.allowed_days.join(", ")}
                  </div>
                )}
              </div>

              <div className="form-section">
                <div className="section-header">
                  <h3>Time Slots *</h3>
                  <button
                    type="button"
                    onClick={addTimeSlot}
                    className="add-slot-btn"
                  >
                    + Add Time Slot
                  </button>
                </div>
                <p className="form-hint">Format: HH:MM-HH:MM (e.g., 08:30-09:45)</p>
                
                <div className="time-slots-container">
                  {form.time_slots.map((slot, index) => (
                    <div key={index} className="time-slot-input-group">
                      <input
                        type="text"
                        placeholder="08:30-09:45"
                        value={slot}
                        onChange={(e) => handleTimeSlotChange(index, e.target.value)}
                        className="form-input time-slot-input"
                      />
                      {form.time_slots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTimeSlot(index)}
                          className="remove-slot-btn"
                          title="Remove time slot"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="time-slot-templates">
                  <p className="form-hint">Quick templates:</p>
                  <div className="template-buttons">
                    {timeSlotTemplates.map(template => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => {
                          if (!form.time_slots.includes(template)) {
                            addTimeSlot();
                            handleTimeSlotChange(form.time_slots.length, template);
                          }
                        }}
                        className="template-btn"
                      >
                        {template}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="save-btn"
                >
                  {editingExamType ? "Update Exam Type" : "Create Exam Type"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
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