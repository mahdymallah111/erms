import "../styles/AdminGenerateSchedule.css";
import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Alert,
  CircularProgress,
  Grid,
  Card,
  CardContent,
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  Box
} from '@mui/material';
import axios from 'axios';
import {
  PlayArrow as GenerateIcon,
  Save as SaveIcon,
  Visibility as ViewIcon,
  Refresh as RefreshIcon,
  Schedule as ScheduleIcon,
  MeetingRoom as RoomIcon,
  CalendarMonth as CalendarIcon
} from '@mui/icons-material';

const AdminGenerateSchedule = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [examType, setExamType] = useState('midterm');
  const [activeStep, setActiveStep] = useState(0);
  const [sectionsForScheduling, setSectionsForScheduling] = useState([]);
  const [viewDialog, setViewDialog] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('');

  const [midtermData, setMidtermData] = useState({
    scheduleData: null,
    roomAssignments: null,
    step: 0
  });

  const [finalData, setFinalData] = useState({
    scheduleData: null,
    roomAssignments: null,
    step: 0
  });

  const steps = ['Select Exam Type', 'Generate Schedule', 'Assign Rooms', 'Save Schedule'];

  const fetchSectionsForScheduling = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/scheduling/sections?exam_type=${examType}&semester_id=${selectedSemester}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      setSectionsForScheduling(response.data || []);
    } catch (err) {
      console.error('Error fetching sections:', err);
      setError('Failed to load sections for scheduling');
    } finally {
      setLoading(false);
    }
  }, [examType, selectedSemester]);

  useEffect(() => {
    const fetchSemesters = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get(
          'http://localhost:5000/api/scheduling/semesters',
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        
        const semestersData = response.data || [];
        setSemesters(semestersData);
        
        const currentSemester = semestersData.find(s => s.is_current);
        if (currentSemester) {
          setSelectedSemester(currentSemester.id.toString());
        } else if (semestersData.length > 0) {
          setSelectedSemester(semestersData[0].id.toString());
        }
        
      } catch (err) {
        console.error('Error fetching semesters:', err);
        setError('Failed to load semesters');
      } finally {
        setLoading(false);
      }
    };
    
    fetchSemesters();
  }, []);

  useEffect(() => {
    if (selectedSemester) {
      fetchSectionsForScheduling();
    }
  }, [examType, selectedSemester, fetchSectionsForScheduling]);

  const getCurrentData = () => (examType === 'midterm' ? midtermData : finalData);

  const setCurrentData = (data) => {
    if (examType === 'midterm') {
      setMidtermData(data);
    } else {
      setFinalData(data);
    }
  };

  const updateCurrentStep = (step) => {
    const current = getCurrentData();
    setCurrentData({ ...current, step });
    setActiveStep(step);
  };

  const handleGenerateSchedule = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const token = localStorage.getItem('token');
      
      if (!selectedSemester) {
        setError('Please select a semester first');
        setLoading(false);
        return;
      }

      const response = await axios.post(
        'http://localhost:5000/api/scheduling/generate-sections-time-aware',
        { 
          exam_type: examType,
          semester_id: selectedSemester
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        const current = getCurrentData();
        setCurrentData({
          ...current,
          scheduleData: response.data,
          step: 1
        });
        setActiveStep(1);
        setSuccess(`${examType.charAt(0).toUpperCase() + examType.slice(1)} section schedule generated successfully!`);
      } else {
        setError('Failed to generate schedule');
      }
    } catch (err) {
      console.error('Error generating schedule:', err);
      console.error('Error details:', err.response?.data);
      setError(err.response?.data?.message || 'Failed to generate schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRooms = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const current = getCurrentData();

      const response = await axios.post(
        'http://localhost:5000/api/scheduling/assign-rooms-sections',
        {
          schedule: current.scheduleData.schedule,
          exam_type: examType
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setCurrentData({
          ...current,
          roomAssignments: response.data,
          step: 2
        });
        setActiveStep(2);
        setSuccess('Rooms assigned to sections successfully!');
      } else {
        setError('Failed to assign rooms');
      }
    } catch (err) {
      console.error('Error assigning rooms:', err);
      setError(err.response?.data?.message || 'Failed to assign rooms');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSchedule = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const current = getCurrentData();

      const response = await axios.post(
        'http://localhost:5000/api/scheduling/save-sections',
        {
          scheduled_exams: current.roomAssignments.scheduled_exams,
          exam_type: examType, 
          semester_id: selectedSemester,
          generated_by: user.id
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setCurrentData({
          ...current,
          step: 3
        });
        setActiveStep(3);
        setSuccess(`${examType.charAt(0).toUpperCase() + examType.slice(1)} section schedule saved successfully!`);
      } else {
        setError('Failed to save schedule');
      }
    } catch (err) {
      console.error('Error saving schedule:', err);
      setError(err.response?.data?.message || 'Failed to save schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    // const _current = getCurrentData();
    setCurrentData({
      scheduleData: null,
      roomAssignments: null,
      step: 0
    });
    setActiveStep(0);
    setError('');
    setSuccess('');
  };

  const handleResetAll = () => {
    setMidtermData({
      scheduleData: null,
      roomAssignments: null,
      step: 0
    });
    setFinalData({
      scheduleData: null,
      roomAssignments: null,
      step: 0
    });
    setActiveStep(0);
    setExamType('midterm');
    setError('');
    setSuccess('');
  };

  const switchExamType = (type) => {
    if (loading) return;

    setExamType(type);
    const data = type === 'midterm' ? midtermData : finalData;
    setActiveStep(data.step);
    setError('');
    setSuccess('');
  };

  const handleSemesterChange = (event) => {
    setSelectedSemester(event.target.value);
    const current = getCurrentData();
    setCurrentData({
      scheduleData: null,
      roomAssignments: null,
      step: 0
    });
    setActiveStep(0);
  };

  const handleViewTimeSlot = (slot) => {
    setSelectedTimeSlot(slot);
    setViewDialog(true);
  };



  const countByLevel = (level) => sectionsForScheduling.filter((s) => s.level === level).length;

  const totalSections = sectionsForScheduling.length;

  const uniqueCourses = [...new Set(sectionsForScheduling.map(s => s.course_code))].length;

  const getCurrentSemesterName = () => {
    if (!selectedSemester) return 'Loading...';
    
    const semester = semesters.find(s => s.id.toString() === selectedSemester);
    return semester ? semester.semester_name : 'Unknown Semester';
  };

  const currentData = getCurrentData();

  return (
    <Container className="ags-container" maxWidth="lg">
      <Paper className="ags-header paper">
        <div className="ags-header-inner">
          <ScheduleIcon className="ags-header-icon" />
          <div className="ags-header-text">
            <Typography variant="h4" className="ags-title">Section-Based Exam Schedule Generator</Typography>
            <Typography variant="body1" className="ags-subtitle">
              Generate exam schedules by section with semester support
            </Typography>
          </div>
        </div>
        <div className="ags-header-badge">
          {examType.charAt(0).toUpperCase() + examType.slice(1)} Exams
        </div>
      </Paper>

      <Paper className="ags-semester paper">
        <Box display="flex" alignItems="center" gap={2} sx={{ mb: 2 }}>
          <CalendarIcon color="primary" />
          <Typography variant="h6">Semester Selection</Typography>
        </Box>
        
        {loading ? (
          <Box display="flex" justifyContent="center" py={3}>
            <CircularProgress />
          </Box>
        ) : (
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel></InputLabel>
                <Select
                  value={selectedSemester}
                  onChange={handleSemesterChange}
                  label="Select Semester"
                  disabled={loading}
                >
                  {semesters.map((semester) => (
                    <MenuItem key={semester.id} value={semester.id.toString()}>
                      <Box display="flex" justifyContent="space-between" width="100%">
                        <span>{semester.semester_name}</span>
                        {semester.is_current && (
                          <Chip 
                            label="Current" 
                            size="small" 
                            color="primary" 
                            sx={{ ml: 1 }} 
                          />
                        )}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              {selectedSemester && (
                <Box>
                  <Typography variant="body1" gutterBottom>
                    <strong>Selected:</strong> {getCurrentSemesterName()}
                  </Typography>
                  <Typography variant="body2" color="white">
                    Sections: {totalSections} | Courses: {uniqueCourses}
                  </Typography>
                </Box>
              )}
            </Grid>
          </Grid>
        )}
      </Paper>

      <Paper className="ags-stepper paper">
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      {error && (
        <Alert severity="error" className="ags-alert error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" className="ags-alert success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <div className="ags-switcher-wrapper">
        <Paper className="ags-switcher paper">
          <Button
            variant={examType === 'midterm' ? 'contained' : 'outlined'}
            onClick={() => switchExamType('midterm')}
            disabled={loading}
            className="ags-switcher-btn"
          >
            Midterm Exams
            {midtermData.scheduleData && (
              <Chip label={`Step ${midtermData.step + 1}`} size="small" 
                color={midtermData.step === 3 ? 'success' : 'primary'} 
                className="ags-chip-status" 
              />
            )}
          </Button>
          <Button
            variant={examType === 'final' ? 'contained' : 'outlined'}
            onClick={() => switchExamType('final')}
            disabled={loading}
            className="ags-switcher-btn"
          >
            Final Exams
            {finalData.scheduleData && (
              <Chip label={`Step ${finalData.step + 1}`} size="small" 
                color={finalData.step === 3 ? 'success' : 'primary'} 
                className="ags-chip-status" 
              />
            )}
          </Button>
        </Paper>
      </div>

      <Paper className="ags-main paper">
        {activeStep === 0 && (
          <div className="ags-step step-select">
            <Typography variant="h6" className="step-title">
              Step 1: Select Exam Type and Generate Section Schedule
            </Typography>

            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card className="card">
                  <CardContent className="card-content">
                    <Typography variant="subtitle1" className="card-heading">
                      Exam Type Configuration
                    </Typography>

                    <FormControl fullWidth className="form-control" sx={{ mb: 2 }}>
                      <InputLabel>Exam Type</InputLabel>
                      <Select
                        value={examType}
                        label="Exam Type"
                        onChange={(e) => {
                          setExamType(e.target.value);
                        }}
                        disabled={loading}
                        className="select"
                      >
                        <MenuItem value="midterm">Midterm Exams</MenuItem>
                        <MenuItem value="final">Final Exams</MenuItem>
                      </Select>
                    </FormControl>

                    <Typography variant="body2" className="info-text">
                      <strong>Current Configuration:</strong>
                      <br />• Semester: {getCurrentSemesterName()}
                      <br />• Exam Type: {examType.charAt(0).toUpperCase() + examType.slice(1)}
                      <br />• Schedule Type: Section-Based
                      <br />• Conflict Rule: Same level, different departments only
                    </Typography>

                    <Button
                      variant="contained"
                      onClick={handleGenerateSchedule}
                      disabled={loading || totalSections === 0}
                      startIcon={loading ? <CircularProgress size={20} /> : <GenerateIcon />}
                      className="primary-btn"
                      fullWidth
                      sx={{ mt: 2 }}
                    >
                      {loading ? 'Generating...' : `Generate ${examType} Schedule`}
                    </Button>

                    {totalSections === 0 && (
                      <Alert severity="warning" sx={{ mt: 2 }}>
                        No sections available for scheduling in this semester.
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card className="card">
                  <CardContent className="card-content">
                    <Typography variant="subtitle1" className="card-heading">
                      Available Sections for {getCurrentSemesterName()}
                    </Typography>
                    
                    <div className="section-stats">
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', textAlign: 'center' }}>
                            <Typography variant="h4">{totalSections}</Typography>
                            <Typography variant="body2" color="textSecondary">Total Sections</Typography>
                          </Paper>
                        </Grid>
                        <Grid item xs={6}>
                          <Paper elevation={0} sx={{ p: 2, bgcolor: 'grey.50', textAlign: 'center' }}>
                            <Typography variant="h4">{uniqueCourses}</Typography>
                            <Typography variant="body2" color="textSecondary">Unique Courses</Typography>
                          </Paper>
                        </Grid>
                      </Grid>

                      <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                        Sections by Level:
                      </Typography>
                      
                      <div className="level-stats">
                        {[100, 200, 300, 400].map((level) => {
                          const count = countByLevel(level);
                          if (count === 0) return null;
                          return (
                            <div key={level} className="level-row">
                              <Chip 
                                label={`Level ${level}`} 
                                size="small" 
                                className={`chip-level level-${level}`} 
                              />
                              <Typography variant="body2" className="level-count">
                                {count} section{count !== 1 ? 's' : ''}
                              </Typography>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {loading && (
                      <Box display="flex" justifyContent="center" sx={{ mt: 2 }}>
                        <CircularProgress />
                      </Box>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </div>
        )}

        {activeStep === 1 && currentData.scheduleData && (
          <div className="ags-step step-review">
            <div className="step-header">
              <Typography variant="h6" className="step-title">
                Step 2: Review Generated {examType.charAt(0).toUpperCase() + examType.slice(1)} Schedule
              </Typography>
              <Button 
                variant="outlined" 
                onClick={handleAssignRooms} 
                startIcon={<RoomIcon />} 
                disabled={loading}
                className="secondary-btn"
              >
                Assign Rooms to Sections
              </Button>
            </div>

            <Grid container spacing={2} className="stats-grid">
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.scheduleData.total_sections}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Total Sections</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.scheduleData.total_time_slots}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Time Slots</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.scheduleData.sections_scheduled}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Scheduled</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {getCurrentSemesterName().split(' ')[0]}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Semester</Typography>
                </Paper>
              </Grid>
            </Grid>

            <TableContainer component={Paper} className="table-container" sx={{ mt: 3 }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date & Time</TableCell>
                    <TableCell>Sections</TableCell>
                    <TableCell>Total Students</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {currentData.scheduleData.schedule.map((slot, index) => {
                    const sections = slot.sections || [];
                    const totalStudents = sections.reduce((sum, section) => sum + (section.enrolled_students || 0), 0);
                    const isLastSlot = index === currentData.scheduleData.schedule.length - 1;

                    return (
                      <React.Fragment key={index}>
                        <TableRow className={!isLastSlot ? "time-slot-first-row" : ""}>
                          <TableCell>
                            <div className="slot-date">
                              <div className="slot-indicator"></div>
                              <Typography variant="body2" className="slot-date-main">
                                {slot.exam_date || 'No date'}
                              </Typography>
                              <Typography variant="body2" className="slot-time">
                                {slot.start_time || '00:00'} - {slot.end_time || '00:00'}
                              </Typography>
                              <Chip 
                                label={`Slot ${slot.time_slot + 1}`} 
                                size="small" 
                                color="primary" 
                                className="slot-chip" 
                              />
                            </div>
                          </TableCell>
                          <TableCell>
                            {sections.length > 0 ? (
                              <div className="advanced-sections-column">
                                {sections.map((section, idx) => (
                                  <div key={idx} className={`section-card level-${section.level}`}>
                                    <div className="section-card-header">
                                      <div className="section-code-wrapper">
                                        <span className="course-code">{section.course_code}</span>
                                        <Chip 
                                          label={`Sec ${section.section_number}`} 
                                          size="small" 
                                          className="section-badge"
                                        />
                                        <Chip 
                                          label={`L${section.level}`} 
                                          size="small" 
                                          className={`level-badge level-${section.level}`}
                                        />
                                      </div>
                                      <div className="section-meta">
                                        <span className="meta-item">👥 {section.enrolled_students || 0}</span>
                                        <span className="meta-item">👨‍🏫 {section.instructor_name || 'TBA'}</span>
                                      </div>
                                    </div>
                                    <div className="section-card-body">
                                      <Typography variant="body2" className="course-name">
                                        {section.course_name}
                                      </Typography>
                                    </div>
                                    <div className="section-card-footer">
                                      <span className="department-badge">{section.department}</span>
                                      <span className="duration-badge">
                                        {section.duration || (examType === 'midterm' ? '75' : '120')} min
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="no-sections-advanced">
                                <div className="empty-slot-icon">📅</div>
                                <Typography variant="body2" className="muted">No sections</Typography>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" className="student-count">
                              <span className="count-number">{totalStudents}</span>
                              <span className="count-label"> students</span>
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Button 
                              size="small" 
                              onClick={() => handleViewTimeSlot(slot)} 
                              startIcon={<ViewIcon />} 
                              disabled={sections.length === 0}
                              className="link-btn"
                            >
                              Details
                            </Button>
                          </TableCell>
                        </TableRow>
                        {!isLastSlot && (
                          <TableRow className="time-slot-separator">
                            <TableCell colSpan={4} style={{ padding: '0', height: '2px' }} />
                          </TableRow>
                        )}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        )}

        {activeStep === 2 && currentData.roomAssignments && (
          <div className="ags-step step-rooms">
            <div className="step-header">
              <Typography variant="h6" className="step-title">
                Step 3: Review Room Assignments
              </Typography>
              <Button 
                variant="contained" 
                onClick={handleSaveSchedule} 
                startIcon={<SaveIcon />} 
                disabled={loading}
                className="primary-btn"
              >
                Save to Database
              </Button>
            </div>
            
            <Grid container spacing={2} className="stats-grid">
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.roomAssignments.statistics.total_sections}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Total Sections</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.roomAssignments.statistics.assigned_sections}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Assigned</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    {currentData.roomAssignments.statistics.unassigned_sections}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Unassigned</Typography>
                </Paper>
              </Grid>
              <Grid item xs={6} sm={3}>
                <Paper className="stat-card">
                  <Typography variant="h6" className="stat-number">
                    Semester {currentData.roomAssignments.statistics.semester_id}
                  </Typography>
                  <Typography variant="body2" className="stat-label">Semester ID</Typography>
                </Paper>
              </Grid>
            </Grid>

            <TableContainer component={Paper} className="table-container" sx={{ mt: 3 }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Slot</TableCell>
                    <TableCell>Course & Section</TableCell>
                    <TableCell>Level</TableCell>
                    <TableCell>Students</TableCell>
                    <TableCell>Instructor</TableCell>
                    <TableCell>Room</TableCell>
                    <TableCell>Seat Color</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {currentData.roomAssignments.scheduled_exams.map((exam, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Chip label={`Slot ${exam.time_slot + 1}`} size="small" className="slot-chip" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" className="course-line">
                          {exam.course_code} - Section {exam.section_number}
                        </Typography>
                        <Typography variant="caption" className="muted">{exam.course_name}</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={`L${exam.level}`} size="small" className={`chip-level level-${exam.level}`} />
                      </TableCell>
                      <TableCell>{exam.enrolled_students || 0}</TableCell>
                      <TableCell>
                        <Typography variant="body2" className="instructor-name">
                          {exam.instructor_name || 'TBA'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {exam.room_code === 'UNASSIGNED' ? (
                          <Typography color="error">Unassigned</Typography>
                        ) : (
                          <div className="room-info">
                            <Typography variant="body2">{exam.room_code}</Typography>
                            <Typography variant="caption" className="muted">
                              {exam.building} (Cap: {exam.assigned_capacity}/{exam.enrolled_students})
                            </Typography>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {exam.seat_color && (
                          <div className="seat-wrapper">
                            <div className={`seat-dot ${exam.seat_color}`} />
                            <Typography variant="body2" className="seat-label">
                              {exam.seat_color.charAt(0).toUpperCase() + exam.seat_color.slice(1)}
                            </Typography>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {exam.error ? (
                          <Chip label="Error" color="error" size="small" />
                        ) : exam.room_code === 'UNASSIGNED' ? (
                          <Chip label="Pending" color="warning" size="small" />
                        ) : (
                          <Chip label="Assigned" color="success" size="small" />
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Typography variant="h6" className="section-title" sx={{ mt: 3, mb: 2 }}>
              Room Usage Summary
            </Typography>
            
            <Grid container spacing={2} className="room-usage-grid">
              {Object.entries(currentData.roomAssignments.room_usage || {}).map(([slotIndex, rooms]) => (
                <Grid item xs={12} sm={6} md={4} key={slotIndex}>
                  <Paper className="room-usage-card">
                    <Typography variant="subtitle2" className="room-usage-title">
                      Time Slot {parseInt(slotIndex) + 1}
                    </Typography>
                    {Object.entries(rooms).map(([roomId, usage]) => (
                      <div key={roomId} className="room-usage-row">
                        <Typography variant="body2">Room {roomId}: {usage.used_capacity} students</Typography>
                        <div className="seat-chips">
                          {usage.seat_colors_used?.map((color, idx) => (
                            <Chip key={idx} label={color} size="small" className={`chip-seat ${color}`} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </div>
        )}

        {activeStep === 3 && (
          <div className="ags-step step-done">
            <ScheduleIcon className="success-icon" sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" className="done-title" gutterBottom>
              {examType.charAt(0).toUpperCase() + examType.slice(1)} Schedule Saved Successfully!
            </Typography>
            <Typography variant="body1" className="muted" paragraph>
              The {examType} section-based exam schedule has been saved to the database for {getCurrentSemesterName()}.
            </Typography>
            <div className="done-actions">
              <Button 
                variant="contained" 
                onClick={handleResetAll} 
                className="primary-btn"
                sx={{ mr: 2 }}
              >
                Start Over (Reset All)
              </Button>
             </div>
          </div>
        )}

        <div className="ags-actions">
          <div>
            <Button onClick={handleResetAll} startIcon={<RefreshIcon />} className="link-btn">
              Reset All
            </Button>
          </div>

          <div className="actions-right">
            {activeStep > 0 && activeStep < 3 && (
              <Button 
                onClick={() => updateCurrentStep(activeStep - 1)} 
                disabled={loading}
                className="link-btn" 
                sx={{ mr: 1 }}
              >
                Back
              </Button>
            )}
            {activeStep < 3 && activeStep > 0 && (
              <Button onClick={handleReset} disabled={loading} className="warning-btn">
                Reset Current
              </Button>
            )}
          </div>
        </div>
      </Paper>

      <Dialog open={viewDialog} onClose={() => setViewDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle className="dialog-title">
          Time Slot Details{selectedTimeSlot ? ` - Slot ${selectedTimeSlot.time_slot + 1}` : ''}
        </DialogTitle>
        <DialogContent className="dialog-content">
          {selectedTimeSlot && (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Course & Section</TableCell>
                    <TableCell>Level</TableCell>
                    <TableCell>Instructor</TableCell>
                    <TableCell>Duration</TableCell>
                    <TableCell>Students</TableCell>
                    <TableCell>Department</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedTimeSlot.sections.map((section, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Typography variant="body2">
                          {section.course_code} - Section {section.section_number}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {section.course_name}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={`Level ${section.level}`} size="small" />
                      </TableCell>
                      <TableCell>{section.instructor_name || 'TBA'}</TableCell>
                      <TableCell>{section.duration} min</TableCell>
                      <TableCell>{section.enrolled_students || 0}</TableCell>
                      <TableCell>{section.department}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialog(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {loading && (
        <div className="loading-overlay">
          <CircularProgress />
        </div>
      )}
    </Container>
  );
};

export default AdminGenerateSchedule;