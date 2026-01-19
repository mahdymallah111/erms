import { useState, useEffect } from "react";
import axios from "axios";
import "../styles/AdminRooms.css";

export default function AdminRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "room_code", direction: "asc" });

  const [form, setForm] = useState({
    room_code: "",
    room_name: "",
    building: "",
    total_capacity: "",
    blue_seats: "",
    yellow_seats: "",
    green_seats: "",
    orange_seats: "",
    status: "active",
  });

  // Fetch rooms
  const fetchRooms = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/rooms");
      setRooms(res.data);
      setLoading(false);
    } catch (err) {
      console.log(err);
      alert("Error loading rooms");
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Handle sort
  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // Filter and sort rooms
  const filteredAndSortedRooms = rooms
    .filter(room => {
      const searchLower = searchTerm.toLowerCase();
      return (
        room.room_code.toLowerCase().includes(searchLower) ||
        room.room_name.toLowerCase().includes(searchLower) ||
        room.building.toLowerCase().includes(searchLower) ||
        room.status.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      if (sortConfig.key === "total_capacity" || 
          sortConfig.key === "blue_seats" || 
          sortConfig.key === "yellow_seats" || 
          sortConfig.key === "green_seats" || 
          sortConfig.key === "orange_seats") {
        const aVal = parseInt(a[sortConfig.key]) || 0;
        const bVal = parseInt(b[sortConfig.key]) || 0;
        return sortConfig.direction === "asc" ? aVal - bVal : bVal - aVal;
      } else {
        const aVal = a[sortConfig.key]?.toString().toLowerCase() || "";
        const bVal = b[sortConfig.key]?.toString().toLowerCase() || "";
        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      }
    });

  // Submit add/edit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await axios.put(`http://localhost:5000/api/rooms/${editingRoom.id}`, form);
      } else {
        await axios.post("http://localhost:5000/api/rooms", form);
      }

      setShowModal(false);
      setEditingRoom(null);

      setForm({
        room_code: "",
        room_name: "",
        building: "",
        total_capacity: "",
        blue_seats: "",
        yellow_seats: "",
        green_seats: "",
        orange_seats: "",
        status: "active",
      });

      fetchRooms();
      alert(editingRoom ? "Room updated!" : "Room added!");
    } catch (err) {
      alert(err.response?.data?.message || "Error saving room");
    }
  };

  // Edit
  const handleEdit = (room) => {
    setEditingRoom(room);
    setForm({
      room_code: room.room_code,
      room_name: room.room_name,
      building: room.building,
      total_capacity: room.total_capacity,
      blue_seats: room.blue_seats,
      yellow_seats: room.yellow_seats,
      green_seats: room.green_seats,
      orange_seats: room.orange_seats,
      status: room.status,
    });
    setShowModal(true);
  };

  // Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this room?")) return;

    try {
      await axios.delete(`http://localhost:5000/api/rooms/${id}`);
      fetchRooms();
      alert("Room deleted");
    } catch (err) {
      alert("Cannot delete – room is used in exam schedule");
    }
  };

  const getSortIndicator = (key) => {
    if (sortConfig.key !== key) return "↕️";
    return sortConfig.direction === "asc" ? "↑" : "↓";
  };

  return (
    <div className="admin-rooms-container">
      <div className="admin-rooms-header">
        <h1>Manage Rooms</h1>
        <p className="subtitle">Add, edit, and manage examination rooms and their capacities</p>
      </div>

      <div className="rooms-controls">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search rooms by code, name, building, or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <button
          onClick={() => {
            setEditingRoom(null);
            setForm({
              room_code: "",
              room_name: "",
              building: "",
              total_capacity: "",
              blue_seats: "",
              yellow_seats: "",
              green_seats: "",
              orange_seats: "",
              status: "active",
            });
            setShowModal(true);
          }}
          className="add-room-btn"
        >
          + Add New Room
        </button>
      </div>

      <div className="rooms-stats">
        <div className="stat-card">
          <div className="stat-value">{rooms.length}</div>
          <div className="stat-label">Total Rooms</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{rooms.filter(r => r.status === 'active').length}</div>
          <div className="stat-label">Active Rooms</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{rooms.filter(r => r.status === 'maintenance').length}</div>
          <div className="stat-label">Under Maintenance</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {rooms.reduce((total, room) => total + (parseInt(room.total_capacity) || 0), 0)}
          </div>
          <div className="stat-label">Total Capacity</div>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading rooms...</p>
        </div>
      ) : (
        <div className="rooms-table-container">
          <table className="rooms-table">
            <thead>
              <tr className="rooms-table-header">
                <th onClick={() => handleSort("room_code")} className="sortable-header">
                  Code {getSortIndicator("room_code")}
                </th>
                <th onClick={() => handleSort("room_name")} className="sortable-header">
                  Name {getSortIndicator("room_name")}
                </th>
                <th onClick={() => handleSort("building")} className="sortable-header">
                  Building {getSortIndicator("building")}
                </th>
                <th onClick={() => handleSort("total_capacity")} className="sortable-header">
                  Capacity {getSortIndicator("total_capacity")}
                </th>
                <th className="seats-header">Seat Distribution</th>
                <th onClick={() => handleSort("status")} className="sortable-header">
                  Status {getSortIndicator("status")}
                </th>
                <th className="actions-header">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredAndSortedRooms.length === 0 ? (
                <tr className="no-data-row">
                  <td colSpan="7" className="no-data-cell">
                    {searchTerm ? "No rooms found matching your search" : "No rooms available"}
                  </td>
                </tr>
              ) : (
                filteredAndSortedRooms.map((r) => (
                  <tr key={r.id} className="rooms-table-row">
                    <td className="room-code-cell">
                      <span className="room-code">{r.room_code}</span>
                    </td>
                    <td className="room-name-cell">{r.room_name}</td>
                    <td className="building-cell">{r.building}</td>
                    <td className="capacity-cell">
                      <span className="capacity-badge">{r.total_capacity}</span>
                    </td>
                    <td className="seats-cell">
                      <div className="seats-distribution">
                        <div className="seat-type">
                          <span className="seat-color blue-seat"></span>
                          <span className="seat-count">{r.blue_seats || 0}</span>
                        </div>
                        <div className="seat-type">
                          <span className="seat-color yellow-seat"></span>
                          <span className="seat-count">{r.yellow_seats || 0}</span>
                        </div>
                        <div className="seat-type">
                          <span className="seat-color green-seat"></span>
                          <span className="seat-count">{r.green_seats || 0}</span>
                        </div>
                        <div className="seat-type">
                          <span className="seat-color orange-seat"></span>
                          <span className="seat-count">{r.orange_seats || 0}</span>
                        </div>
                      </div>
                    </td>
                    <td className="status-cell">
                      <span className={`status-badge ${r.status}`}>
                        {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <div className="action-buttons">
                        <button
                          onClick={() => handleEdit(r)}
                          className="edit-btn"
                          title="Edit room"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="delete-btn"
                          title="Delete room"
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
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingRoom ? "Edit Room" : "Add New Room"}</h2>
              <button 
                onClick={() => setShowModal(false)} 
                className="modal-close-btn"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="room-form">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="room_code">Room Code *</label>
                  <input
                    id="room_code"
                    type="text"
                    placeholder="E1, LT-101, etc."
                    value={form.room_code}
                    onChange={(e) => setForm({ ...form, room_code: e.target.value })}
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="room_name">Room Name *</label>
                  <input
                    id="room_name"
                    type="text"
                    placeholder="Lecture Theater 101"
                    value={form.room_name}
                    onChange={(e) => setForm({ ...form, room_name: e.target.value })}
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="building">Building *</label>
                  <input
                    id="building"
                    type="text"
                    placeholder="Engineering Building"
                    value={form.building}
                    onChange={(e) => setForm({ ...form, building: e.target.value })}
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="total_capacity">Total Capacity *</label>
                  <input
                    id="total_capacity"
                    type="number"
                    min="1"
                    placeholder="e.g., 100"
                    value={form.total_capacity}
                    onChange={(e) => setForm({ ...form, total_capacity: e.target.value })}
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="blue_seats">
                    <span className="seat-color-label blue-seat"></span> Blue Seats
                  </label>
                  <input
                    id="blue_seats"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.blue_seats}
                    onChange={(e) => setForm({ ...form, blue_seats: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="yellow_seats">
                    <span className="seat-color-label yellow-seat"></span> Yellow Seats
                  </label>
                  <input
                    id="yellow_seats"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.yellow_seats}
                    onChange={(e) => setForm({ ...form, yellow_seats: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="green_seats">
                    <span className="seat-color-label green-seat"></span> Green Seats
                  </label>
                  <input
                    id="green_seats"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.green_seats}
                    onChange={(e) => setForm({ ...form, green_seats: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="orange_seats">
                    <span className="seat-color-label orange-seat"></span> Orange Seats
                  </label>
                  <input
                    id="orange_seats"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={form.orange_seats}
                    onChange={(e) => setForm({ ...form, orange_seats: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group full-width">
                  <label htmlFor="status">Status</label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="form-input"
                  >
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="submit"
                  className="save-btn"
                >
                  {editingRoom ? "Update Room" : "Add Room"}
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