import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Card, CardContent, Grid,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Button, Chip, Divider, Alert, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Tabs, Tab, TextField, Tooltip, Avatar,
  List, ListItem, ListItemText,
  LinearProgress, Radio, RadioGroup, FormControlLabel, FormControl
} from '@mui/material';
import {
  Assignment, Room, School, People,
  CalendarMonth, Warning, CheckCircle,
  Cancel, Visibility, EditNote,
  Download, Print, Security, NoteAdd,
//   Chair, ColorLens, Groups, HowToReg
} from '@mui/icons-material';

const InstructorProctoring = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedExam, setSelectedExam] = useState(null);
  const [examDetails, setExamDetails] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [tabValue, setTabValue] = useState(0);

  // Dialog states
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  
  // Form states
  const [attendanceData, setAttendanceData] = useState({});
  const [newNote, setNewNote] = useState('');

  // Fetch proctoring assignments
  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/instructor/proctoring-assignments', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Proctoring assignments:', data);
      setAssignments(data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(`Failed to fetch proctoring assignments: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch exam details
  const fetchExamDetails = async (examScheduleId) => {
    try {
      setError('');
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/instructor/proctoring/exam/${examScheduleId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Failed to fetch exam details');
      const data = await response.json();
      setExamDetails(data);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    }
  };

  // Fetch students for exam
  const fetchStudents = async (examScheduleId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/instructor/proctoring/exam/${examScheduleId}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStudents(data);
        
        // Initialize attendance data from stored notes if available
        if (examDetails?.exam?.proctor_notes) {
          try {
            const notes = JSON.parse(examDetails.exam.proctor_notes);
            if (notes.attendance) {
              const initialAttendance = {};
              data.forEach(student => {
                if (notes.attendance[student.student_id]) {
                  initialAttendance[student.id] = notes.attendance[student.student_id].status;
                }
              });
              setAttendanceData(initialAttendance);
            }
          } catch (e) {
            console.error('Error parsing notes:', e);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    }
  };

  // Fetch attendance summary
  const fetchAttendanceSummary = async (examScheduleId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/instructor/proctoring/exam/${examScheduleId}/attendance-summary`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAttendanceSummary(data);
      }
    } catch (err) {
      console.error('Error fetching attendance summary:', err);
    }
  };

  // Handle view exam details
  const handleViewDetails = async (assignment) => {
    try {
      setSelectedExam(assignment);
      const details = await fetchExamDetails(assignment.exam_schedule_id);
      if (details) {
        await fetchStudents(assignment.exam_schedule_id);
        await fetchAttendanceSummary(assignment.exam_schedule_id);
        setDetailsOpen(true);
      }
    } catch (err) {
      setError('Failed to load exam details');
    }
  };

  // Handle attendance update for a student
  const handleAttendanceUpdate = async (studentId, studentUserId, status) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/instructor/proctoring/attendance', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          exam_schedule_id: selectedExam.exam_schedule_id,
          student_id: studentUserId,
          status: status,
          notes: ''
        })
      });

      if (!response.ok) throw new Error('Failed to update attendance');
      
      // Update local state
      setAttendanceData(prev => ({
        ...prev,
        [studentId]: status
      }));
      
      // Refresh attendance summary
      await fetchAttendanceSummary(selectedExam.exam_schedule_id);
    } catch (err) {
      setError(err.message);
    }
  };

  // Handle add note
  const handleAddNote = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:5000/api/instructor/proctoring/exam/${selectedExam.exam_schedule_id}/notes`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ notes: newNote })
        }
      );

      if (!response.ok) throw new Error('Failed to add note');
      
      setNotesOpen(false);
      setNewNote('');
      // Refresh exam details to show new note
      await fetchExamDetails(selectedExam.exam_schedule_id);
      setError('');
      alert('Note added successfully!');
    } catch (err) {
      setError(err.message);
    }
  };

  // Get color chip
  const getColorChip = (color) => {
    if (!color) return null;
    
    const colors = {
      blue: '#1976d2',
      yellow: '#ffd600',
      green: '#4caf50',
      orange: '#ff9800'
    };
    
    return (
      <Chip
        size="small"
        label={color}
        sx={{
          backgroundColor: colors[color] || '#757575',
          color: 'white',
          fontWeight: 'bold'
        }}
      />
    );
  };

  // Get attendance status chip
  const getAttendanceStatusChip = (status) => {
    const config = {
      present: { color: 'success', icon: <CheckCircle />, label: 'Present' },
      absent: { color: 'error', icon: <Cancel />, label: 'Absent' },
      late: { color: 'warning', icon: <Warning />, label: 'Late' }
    };
    
    const cfg = config[status];
    if (!cfg) return null;
    
    return (
      <Chip
        icon={cfg.icon}
        label={cfg.label}
        color={cfg.color}
        size="small"
        variant="outlined"
      />
    );
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
          <Security sx={{ mr: 1, verticalAlign: 'middle' }} />
          My Proctoring Assignments
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Showing only exams where you are officially assigned as proctor
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Proctoring Assignments
              </Typography>
              <Typography variant="h3">{assignments.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Lead Proctor Assignments
              </Typography>
              <Typography variant="h3">
                {assignments.filter(a => a.is_lead_proctor === 1).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Students
              </Typography>
              <Typography variant="h3">
                {assignments.reduce((sum, a) => sum + parseInt(a.total_students || 0), 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Upcoming Exams
              </Typography>
              <Typography variant="h3">
                {assignments.filter(a => new Date(a.exam_date) >= new Date()).length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Proctoring Assignments Table */}
      <TableContainer component={Paper} elevation={3}>
        <Table>
          <TableHead sx={{ bgcolor: '#f5f5f5' }}>
            <TableRow>
              <TableCell><strong>Exam Date & Time</strong></TableCell>
              <TableCell><strong>Course & Section</strong></TableCell>
              <TableCell><strong>Room</strong></TableCell>
              <TableCell><strong>Type</strong></TableCell>
              <TableCell><strong>Students</strong></TableCell>
              <TableCell><strong>Your Role</strong></TableCell>
              <TableCell><strong>Course Instructor</strong></TableCell>
              <TableCell><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {assignments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Security sx={{ fontSize: 60, color: '#e0e0e0', mb: 2 }} />
                    <Typography variant="h6" color="textSecondary" gutterBottom>
                      No Proctoring Assignments
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      You haven't been assigned as a proctor for any exams yet.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              assignments.map((assignment) => {
                const examDate = new Date(assignment.exam_date);
                const isUpcoming = examDate >= new Date();
                const isToday = examDate.toDateString() === new Date().toDateString();

                return (
                  <TableRow key={assignment.assignment_id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {examDate.toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {assignment.start_time} - {assignment.end_time}
                          {isToday && (
                            <Chip label="Today" size="small" color="primary" sx={{ ml: 1 }} />
                          )}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {assignment.course_code}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {assignment.course_name} • Sec {assignment.section_number}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Level {assignment.level}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <Room fontSize="small" sx={{ mr: 1, color: '#666' }} />
                        <Box>
                          <Typography>{assignment.room_name}</Typography>
                          <Typography variant="caption" color="textSecondary">
                            {assignment.building}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={assignment.exam_type || 'midterm'}
                        color={assignment.exam_type === 'final' ? 'error' : 'warning'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <People fontSize="small" sx={{ mr: 1, color: '#666' }} />
                        <Typography>{assignment.total_students || 0}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={assignment.is_lead_proctor ? 'Lead Proctor' : 'Assistant Proctor'}
                        color={assignment.is_lead_proctor ? 'success' : 'info'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {assignment.course_instructor_name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box display="flex" gap={1}>
                        <Tooltip title="View Exam Details">
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Visibility />}
                            onClick={() => handleViewDetails(assignment)}
                          >
                            View
                          </Button>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Exam Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Box display="flex" alignItems="center">
              <Assignment sx={{ mr: 1 }} />
              <Typography variant="h6">
                Proctoring Assignment: {examDetails?.exam?.course_code}
              </Typography>
            </Box>
            {examDetails?.current_proctor_role?.is_lead_proctor && (
              <Chip label="Lead Proctor" color="success" />
            )}
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {examDetails && (
            <>
              <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} sx={{ mb: 3 }}>
                <Tab label="Exam Details" />
                <Tab label="Students" />
                <Tab label="Proctoring Team" />
                <Tab label="Attendance" />
              </Tabs>

              {/* Tab 1: Exam Details */}
              {tabValue === 0 && (
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                          <School sx={{ mr: 1 }} />
                          Course Information
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Course Code</Typography>
                            <Typography>{examDetails.exam.course_code}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Section</Typography>
                            <Typography>Section {examDetails.exam.section_number}</Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="body2" color="textSecondary">Course Name</Typography>
                            <Typography>{examDetails.exam.course_name}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Level</Typography>
                            <Typography>Level {examDetails.exam.level}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Department</Typography>
                            <Typography>{examDetails.exam.department_name}</Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="body2" color="textSecondary">Course Instructor</Typography>
                            <Box display="flex" alignItems="center">
                              <People sx={{ mr: 1, color: '#666' }} />
                              <Typography>{examDetails.exam.course_instructor_name}</Typography>
                            </Box>
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>

                    <Card variant="outlined" sx={{ mt: 3 }}>
                      <CardContent>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                          <Room sx={{ mr: 1 }} />
                          Room Information
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Room</Typography>
                            <Typography>{examDetails.exam.room_name} ({examDetails.exam.room_code})</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Building</Typography>
                            <Typography>{examDetails.exam.building}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Capacity</Typography>
                            <Typography>{examDetails.exam.total_capacity} students</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Assigned Color</Typography>
                            <Box>
                              {examDetails.exam.assigned_seat_color ? (
                                getColorChip(examDetails.exam.assigned_seat_color)
                              ) : (
                                <Typography variant="body2" color="textSecondary">Not assigned</Typography>
                              )}
                            </Box>
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalendarMonth sx={{ mr: 1 }} />
                          Exam Schedule
                        </Typography>
                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Date</Typography>
                            <Typography>
                              {new Date(examDetails.exam.exam_date).toLocaleDateString('en-US', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric'
                              })}
                            </Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Time</Typography>
                            <Typography>{examDetails.exam.start_time} - {examDetails.exam.end_time}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Duration</Typography>
                            <Typography>
                              {(() => {
                                const start = new Date(`2000-01-01T${examDetails.exam.start_time}`);
                                const end = new Date(`2000-01-01T${examDetails.exam.end_time}`);
                                const diff = (end - start) / (1000 * 60);
                                return `${diff} minutes`;
                              })()}
                            </Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Semester</Typography>
                            <Typography>{examDetails.exam.semester_name}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Status</Typography>
                            <Chip
                              label={examDetails.exam.status || 'scheduled'}
                              color={examDetails.exam.status === 'scheduled' ? 'success' : 'warning'}
                              size="small"
                            />
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="textSecondary">Schedule Version</Typography>
                            <Typography>v{examDetails.exam.schedule_version || 1}</Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="body2" color="textSecondary">Published</Typography>
                            <Chip
                              label={examDetails.exam.is_published ? 'Published' : 'Draft'}
                              color={examDetails.exam.is_published ? 'success' : 'default'}
                              size="small"
                            />
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>

                    <Card variant="outlined" sx={{ mt: 3 }}>
                      <CardContent>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                            <NoteAdd sx={{ mr: 1 }} />
                            Proctor Notes
                          </Typography>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<EditNote />}
                            onClick={() => setNotesOpen(true)}
                          >
                            Add Note
                          </Button>
                        </Box>
                        {examDetails.exam.proctor_notes ? (
                          (() => {
                            try {
                              const notes = JSON.parse(examDetails.exam.proctor_notes);
                              if (notes.notes && Array.isArray(notes.notes)) {
                                return (
                                  <List dense>
                                    {notes.notes.map((note, index) => (
                                      <ListItem key={index}>
                                        <ListItemText
                                          primary={note.content}
                                          secondary={`Added by ${note.added_by === examDetails.current_proctor_role?.assignment_id ? 'You' : 'Proctor'} on ${new Date(note.added_at).toLocaleString()}`}
                                        />
                                      </ListItem>
                                    ))}
                                  </List>
                                );
                              }
                              return <Typography variant="body2">{examDetails.exam.proctor_notes}</Typography>;
                            } catch (e) {
                              return <Typography variant="body2">{examDetails.exam.proctor_notes}</Typography>;
                            }
                          })()
                        ) : (
                          <Typography color="textSecondary">No notes added yet</Typography>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              )}

              {/* Tab 2: Students */}
              {tabValue === 1 && (
                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6">
                      Enrolled Students ({students.length})
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Download />}
                      onClick={() => {
                        // Generate student list CSV
                        const csvContent = [
                          ['Student ID', 'Name', 'Email', 'Phone', 'Attendance Status'],
                          ...students.map(s => [
                            s.university_id, 
                            s.full_name, 
                            s.email, 
                            s.student_phone || 'N/A',
                            attendanceData[s.id] || 'Not recorded'
                          ])
                        ].map(row => row.join(',')).join('\n');
                        
                        const blob = new Blob([csvContent], { type: 'text/csv' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `students-${examDetails.exam.course_code}.csv`;
                        a.click();
                      }}
                    >
                      Export Student List
                    </Button>
                  </Box>
                  <TableContainer component={Paper} variant="outlined">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell><strong>Student ID</strong></TableCell>
                          <TableCell><strong>Name</strong></TableCell>
                          <TableCell><strong>Email</strong></TableCell>
                          <TableCell><strong>Attendance Status</strong></TableCell>
                          <TableCell><strong>Mark Attendance</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {students.map((student) => (
                          <TableRow key={student.id}>
                            <TableCell>{student.university_id}</TableCell>
                            <TableCell>{student.full_name}</TableCell>
                            <TableCell>{student.email}</TableCell>
                            <TableCell>
                              {attendanceData[student.id] ? (
                                getAttendanceStatusChip(attendanceData[student.id])
                              ) : (
                                <Typography color="textSecondary">Not recorded</Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              <FormControl>
                                <RadioGroup
                                  row
                                  value={attendanceData[student.id] || ''}
                                  onChange={(e) => {
                                    handleAttendanceUpdate(student.id, student.student_id, e.target.value);
                                  }}
                                >
                                  <FormControlLabel value="present" control={<Radio size="small" />} label="Present" />
                                  <FormControlLabel value="absent" control={<Radio size="small" />} label="Absent" />
                                  <FormControlLabel value="late" control={<Radio size="small" />} label="Late" />
                                </RadioGroup>
                              </FormControl>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {/* Tab 3: Proctoring Team */}
              {tabValue === 2 && (
                <Box>
                  <Typography variant="h6" gutterBottom>Proctoring Team</Typography>
                  <Grid container spacing={3}>
                    {examDetails.proctors.map((proctor) => (
                      <Grid item xs={12} md={6} key={proctor.id}>
                        <Card variant="outlined" sx={{
                          bgcolor: proctor.proctor_id === parseInt(localStorage.getItem('userId') || '0') ? '#e3f2fd' : 'transparent'
                        }}>
                          <CardContent>
                            <Box display="flex" alignItems="center" mb={2}>
                              <Avatar sx={{ 
                                bgcolor: proctor.is_lead_proctor ? '#4caf50' : '#2196f3', 
                                mr: 2 
                              }}>
                                {proctor.full_name?.charAt(0) || 'P'}
                              </Avatar>
                              <Box flex={1}>
                                <Box display="flex" alignItems="center" justifyContent="space-between">
                                  <Typography variant="subtitle1" fontWeight="bold">
                                    {proctor.full_name || 'Unknown Proctor'}
                                  </Typography>
                                  {proctor.is_lead_proctor ? (
                                    <Chip label="Lead Proctor" color="success" size="small" />
                                  ) : (
                                    <Chip label="Assistant Proctor" color="info" size="small" />
                                  )}
                                </Box>
                                {proctor.proctor_id === parseInt(localStorage.getItem('userId') || '0') && (
                                  <Chip label="You" color="primary" size="small" sx={{ mt: 1 }} />
                                )}
                              </Box>
                            </Box>
                            <Divider sx={{ my: 2 }} />
                            <Grid container spacing={1}>
                              <Grid item xs={12}>
                                <Typography variant="body2" color="textSecondary">Email</Typography>
                                <Typography variant="body2">{proctor.email || 'N/A'}</Typography>
                              </Grid>
                              {proctor.phone_number && (
                                <Grid item xs={12}>
                                  <Typography variant="body2" color="textSecondary">Phone</Typography>
                                  <Typography variant="body2">{proctor.phone_number}</Typography>
                                </Grid>
                              )}
                              {proctor.office_location && (
                                <Grid item xs={12}>
                                  <Typography variant="body2" color="textSecondary">Office</Typography>
                                  <Typography variant="body2">{proctor.office_location}</Typography>
                                </Grid>
                              )}
                            </Grid>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}

              {/* Tab 4: Attendance */}
              {tabValue === 3 && attendanceSummary && (
                <Grid container spacing={3}>
                  <Grid item xs={12} md={8}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" gutterBottom>Attendance Summary</Typography>
                        <Grid container spacing={3}>
                          <Grid item xs={3}>
                            <Box sx={{ textAlign: 'center' }}>
                              <Typography variant="h4" color="success">
                                {attendanceSummary.present}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">Present</Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={3}>
                            <Box sx={{ textAlign: 'center' }}>
                              <Typography variant="h4" color="error">
                                {attendanceSummary.absent}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">Absent</Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={3}>
                            <Box sx={{ textAlign: 'center' }}>
                              <Typography variant="h4" color="warning">
                                {attendanceSummary.late}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">Late</Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={3}>
                            <Box sx={{ textAlign: 'center' }}>
                              <Typography variant="h4" color="textSecondary">
                                {attendanceSummary.not_recorded}
                              </Typography>
                              <Typography variant="body2" color="textSecondary">Not Recorded</Typography>
                            </Box>
                          </Grid>
                        </Grid>
                        <Box sx={{ mt: 3 }}>
                          <Typography variant="body2" color="textSecondary" gutterBottom>
                            Attendance Progress: {attendanceSummary.total - attendanceSummary.not_recorded} / {attendanceSummary.total}
                          </Typography>
                          <LinearProgress
                            variant="determinate"
                            value={((attendanceSummary.total - attendanceSummary.not_recorded) / attendanceSummary.total) * 100}
                            sx={{ height: 10, borderRadius: 5 }}
                          />
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={12} md={4}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" gutterBottom>Quick Actions</Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <Button
                            variant="contained"
                            startIcon={<Print />}
                            onClick={() => window.print()}
                          >
                            Print Attendance Sheet
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<Download />}
                            onClick={() => {
                              // Generate attendance report
                              const report = `Attendance Report\n${'='.repeat(50)}\n
Course: ${examDetails.exam.course_code} - ${examDetails.exam.course_name}
Date: ${new Date(examDetails.exam.exam_date).toLocaleDateString()}
Time: ${examDetails.exam.start_time} - ${examDetails.exam.end_time}
Room: ${examDetails.exam.room_name}
\nAttendance Summary:
Present: ${attendanceSummary.present}
Absent: ${attendanceSummary.absent}
Late: ${attendanceSummary.late}
Not Recorded: ${attendanceSummary.not_recorded}
Total: ${attendanceSummary.total}`;
                              
                              const blob = new Blob([report], { type: 'text/plain' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `attendance-${examDetails.exam.course_code}.txt`;
                              a.click();
                            }}
                          >
                            Download Report
                          </Button>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Add Note Dialog */}
      <Dialog open={notesOpen} onClose={() => setNotesOpen(false)}>
        <DialogTitle>Add Proctor Note</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            multiline
            rows={4}
            fullWidth
            variant="outlined"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Enter notes about the exam proctoring..."
            sx={{ mt: 2, minWidth: 400 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNotesOpen(false)}>Cancel</Button>
          <Button onClick={handleAddNote} variant="contained" color="primary">
            Add Note
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default InstructorProctoring;