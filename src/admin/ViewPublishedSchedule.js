import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Paper,
  Typography,
  Alert,
  CircularProgress,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Button,
  Box,
  Card,
  CardContent,
  Tabs,
  Tab,
  IconButton,
  Collapse,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  FilterList as FilterIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
  CalendarMonth as CalendarIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Room as RoomIcon,
  Schedule as ScheduleIcon,
  Today as TodayIcon,
  People as PeopleIcon,
  School as SchoolIcon
} from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';

const ViewPublishedSchedule = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  
  // Data states
  const [scheduleData, setScheduleData] = useState({
    byDate: {},
    byRoom: {},
    byTimeSlot: {},
    flatList: []
  });
  
  const [semesters, setSemesters] = useState([]);
  const [examTypes, setExamTypes] = useState(['midterm', 'final']);
  
  // Filters
  const [filters, setFilters] = useState({
    semester_id: searchParams.get('semester') || '',
    exam_type: searchParams.get('exam_type') || 'midterm',
    date: '',
    room: '',
    department: '',
    level: '',
    building: ''
  });

  // UI States
  const [expandedDates, setExpandedDates] = useState({});
  const [expandedRooms, setExpandedRooms] = useState({});
  const [expandedTimeSlots, setExpandedTimeSlots] = useState({});
  const [detailDialog, setDetailDialog] = useState({ open: false, exam: null });

  // Memoized fetch functions
  const fetchSchedulingOptions = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        'http://localhost:5000/api/scheduling/options',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setSemesters(response.data.semesters || []);
        setExamTypes(response.data.exam_types || ['midterm', 'final']);
        
        // Set default semester
        if (!filters.semester_id && response.data.semesters.length > 0) {
          const currentSemester = response.data.semesters.find(s => s.is_current) || response.data.semesters[0];
          setFilters(prev => ({ 
            ...prev, 
            semester_id: currentSemester.id.toString() 
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching options:', err);
      setError('Failed to load scheduling options');
    } finally {
      setLoading(false);
    }
  }, [filters.semester_id]);

  const fetchAllScheduleData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const token = localStorage.getItem('token');
      const params = {
        semester_id: filters.semester_id,
        exam_type: filters.exam_type
      };

      // Fetch all views in parallel
      const [byDateRes, byRoomRes, byTimeSlotRes, flatRes] = await Promise.all([
        axios.get('http://localhost:5000/api/scheduling/by-date', {
          headers: { Authorization: `Bearer ${token}` },
          params
        }),
        axios.get('http://localhost:5000/api/scheduling/by-room', {
          headers: { Authorization: `Bearer ${token}` },
          params
        }),
        axios.get('http://localhost:5000/api/scheduling/by-time-slot', {
          headers: { Authorization: `Bearer ${token}` },
          params
        }),
        axios.get('http://localhost:5000/api/scheduling/view', {
          headers: { Authorization: `Bearer ${token}` },
          params: { ...params, semester_id: filters.semester_id }
        })
      ]);

      setScheduleData({
        byDate: byDateRes.data.schedule_by_date || {},
        byRoom: byRoomRes.data.rooms || {},
        byTimeSlot: byTimeSlotRes.data.time_slots || {},
        flatList: flatRes.data.exams || []
      });

    } catch (err) {
      console.error('Error fetching schedule data:', err);
      setError(err.response?.data?.message || 'Failed to load schedule data');
    } finally {
      setLoading(false);
    }
  }, [filters.semester_id, filters.exam_type]);

  // Initial data loading
  useEffect(() => {
    fetchSchedulingOptions();
  }, [fetchSchedulingOptions]);

  useEffect(() => {
    if (filters.semester_id && filters.exam_type) {
      fetchAllScheduleData();
    }
  }, [filters.semester_id, filters.exam_type, fetchAllScheduleData]);

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const toggleDateExpand = (date) => {
    setExpandedDates(prev => ({
      ...prev,
      [date]: !prev[date]
    }));
  };

  const toggleRoomExpand = (roomKey) => {
    setExpandedRooms(prev => ({
      ...prev,
      [roomKey]: !prev[roomKey]
    }));
  };

  const toggleTimeSlotExpand = (timeSlot) => {
    setExpandedTimeSlots(prev => ({
      ...prev,
      [timeSlot]: !prev[timeSlot]
    }));
  };

  const handleExport = (format) => {
    const data = getFilteredFlatList();
    
    switch (format) {
      case 'csv':
        exportToCSV(data);
        break;
      case 'print':
        window.print();
        break;
      default:
        exportToCSV(data);
    }
  };

  const exportToCSV = (data) => {
    const csvContent = [
      ['Date', 'Time Slot', 'Course Code', 'Section', 'Course Name', 'Level', 
       'Department', 'Instructor', 'Room', 'Building', 'Seat Color', 'Students', 'Status'],
      ...data.map(exam => [
        exam.exam_date,
        `${formatTime(exam.start_time)} - ${formatTime(exam.end_time)}`,
        exam.course_code,
        exam.section_number,
        exam.course_name,
        exam.level,
        exam.department_name,
        exam.instructor_name || 'TBA',
        exam.room_code || 'Unassigned',
        exam.building || '',
        exam.assigned_seat_color || '',
        exam.enrolled_students || 0,
        exam.status || 'scheduled'
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exam-schedule-${filters.exam_type}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    try {
      // Handle ISO string like "03T22:00:00.000Z"
      if (timeString.includes('T')) {
        const date = new Date(timeString);
        return date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        }).replace('24:', '00:'); // Handle midnight
      }
      // If it's already in HH:MM:SS format
      if (timeString.includes(':')) {
        return timeString.split(':').slice(0, 2).join(':');
      }
      return timeString;
    } catch {
      return timeString;
    }
  };

  const getFilteredFlatList = () => {
    let filtered = scheduleData.flatList;
    
    if (filters.date) {
      filtered = filtered.filter(exam => exam.exam_date === filters.date);
    }
    
    if (filters.room) {
      filtered = filtered.filter(exam => 
        exam.room_code?.toLowerCase().includes(filters.room.toLowerCase())
      );
    }
    
    if (filters.department) {
      filtered = filtered.filter(exam => 
        exam.department_name?.toLowerCase().includes(filters.department.toLowerCase())
      );
    }
    
    if (filters.level) {
      filtered = filtered.filter(exam => exam.level === parseInt(filters.level));
    }
    
    if (filters.building) {
      filtered = filtered.filter(exam => 
        exam.building?.toLowerCase().includes(filters.building.toLowerCase())
      );
    }
    
    return filtered;
  };

  const getCurrentSemesterName = () => {
    if (!filters.semester_id) return 'Loading...';
    const semester = semesters.find(s => s.id.toString() === filters.semester_id);
    return semester ? semester.semester_name : 'Unknown Semester';
  };

  const getStatistics = () => {
    const flatList = getFilteredFlatList();
    const dates = [...new Set(flatList.map(e => e.exam_date))];
    const rooms = [...new Set(flatList.map(e => e.room_code).filter(Boolean))];
    const departments = [...new Set(flatList.map(e => e.department_name).filter(Boolean))];
    
    const totalStudents = flatList.reduce((sum, exam) => sum + (exam.enrolled_students || 0), 0);
    const assignedExams = flatList.filter(e => e.room_code && e.room_code !== 'UNASSIGNED').length;
    
    return {
      totalExams: flatList.length,
      assignedExams,
      unassignedExams: flatList.length - assignedExams,
      totalStudents,
      uniqueDates: dates.length,
      uniqueRooms: rooms.length,
      uniqueDepartments: departments.length
    };
  };

  const renderDateView = () => {
    const dates = Object.values(scheduleData.byDate);
    
    if (dates.length === 0) {
      return (
        <Alert severity="info" sx={{ mt: 2 }}>
          No exams scheduled for selected filters.
        </Alert>
      );
    }
    
    return dates.map((daySchedule) => (
      <Card key={daySchedule.date} sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="h6" color="primary">
                {new Date(daySchedule.date).toLocaleDateString('en-US', { 
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {daySchedule.total_exams} exams • {daySchedule.unique_rooms.length} rooms • {daySchedule.unique_departments.length} departments
              </Typography>
            </Box>
            <IconButton onClick={() => toggleDateExpand(daySchedule.date)}>
              {expandedDates[daySchedule.date] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          
          <Collapse in={expandedDates[daySchedule.date]}>
            <Box sx={{ mt: 2 }}>
              {Object.entries(daySchedule.time_slots).map(([timeSlot, exams]) => (
                <Paper key={timeSlot} sx={{ p: 2, mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight="bold" color="secondary">
                    {timeSlot}
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Course</TableCell>
                          <TableCell>Section</TableCell>
                          <TableCell>Department</TableCell>
                          <TableCell>Room</TableCell>
                          <TableCell>Instructor</TableCell>
                          <TableCell>Students</TableCell>
                          <TableCell>Seat Color</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {exams.map((exam, idx) => (
                          <TableRow key={idx}>
                            <TableCell>
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  {exam.course_code}
                                </Typography>
                                <Typography variant="caption" color="textSecondary">
                                  {exam.course_name}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>Sec {exam.section_number}</TableCell>
                            <TableCell>{exam.department_name}</TableCell>
                            <TableCell>
                              {exam.room_code ? (
                                <Chip 
                                  label={exam.room_code} 
                                  size="small" 
                                  icon={<RoomIcon />}
                                  color="primary"
                                  variant="outlined"
                                />
                              ) : (
                                <Typography color="error" variant="caption">Unassigned</Typography>
                              )}
                            </TableCell>
                            <TableCell>{exam.instructor_name || 'TBA'}</TableCell>
                            <TableCell>{exam.enrolled_students || 0}</TableCell>
                            <TableCell>
                              {exam.assigned_seat_color && (
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Box 
                                    sx={{ 
                                      width: 12, 
                                      height: 12, 
                                      borderRadius: '50%',
                                      backgroundColor: exam.assigned_seat_color,
                                      border: '1px solid #ddd'
                                    }} 
                                  />
                                  <Typography variant="caption">
                                    {exam.assigned_seat_color}
                                  </Typography>
                                </Box>
                              )}
                            </TableCell>
                            <TableCell>
                              <Button
                                size="small"
                                onClick={() => setDetailDialog({ open: true, exam })}
                              >
                                Details
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              ))}
            </Box>
          </Collapse>
        </CardContent>
      </Card>
    ));
  };

  const renderRoomView = () => {
    const rooms = Object.values(scheduleData.byRoom);
    
    if (rooms.length === 0) {
      return (
        <Alert severity="info" sx={{ mt: 2 }}>
          No room assignments found.
        </Alert>
      );
    }
    
    return (
      <Grid container spacing={2}>
        {rooms.map((room) => {
          const roomKey = `${room.building}_${room.room_code}`;
          return (
            <Grid item xs={12} md={6} key={roomKey}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box display="flex" alignItems="center" justifyContent="space-between">
                    <Box>
                      <Typography variant="h6">
                        {room.building} - {room.room_code}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {room.room_name} • Capacity: {room.total_capacity}
                      </Typography>
                    </Box>
                    <Chip 
                      label={`${room.utilization_rate}% utilized`}
                      color={room.utilization_rate > 90 ? 'error' : room.utilization_rate > 70 ? 'warning' : 'success'}
                      size="small"
                    />
                  </Box>
                  
                  <Box display="flex" gap={2} sx={{ mt: 1 }}>
                    <Typography variant="caption">
                      <PeopleIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                      {room.total_students} students
                    </Typography>
                    <Typography variant="caption">
                      <CalendarIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                      {room.exam_dates_count} days
                    </Typography>
                    <Typography variant="caption">
                      <SchoolIcon fontSize="small" sx={{ verticalAlign: 'middle', mr: 0.5 }} />
                      {room.exams.length} exams
                    </Typography>
                  </Box>
                  
                  <Button
                    size="small"
                    fullWidth
                    sx={{ mt: 2 }}
                    onClick={() => toggleRoomExpand(roomKey)}
                    endIcon={expandedRooms[roomKey] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  >
                    {expandedRooms[roomKey] ? 'Hide Schedule' : 'View Schedule'}
                  </Button>
                  
                  <Collapse in={expandedRooms[roomKey]}>
                    <Box sx={{ mt: 2 }}>
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Date</TableCell>
                              <TableCell>Time</TableCell>
                              <TableCell>Course</TableCell>
                              <TableCell>Section</TableCell>
                              <TableCell>Students</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {room.exams.map((exam, idx) => (
                              <TableRow key={idx}>
                                <TableCell>{exam.exam_date}</TableCell>
                                <TableCell>{formatTime(exam.start_time)} - {formatTime(exam.end_time)}</TableCell>
                                <TableCell>{exam.course_code}</TableCell>
                                <TableCell>Sec {exam.section_number}</TableCell>
                                <TableCell>{exam.enrolled_students || 0}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Box>
                  </Collapse>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>
    );
  };

  const renderTimeSlotView = () => {
    const timeSlots = Object.values(scheduleData.byTimeSlot);
    
    if (timeSlots.length === 0) {
      return (
        <Alert severity="info" sx={{ mt: 2 }}>
          No time slots scheduled.
        </Alert>
      );
    }
    
    return timeSlots.map((slot) => (
      <Card key={slot.time_slot} sx={{ mb: 3 }}>
        <CardContent>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box>
              <Typography variant="h6" color="primary">
                <ScheduleIcon sx={{ verticalAlign: 'middle', mr: 1 }} />
                {slot.time_slot}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {slot.total_exams} exams • {slot.total_students} students • {slot.date_count} days
              </Typography>
            </Box>
            <IconButton onClick={() => toggleTimeSlotExpand(slot.time_slot)}>
              {expandedTimeSlots[slot.time_slot] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
          
          <Collapse in={expandedTimeSlots[slot.time_slot]}>
            <Box sx={{ mt: 2 }}>
              {Object.entries(slot.exams_by_date).map(([date, exams]) => (
                <Paper key={date} sx={{ p: 2, mb: 2 }}>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {new Date(date).toLocaleDateString('en-US', { 
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </Typography>
                  <Grid container spacing={1} sx={{ mt: 1 }}>
                    {exams.map((exam, idx) => (
                      <Grid item xs={12} sm={6} md={4} key={idx}>
                        <Paper sx={{ p: 1.5 }}>
                          <Typography variant="body2" fontWeight="bold">
                            {exam.course_code} - Sec {exam.section_number}
                          </Typography>
                          <Typography variant="caption" display="block">
                            {exam.department_name}
                          </Typography>
                          <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mt: 0.5 }}>
                            <Chip 
                              label={exam.room_code || 'Unassigned'} 
                              size="small" 
                              variant="outlined"
                            />
                            <Typography variant="caption">
                              {exam.enrolled_students || 0} students
                            </Typography>
                          </Box>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </Paper>
              ))}
            </Box>
          </Collapse>
        </CardContent>
      </Card>
    ));
  };

  const renderFlatListView = () => {
    const exams = getFilteredFlatList();
    const stats = getStatistics();
    
    return (
      <>
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <Typography variant="h4">{stats.totalExams}</Typography>
                  <Typography variant="body2" color="textSecondary">Total Exams</Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <Typography variant="h4">{stats.uniqueRooms}</Typography>
                  <Typography variant="body2" color="textSecondary">Rooms Used</Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <Typography variant="h4">{stats.totalStudents}</Typography>
                  <Typography variant="body2" color="textSecondary">Total Students</Typography>
                </Box>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <Typography variant="h4">{stats.uniqueDates}</Typography>
                  <Typography variant="body2" color="textSecondary">Exam Days</Typography>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
        
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Date & Time</TableCell>
                <TableCell>Course & Section</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Room</TableCell>
                <TableCell>Instructor</TableCell>
                <TableCell>Students</TableCell>
                <TableCell>Seat Color</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {exams.map((exam, index) => (
                <TableRow key={index} hover>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {exam.exam_date}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {formatTime(exam.start_time)} - {formatTime(exam.end_time)}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {exam.course_code} - Sec {exam.section_number}
                      </Typography>
                      <Typography variant="caption" display="block">
                        {exam.course_name}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>{exam.department_name}</TableCell>
                  <TableCell>
                    {exam.room_code ? (
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {exam.room_code}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {exam.building}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography color="error" variant="caption">Unassigned</Typography>
                    )}
                  </TableCell>
                  <TableCell>{exam.instructor_name || 'TBA'}</TableCell>
                  <TableCell>{exam.enrolled_students || 0}</TableCell>
                  <TableCell>
                    {exam.assigned_seat_color && (
                      <Box display="flex" alignItems="center" gap={1}>
                        <Box 
                          sx={{ 
                            width: 16, 
                            height: 16, 
                            borderRadius: '50%',
                            backgroundColor: exam.assigned_seat_color,
                            border: '1px solid #ddd'
                          }} 
                        />
                        <Typography variant="body2">
                          {exam.assigned_seat_color}
                        </Typography>
                      </Box>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={exam.status || 'scheduled'} 
                      size="small" 
                      color={exam.status === 'cancelled' ? 'error' : exam.status === 'postponed' ? 'warning' : 'success'}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      onClick={() => setDetailDialog({ open: true, exam })}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 0: // By Date
        return renderDateView();
      case 1: // By Room
        return renderRoomView();
      case 2: // By Time Slot
        return renderTimeSlotView();
      case 3: // Flat List
        return renderFlatListView();
      default:
        return renderDateView();
    }
  };

  const stats = getStatistics();

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <CalendarIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" fontWeight="bold">
              Exam Schedule Viewer
            </Typography>
            <Typography variant="body1" color="textSecondary">
              {getCurrentSemesterName()} • {filters.exam_type.toUpperCase()} Exams
            </Typography>
          </Box>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {/* Filters */}
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle1" fontWeight="bold" mb={2}>
            Filters & Settings
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Semester</InputLabel>
                <Select
                  value={filters.semester_id}
                  label="Semester"
                  onChange={(e) => handleFilterChange('semester_id', e.target.value)}
                >
                  {semesters.map((semester) => (
                    <MenuItem key={semester.id} value={semester.id.toString()}>
                      {semester.semester_name}
                      {semester.is_current && ' (Current)'}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Exam Type</InputLabel>
                <Select
                  value={filters.exam_type}
                  label="Exam Type"
                  onChange={(e) => handleFilterChange('exam_type', e.target.value)}
                >
                  {examTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type.charAt(0).toUpperCase() + type.slice(1)} Exams
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                fullWidth
                size="small"
                label="Date (YYYY-MM-DD)"
                value={filters.date}
                onChange={(e) => handleFilterChange('date', e.target.value)}
                placeholder="Filter by date"
              />
            </Grid>
            
            <Grid item xs={12} sm={6} md={2}>
              <TextField
                fullWidth
                size="small"
                label="Room Code"
                value={filters.room}
                onChange={(e) => handleFilterChange('room', e.target.value)}
                placeholder="e.g., A101"
              />
            </Grid>
            
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth size="small">
                <InputLabel>Level</InputLabel>
                <Select
                  value={filters.level}
                  label="Level"
                  onChange={(e) => handleFilterChange('level', e.target.value)}
                >
                  <MenuItem value="">All</MenuItem>
                  {[100, 200, 300, 400, 500].map((level) => (
                    <MenuItem key={level} value={level}>Level {level}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          
          <Box display="flex" justifyContent="space-between" sx={{ mt: 2 }}>
            <Button
              variant="contained"
              startIcon={<FilterIcon />}
              onClick={fetchAllScheduleData}
              disabled={loading}
            >
              Apply Filters
            </Button>
            
            <Box display="flex" gap={1}>
               
             
            </Box>
          </Box>
        </Paper>
      </Paper>

      {/* Statistics Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4" color="primary">{stats.totalExams}</Typography>
              <Typography variant="body2">Total Exams</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4" color="success.main">{stats.assignedExams}</Typography>
              <Typography variant="body2">Assigned</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4" color={stats.unassignedExams > 0 ? "error" : "textSecondary"}>
                {stats.unassignedExams}
              </Typography>
              <Typography variant="body2">Unassigned</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4">{stats.totalStudents}</Typography>
              <Typography variant="body2">Total Students</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4">{stats.uniqueRooms}</Typography>
              <Typography variant="body2">Rooms Used</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h4">{stats.uniqueDates}</Typography>
              <Typography variant="body2">Exam Days</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs 
          value={activeTab} 
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
        >
          <Tab label="By Date" icon={<TodayIcon />} iconPosition="start" />
          <Tab label="By Room" icon={<RoomIcon />} iconPosition="start" />
          <Tab label="By Time Slot" icon={<ScheduleIcon />} iconPosition="start" />
          <Tab label="List View" icon={<FilterIcon />} iconPosition="start" />
        </Tabs>
      </Paper>

      {/* Content */}
      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      ) : stats.totalExams === 0 ? (
        <Alert severity="info" sx={{ mt: 2 }}>
          No exams found for the selected filters.
        </Alert>
      ) : (
        renderTabContent()
      )}

      {/* Exam Detail Dialog */}
      <Dialog
        open={detailDialog.open}
        onClose={() => setDetailDialog({ open: false, exam: null })}
        maxWidth="md"
        fullWidth
      >
        {detailDialog.exam && (
          <>
            <DialogTitle>
              Exam Details
              <Typography variant="caption" display="block" color="textSecondary">
                {detailDialog.exam.course_code} - Section {detailDialog.exam.section_number}
              </Typography>
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">Course Information</Typography>
                  <Typography>{detailDialog.exam.course_name}</Typography>
                  <Typography variant="body2">Level {detailDialog.exam.level}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">Schedule</Typography>
                  <Typography>{detailDialog.exam.exam_date}</Typography>
                  <Typography variant="body2">
                    {formatTime(detailDialog.exam.start_time)} - {formatTime(detailDialog.exam.end_time)}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">Room Details</Typography>
                  <Typography>{detailDialog.exam.room_code || 'Unassigned'}</Typography>
                  <Typography variant="body2">{detailDialog.exam.building}</Typography>
                  {detailDialog.exam.assigned_seat_color && (
                    <Box display="flex" alignItems="center" gap={1} mt={1}>
                      <Box 
                        sx={{ 
                          width: 16, 
                          height: 16, 
                          borderRadius: '50%',
                          backgroundColor: detailDialog.exam.assigned_seat_color,
                          border: '1px solid #ddd'
                        }} 
                      />
                      <Typography variant="body2">Seat Color: {detailDialog.exam.assigned_seat_color}</Typography>
                    </Box>
                  )}
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="subtitle2" color="textSecondary">Instructor & Students</Typography>
                  <Typography>{detailDialog.exam.instructor_name || 'TBA'}</Typography>
                  <Typography variant="body2">{detailDialog.exam.enrolled_students || 0} students enrolled</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="textSecondary">Department</Typography>
                  <Typography>{detailDialog.exam.department_name}</Typography>
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDetailDialog({ open: false, exam: null })}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Container>
  );
};

export default ViewPublishedSchedule;