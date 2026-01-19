import "../styles/AdminAssignProctors.css";
import React, { useState, useEffect } from 'react';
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
  CardHeader,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stepper,
  Step,
  StepLabel,
  Box,
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  Divider,
  Avatar,
  AvatarGroup,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar
} from '@mui/material';
import {
  People as ProctorsIcon,
  Schedule as ScheduleIcon,
  Assignment as AssignmentIcon,
  CheckCircle as CheckIcon,
  Refresh as RefreshIcon,
  Save as SaveIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Print as PrintIcon,
  Download as DownloadIcon,
  Group as GroupIcon,
  MeetingRoom as MeetingRoomIcon,
  ArrowForward as ArrowForwardIcon,
  ArrowRightAlt as ArrowRightAltIcon,
  Today as TodayIcon,
  Visibility as VisibilityIcon,
  Close as CloseIcon,
  Person as PersonIcon,
  // PersonAdd as PersonAddIcon,
  CalendarMonth as CalendarIcon
} from '@mui/icons-material';
import axios from 'axios';

const AdminAssignProctors = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeStep, setActiveStep] = useState(0);
  const [examType, setExamType] = useState('midterm');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [semesters, setSemesters] = useState([]);
  const [tabValue, setTabValue] = useState(0);

  // Data states
  const [examsNeedingProctors, setExamsNeedingProctors] = useState([]);
  const [generatedAssignments, setGeneratedAssignments] = useState([]);
  const [assignmentStats, setAssignmentStats] = useState(null);
  const [currentAssignments, setCurrentAssignments] = useState([]);
  const [proctorWorkload, setProctorWorkload] = useState([]);
  
  const [groupBy, setGroupBy] = useState('date');
  const [filterBy, setFilterBy] = useState('all');

  const steps = ['Select Parameters', 'Generate Assignments', 'Review & Adjust', 'Save & Finalize'];

  // Fetch semesters on mount
  useEffect(() => {
    const fetchSemesters = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        const response = await axios.get(
          'http://localhost:5000/api/scheduling/semesters',
          { headers: { Authorization: `Bearer ${token}` } }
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

  // Fetch data when semester/exam type changes
  useEffect(() => {
    if (selectedSemester) {
      const fetchData = async () => {
        await fetchExamsNeedingProctors();
        await fetchCurrentAssignments();
        await fetchProctorWorkload();
      };
      fetchData();
    }
  }, [selectedSemester, examType]);

  const fetchExamsNeedingProctors = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/proctors/exams-needing?semester_id=${selectedSemester}&exam_type=${examType}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setExamsNeedingProctors(response.data.exams || []);
      }
    } catch (err) {
      console.error('Error fetching exams needing proctors:', err);
      setError('Failed to load exams data');
    } finally {
      setLoading(false);
    }
  };

  const fetchCurrentAssignments = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/proctors/assignments?semester_id=${selectedSemester}&exam_type=${examType}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setCurrentAssignments(response.data.assignments || []);
      }
    } catch (err) {
      console.error('Error fetching current assignments:', err);
    }
  };

  const fetchProctorWorkload = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/proctors/statistics?semester_id=${selectedSemester}&exam_type=${examType}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setProctorWorkload(response.data.workload || []);
      }
    } catch (err) {
      console.error('Error fetching proctor workload:', err);
    }
  };

  const handleGenerateAssignments = async () => {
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
        'http://localhost:5000/api/proctors/generate',
        {
          semester_id: selectedSemester,
          exam_type: examType,
          max_exams_per_proctor: 3,
          prefer_same_department: true
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setGeneratedAssignments(response.data.assignments || []);
        setAssignmentStats(response.data.statistics || {});
        setActiveStep(2);
        setSuccess('Proctor assignments generated successfully!');
        
        // Update workload display
        if (response.data.proctor_workload) {
          const workloadArray = Object.entries(response.data.proctor_workload).map(([id, count]) => ({
            id: parseInt(id),
            assignment_count: count
          }));
          setProctorWorkload(workloadArray);
        }
      } else {
        setError('Failed to generate assignments');
      }
    } catch (err) {
      console.error('Error generating assignments:', err);
      console.error('Error details:', err.response?.data);
      setError(err.response?.data?.message || 'Failed to generate proctor assignments');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAssignments = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('token');

      const response = await axios.post(
        'http://localhost:5000/api/proctors/save',
        {
          assignments: generatedAssignments,
          semester_id: selectedSemester,
          exam_type: examType
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setActiveStep(3);
        setSuccess('Proctor assignments saved successfully!');
        
        // Refresh current assignments
        fetchCurrentAssignments();
        fetchProctorWorkload();
        fetchExamsNeedingProctors();
      } else {
        setError('Failed to save assignments');
      }
    } catch (err) {
      console.error('Error saving assignments:', err);
      setError(err.response?.data?.message || 'Failed to save proctor assignments');
    } finally {
      setLoading(false);
    }
  };

  const handleManualAssignment = async (action, examId, proctorId, isLead = false) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const response = await axios.post(
        'http://localhost:5000/api/proctors/manual',
        {
          action,
          exam_schedule_id: examId,
          proctor_id: proctorId,
          is_lead_proctor: isLead
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setSuccess(`Proctor ${action === 'add' ? 'added' : 'removed'} successfully`);
        
        // Refresh data
        fetchCurrentAssignments();
        fetchExamsNeedingProctors();
        fetchProctorWorkload();
      } else {
        setError(response.data.message || `Failed to ${action} proctor`);
      }
    } catch (err) {
      console.error(`Error ${action}ing proctor:`, err);
      setError(err.response?.data?.message || `Failed to ${action} proctor`);
    } finally {
      setLoading(false);
    }
  };

  const getCurrentSemesterName = () => {
    if (!selectedSemester) return 'Loading...';
    const semester = semesters.find(s => s.id.toString() === selectedSemester);
    return semester ? semester.semester_name : 'Unknown Semester';
  };

  const getExamAssignments = (examId) => {
    return currentAssignments.filter(a => a.exam_schedule_id === examId);
  };

  const getDepartmentColor = (departmentName) => {
    const colors = {
      'Computer Science & Information Technology': '#4CAF50',
      'Computer and Communications Engineering': '#2196F3',
      'Electrical and Electronics Engineering': '#FF9800',
      'Mechanical Engineering': '#9C27B0',
      'School of Pharmacy': '#F44336',
      'Business Management': '#00BCD4',
      'Unknown': '#757575'
    };
    return colors[departmentName] || colors['Unknown'];
  };

  const handleReset = () => {
    setGeneratedAssignments([]);
    setAssignmentStats(null);
    setActiveStep(1);
    setError('');
    setSuccess('');
  };

  const handleResetAll = () => {
    setGeneratedAssignments([]);
    setAssignmentStats(null);
    setActiveStep(0);
    setError('');
    setSuccess('');
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const renderStatsCard = (title, value, subtitle, icon, color = 'primary') => (
    <Card className="stats-card">
      <CardContent className="stats-card-content">
        <Box className="stats-icon-wrapper" sx={{ color: `${color}.main` }}>
          {icon}
        </Box>
        <Typography variant="h4" className="stats-value">
          {value}
        </Typography>
        <Typography variant="subtitle2" className="stats-title">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" className="stats-subtitle">
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );

  return (
    <Container className="aap-container" maxWidth="xl">
      <Paper className="aap-header paper">
        <div className="aap-header-inner">
          <ProctorsIcon className="aap-header-icon" />
          <div className="aap-header-text">
            <Typography variant="h4" className="aap-title">Proctor Assignment System</Typography>
            <Typography variant="body1" className="aap-subtitle">
              Match instructors with exams from their own academic departments
            </Typography>
          </div>
        </div>
        <div className="aap-header-badge">
          {examType.charAt(0).toUpperCase() + examType.slice(1)} Exams
        </div>
      </Paper>

      {error && (
        <Alert severity="error" className="aap-alert error" onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" className="aap-alert success" onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      <Paper className="aap-stepper paper">
        <Stepper activeStep={activeStep} alternativeLabel>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      <Paper className="aap-controls paper">
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Semester</InputLabel>
              <Select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                label="Semester"
                disabled={loading}
              >
                {semesters.map((semester) => (
                  <MenuItem key={semester.id} value={semester.id.toString()}>
                    <Box display="flex" justifyContent="space-between" width="100%">
                      <span>{semester.semester_name}</span>
                      {semester.is_current && (
                        <Chip label="Current" size="small" color="primary" sx={{ ml: 1 }} />
                      )}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Exam Type</InputLabel>
              <Select
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                label="Exam Type"
                disabled={loading}
              >
                <MenuItem value="midterm">Midterm Exams</MenuItem>
                <MenuItem value="final">Final Exams</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={4}></Grid>
          <Grid item xs={12} md={3}>
            <Box display="flex" gap={1} justifyContent="flex-end">
              <Button
                variant="outlined"
                onClick={fetchExamsNeedingProctors}
                startIcon={<RefreshIcon />}
                disabled={loading}
                className="secondary-btn"
              >
                Refresh
              </Button>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      <Paper className="aap-main paper">
        <Tabs value={tabValue} onChange={handleTabChange} className="aap-tabs">
          <Tab label="Exams Needing Proctors" icon={<ScheduleIcon />} />
          <Tab label="Generated Assignments" icon={<AssignmentIcon />} />
          <Tab label="Current Assignments" icon={<CheckIcon />} />
          <Tab label="Proctor Workload" icon={<GroupIcon />} />
        </Tabs>

        <Divider />

        {tabValue === 0 && (
          <div className="aap-tab-content">
            <div className="tab-header">
              <Typography variant="h6" className="tab-title">
                Exams Needing Proctors ({examsNeedingProctors.length})
              </Typography>
              <Button
                variant="contained"
                onClick={handleGenerateAssignments}
                startIcon={loading ? <CircularProgress size={20} /> : <AssignmentIcon />}
                disabled={loading || examsNeedingProctors.length === 0}
                className="primary-btn"
              >
                {loading ? 'Generating...' : 'Generate Assignments'}
              </Button>
            </div>

            {examsNeedingProctors.length === 0 ? (
              <Alert severity="info" className="empty-alert">
                No exams found needing proctors for {getCurrentSemesterName()} {examType} exams.
              </Alert>
            ) : (
              <TableContainer component={Paper} className="table-container">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Date & Time</TableCell>
                      <TableCell>Course & Section</TableCell>
                      <TableCell>Department</TableCell>
                      <TableCell>Room</TableCell>
                      <TableCell>Instructor</TableCell>
                      <TableCell>Assigned Proctors</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {examsNeedingProctors.map((exam) => {
                      const assignedProctors = getExamAssignments(exam.id);
                      const needs = 2 - assignedProctors.length;
                      
                      return (
                        <TableRow key={exam.id} className="exam-row">
                          <TableCell>
                            <div className="exam-time">
                              <Typography variant="body2" className="exam-date">
                                {exam.exam_date}
                              </Typography>
                              <Typography variant="caption" className="exam-timeslot">
                                {exam.start_time} - {exam.end_time}
                              </Typography>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" className="course-code">
                              {exam.course_code}
                            </Typography>
                            <Typography variant="caption" className="section-info">
                              Section {exam.section_number}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={exam.department_name}
                              size="small"
                              className="department-chip"
                              style={{ backgroundColor: getDepartmentColor(exam.department_name) }}
                            />
                          </TableCell>
                          <TableCell>
                            {exam.room_code ? (
                              <Typography variant="body2">
                                {exam.room_code} ({exam.building})
                              </Typography>
                            ) : (
                              <Typography variant="body2" color="textSecondary">
                                No room assigned
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">
                              {exam.instructor_name}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <div className="proctors-assigned">
                              {assignedProctors.length === 0 ? (
                                <Typography variant="caption" color="error">
                                  No proctors assigned
                                </Typography>
                              ) : (
                                <AvatarGroup max={3} className="proctor-avatar-group">
                                  {assignedProctors.map((assignment) => (
                                    <Tooltip
                                      key={assignment.assignment_id}
                                      title={`${assignment.proctor_name} ${
                                        assignment.is_lead_proctor ? '(Lead)' : ''
                                      }`}
                                    >
                                      <Avatar className="proctor-avatar-small">
                                        {assignment.proctor_name?.charAt(0)}
                                      </Avatar>
                                    </Tooltip>
                                  ))}
                                </AvatarGroup>
                              )}
                              <Typography variant="caption" className="needs-count">
                                Needs {needs} more
                              </Typography>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={assignedProctors.length === 2 ? 'Complete' : 'Incomplete'}
                              color={assignedProctors.length === 2 ? 'success' : 'warning'}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Box display="flex" gap={1}>
                              <Tooltip title="Manual Assignment">
                                <IconButton
                                  size="small"
                                  onClick={() => handleManualAssignment('add', exam.id, null)}
                                  className="action-btn"
                                >
                                  <EditIcon />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </div>
        )}

        {tabValue === 1 && generatedAssignments.length > 0 && (
          <div className="aap-tab-content">
            <div className="tab-header">
              <Typography variant="h6" className="tab-title">
                Generated Assignments ({generatedAssignments.length})
              </Typography>
              <Box display="flex" gap={1}>
                <Button
                  variant="outlined"
                  onClick={handleReset}
                  startIcon={<RefreshIcon />}
                  className="secondary-btn"
                >
                  Regenerate
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSaveAssignments}
                  startIcon={<SaveIcon />}
                  disabled={loading}
                  className="primary-btn save-btn"
                >
                  Save to Database
                </Button>
              </Box>
            </div>

            {assignmentStats && (
              <Grid container spacing={2} className="stats-grid">
                <Grid item xs={6} sm={3}>
                  {renderStatsCard(
                    'Exams',
                    assignmentStats.total_exams,
                    'Total exams',
                    <ScheduleIcon />,
                    'primary'
                  )}
                </Grid>
                <Grid item xs={6} sm={3}>
                  {renderStatsCard(
                    'Assignments',
                    assignmentStats.total_assignments,
                    `${assignmentStats.coverage_percentage || 0}% coverage`,
                    <AssignmentIcon />,
                    'success'
                  )}
                </Grid>
                <Grid item xs={6} sm={3}>
                  {renderStatsCard(
                    'Proctors Used',
                    assignmentStats.proctors_used || 0,
                    `of ${assignmentStats.total_proctors || 0}`,
                    <GroupIcon />,
                    'info'
                  )}
                </Grid>
                <Grid item xs={6} sm={3}>
                  {renderStatsCard(
                    'Dept Matches',
                    `${assignmentStats.department_match_percentage || 0}%`,
                    `${assignmentStats.department_matches || 0} matches`,
                    <CheckIcon />,
                    'warning'
                  )}
                </Grid>
              </Grid>
            )}

            <TableContainer component={Paper} className="table-container" sx={{ mt: 3 }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date & Time</TableCell>
                    <TableCell>Course</TableCell>
                    <TableCell>Department</TableCell>
                    <TableCell>Proctors Assigned</TableCell>
                    <TableCell>Match Score</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {Array.from(new Set(generatedAssignments.map(a => a.exam_schedule_id))).map(examId => {
                    const examAssignments = generatedAssignments.filter(a => a.exam_schedule_id === examId);
                    const exam = examAssignments[0];
                    
                    return (
                      <TableRow key={examId}>
                        <TableCell>
                          <div className="exam-time">
                            <Typography variant="body2">{exam.exam_date}</Typography>
                            <Typography variant="caption">
                              {exam.start_time} - {exam.end_time}
                            </Typography>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{exam.course_code}</Typography>
                          <Typography variant="caption">Sec {exam.section_number}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={exam.exam_department}
                            size="small"
                            className="department-chip"
                            style={{ backgroundColor: getDepartmentColor(exam.exam_department) }}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="proctors-list">
                            {examAssignments.map((assignment, idx) => (
                              <div key={idx} className="proctor-item">
                                <Avatar className="proctor-avatar-small">
                                  {assignment.proctor_name?.charAt(0)}
                                </Avatar>
                                <div className="proctor-info">
                                  <Typography variant="body2">
                                    {assignment.proctor_name}
                                    {assignment.is_lead_proctor && ' 👑'}
                                  </Typography>
                                  <Typography variant="caption">
                                    {assignment.proctor_department}
                                    {assignment.department_match && ' ✓'}
                                  </Typography>
                                </div>
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {Math.round(examAssignments.reduce((sum, a) => sum + (a.score || 0), 0) / examAssignments.length)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={examAssignments.length === 2 ? 'Complete' : 'Incomplete'}
                            color={examAssignments.length === 2 ? 'success' : 'warning'}
                            size="small"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        )}

        {tabValue === 2 && (
          <div className="aap-tab-content">
            <div className="tab-header">
              <Typography variant="h6" className="tab-title">
                Current Assignments ({currentAssignments.length})
              </Typography>
              <Box display="flex" gap={1}>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel>Group By</InputLabel>
                  <Select
                    value={groupBy}
                    onChange={(e) => setGroupBy(e.target.value)}
                    label="Group By"
                  >
                    <MenuItem value="date">Date</MenuItem>
                    <MenuItem value="proctor">Proctor</MenuItem>
                    {/* <MenuItem value="department">Department</MenuItem> */}
                    <MenuItem value="room">Room</MenuItem>
                    <MenuItem value="none">None (List)</MenuItem>
                  </Select>
                </FormControl>
                {/* <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Filter</InputLabel>
                  <Select
                    value={filterBy}
                    onChange={(e) => setFilterBy(e.target.value)}
                    label="Filter"
                  >
                    <MenuItem value="all">All</MenuItem>
                    <MenuItem value="lead">Lead Proctors</MenuItem>
                    <MenuItem value="same_dept">Same Department</MenuItem>
                    <MenuItem value="cross_dept">Cross Department</MenuItem>
                    <MenuItem value="today">Today & Future</MenuItem>
                  </Select>
                </FormControl> */}
                {/* <Button
                  variant="outlined"
                  startIcon={<PrintIcon />}
                  className="secondary-btn"
                >
                  Print
                </Button>
                <Button
                  variant="contained"
                  startIcon={<DownloadIcon />}
                  className="primary-btn"
                >
                  Export
                </Button> */}
              </Box>
            </div>

            {currentAssignments.length === 0 ? (
              <Alert severity="info" className="empty-alert">
                <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
                  <ScheduleIcon sx={{ fontSize: 48, color: 'info.main' }} />
                  <Typography>
                    No proctor assignments found for {getCurrentSemesterName()} {examType} exams.
                  </Typography>
                  <Button
                    variant="outlined"
                    onClick={handleGenerateAssignments}
                    startIcon={<AssignmentIcon />}
                  >
                    Generate Assignments
                  </Button>
                </Box>
              </Alert>
            ) : (
              <>
                {/* Stats Summary */}
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={6} sm={3}>
                    <Paper className="summary-card" elevation={0}>
                      <Box className="summary-content">
                        <GroupIcon className="summary-icon" />
                        <div>
                          <Typography variant="h5">
                            {new Set(currentAssignments.map(a => a.proctor_id)).size}
                          </Typography>
                          <Typography variant="caption">Proctors Assigned</Typography>
                        </div>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Paper className="summary-card" elevation={0}>
                      <Box className="summary-content">
                        <CheckIcon className="summary-icon success" />
                        <div>
                          <Typography variant="h5">
                            {currentAssignments.filter(a => a.course_department_id === a.proctor_department_id).length}
                          </Typography>
                          <Typography variant="caption">Same Department</Typography>
                        </div>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Paper className="summary-card" elevation={0}>
                      <Box className="summary-content">
                        <PersonIcon className="summary-icon primary" />
                        <div>
                          <Typography variant="h5">
                            {currentAssignments.filter(a => a.is_lead_proctor).length}
                          </Typography>
                          <Typography variant="caption">Lead Proctors</Typography>
                        </div>
                      </Box>
                    </Paper>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Paper className="summary-card" elevation={0}>
                      <Box className="summary-content">
                        <CalendarIcon className="summary-icon warning" />
                        <div>
                          <Typography variant="h5">
                            {[...new Set(currentAssignments.map(a => a.exam_date))].length}
                          </Typography>
                          <Typography variant="caption">Exam Days</Typography>
                        </div>
                      </Box>
                    </Paper>
                  </Grid>
                </Grid>

                {/* Grouped View */}
                {groupBy === 'date' && (
                  <div className="grouped-view date-group">
                    {Object.entries(
                      currentAssignments.reduce((groups, assignment) => {
                        const date = assignment.exam_date;
                        if (!groups[date]) groups[date] = [];
                        groups[date].push(assignment);
                        return groups;
                      }, {})
                    )
                    .sort(([dateA], [dateB]) => new Date(dateA) - new Date(dateB))
                    .map(([date, assignments]) => (
                      <Card key={date} className="date-group-card" sx={{ mb: 3 }}>
                        <CardHeader
                          title={
                            <Box display="flex" justifyContent="space-between" alignItems="center">
                              <Typography variant="h6">
                                {new Date(date).toLocaleDateString('en-US', {
                                  weekday: 'long',
                                  year: 'numeric',
                                  month: 'long',
                                  day: 'numeric'
                                })}
                              </Typography>
                              <Chip
                                label={`${assignments.length} assignments`}
                                color="primary"
                                size="small"
                              />
                            </Box>
                          }
                          subheader={`${[...new Set(assignments.map(a => a.room_code))].length} rooms, ${[...new Set(assignments.map(a => a.proctor_id))].length} proctors`}
                        />
                        <Divider />
                        <CardContent>
                          <Grid container spacing={2}>
                            {assignments.map((assignment) => (
                              <Grid item xs={12} md={6} key={assignment.assignment_id}>
                                <Paper className="assignment-card" elevation={1}>
                                  <Box className="assignment-card-header">
                                    <Typography variant="subtitle2" className="time-slot">
                                      {assignment.start_time} - {assignment.end_time}
                                    </Typography>
                                    <Chip
                                      label={assignment.room_code || 'No Room'}
                                      size="small"
                                      variant="outlined"
                                    />
                                  </Box>
                                  <Box className="assignment-card-body">
                                    <Typography variant="body1" className="course-info">
                                      {assignment.course_code} - Sec {assignment.section_number}
                                    </Typography>
                                    <Typography variant="caption" color="textSecondary">
                                      {assignment.course_name}
                                    </Typography>
                                    <Box className="department-row" sx={{ mt: 1 }}>
                                      <Chip
                                        label={assignment.course_department}
                                        size="small"
                                        className="department-chip"
                                        style={{ backgroundColor: getDepartmentColor(assignment.course_department) }}
                                      />
                                      <ArrowForwardIcon fontSize="small" sx={{ mx: 1, color: 'text.secondary' }} />
                                      <Chip
                                        label={assignment.proctor_department}
                                        size="small"
                                        className={`department-chip ${assignment.course_department_id === assignment.proctor_department_id ? 'match' : 'no-match'}`}
                                        style={{ backgroundColor: getDepartmentColor(assignment.proctor_department) }}
                                      />
                                    </Box>
                                    <Box className="proctor-info" sx={{ mt: 2 }}>
                                      <Avatar className="proctor-avatar-small">
                                        {assignment.proctor_name?.charAt(0)}
                                      </Avatar>
                                      <Box sx={{ ml: 1 }}>
                                        <Typography variant="body2">
                                          {assignment.proctor_name}
                                          {assignment.is_lead_proctor && (
                                            <Chip
                                              label="Lead"
                                              size="small"
                                              color="primary"
                                              sx={{ ml: 1 }}
                                            />
                                          )}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary">
                                          {assignment.proctor_email}
                                        </Typography>
                                      </Box>
                                      <IconButton
                                        size="small"
                                        onClick={() => handleManualAssignment('remove', assignment.exam_schedule_id, assignment.proctor_id)}
                                        className="delete-btn"
                                        sx={{ ml: 'auto' }}
                                      >
                                        <DeleteIcon />
                                      </IconButton>
                                    </Box>
                                  </Box>
                                </Paper>
                              </Grid>
                            ))}
                          </Grid>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {groupBy === 'proctor' && (
                  <div className="grouped-view proctor-group">
                    <Grid container spacing={3}>
                      {Object.entries(
                        currentAssignments.reduce((groups, assignment) => {
                          const proctorId = assignment.proctor_id;
                          if (!groups[proctorId]) {
                            groups[proctorId] = {
                              proctor: assignment,
                              assignments: []
                            };
                          }
                          groups[proctorId].assignments.push(assignment);
                          return groups;
                        }, {})
                      )
                      .map(([proctorId, { proctor, assignments }]) => (
                        <Grid item xs={12} md={6} key={proctorId}>
                          <Card className="proctor-card-detailed">
                            <CardHeader
                              avatar={
                                <Avatar className="proctor-avatar-large">
                                  {proctor.proctor_name?.charAt(0)}
                                </Avatar>
                              }
                              title={
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Typography variant="h6">{proctor.proctor_name}</Typography>
                                  {assignments.filter(a => a.is_lead_proctor).length > 0 && (
                                    <Chip label="Has Lead Role" size="small" color="primary" />
                                  )}
                                </Box>
                              }
                              subheader={
                                <Box>
                                  <Typography variant="caption">{proctor.proctor_email}</Typography>
                                  <Chip
                                    label={proctor.proctor_department}
                                    size="small"
                                    className="department-chip"
                                    style={{ backgroundColor: getDepartmentColor(proctor.proctor_department) }}
                                    sx={{ ml: 1 }}
                                  />
                                </Box>
                              }
                            />
                            <Divider />
                            <CardContent>
                              <Typography variant="subtitle2" gutterBottom>
                                Assigned Exams ({assignments.length})
                              </Typography>
                              <List dense>
                                {assignments
                                  .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date))
                                  .map((assignment) => (
                                    <ListItem
                                      key={assignment.assignment_id}
                                      className="proctor-assignment-item"
                                      secondaryAction={
                                        <IconButton
                                          edge="end"
                                          size="small"
                                          onClick={() => handleManualAssignment('remove', assignment.exam_schedule_id, assignment.proctor_id)}
                                        >
                                          <DeleteIcon fontSize="small" />
                                        </IconButton>
                                      }
                                    >
                                      <ListItemAvatar>
                                        <Avatar className="time-avatar">
                                          {assignment.start_time.substring(0, 2)}
                                        </Avatar>
                                      </ListItemAvatar>
                                      <ListItemText
                                        primary={
                                          <Box display="flex" justifyContent="space-between">
                                            <Typography variant="body2">
                                              {assignment.course_code} - Sec {assignment.section_number}
                                            </Typography>
                                            <Chip
                                              label={assignment.is_lead_proctor ? 'Lead' : 'Proctor'}
                                              size="small"
                                              color={assignment.is_lead_proctor ? 'primary' : 'default'}
                                            />
                                          </Box>
                                        }
                                        secondary={
                                          <Box>
                                            <Typography variant="caption">
                                              {assignment.exam_date} | {assignment.room_code}
                                            </Typography>
                                            <Chip
                                              label={assignment.course_department}
                                              size="small"
                                              className="department-chip-small"
                                              style={{ backgroundColor: getDepartmentColor(assignment.course_department) }}
                                              sx={{ ml: 1 }}
                                            />
                                          </Box>
                                        }
                                      />
                                    </ListItem>
                                  ))}
                              </List>
                              <Box className="proctor-stats" sx={{ mt: 2, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                                <Grid container spacing={1}>
                                  <Grid item xs={4}>
                                    <Typography variant="caption" display="block" color="textSecondary">
                                      Same Dept
                                    </Typography>
                                    <Typography variant="body2">
                                      {assignments.filter(a => a.course_department_id === a.proctor_department_id).length}
                                    </Typography>
                                  </Grid>
                                  <Grid item xs={4}>
                                    <Typography variant="caption" display="block" color="textSecondary">
                                      Lead Roles
                                    </Typography>
                                    <Typography variant="body2">
                                      {assignments.filter(a => a.is_lead_proctor).length}
                                    </Typography>
                                  </Grid>
                                  <Grid item xs={4}>
                                    <Typography variant="caption" display="block" color="textSecondary">
                                      Days
                                    </Typography>
                                    <Typography variant="body2">
                                      {[...new Set(assignments.map(a => a.exam_date))].length}
                                    </Typography>
                                  </Grid>
                                </Grid>
                              </Box>
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </div>
                )}

                {groupBy === 'room' && (
                  <div className="grouped-view room-group">
                    <Grid container spacing={2}>
                      {Object.entries(
                        currentAssignments.reduce((groups, assignment) => {
                          const room = assignment.room_code || 'No Room';
                          if (!groups[room]) groups[room] = [];
                          groups[room].push(assignment);
                          return groups;
                        }, {})
                      ).map(([room, assignments]) => (
                        <Grid item xs={12} key={room}>
                          <Card className="room-card">
                            <CardHeader
                              title={
                                <Box display="flex" alignItems="center" gap={1}>
                                  <MeetingRoomIcon />
                                  <Typography variant="h6">{room}</Typography>
                                  <Chip
                                    label={`${assignments.length} exams`}
                                    size="small"
                                    color="primary"
                                  />
                                  <Chip
                                    label={`${[...new Set(assignments.map(a => a.exam_date))].length} days`}
                                    size="small"
                                    variant="outlined"
                                  />
                                </Box>
                              }
                            />
                            <Divider />
                            <CardContent>
                              <TableContainer>
                                <Table size="small">
                                  <TableHead>
                                    <TableRow>
                                      <TableCell>Date & Time</TableCell>
                                      <TableCell>Course</TableCell>
                                      <TableCell>Proctors</TableCell>
                                      <TableCell>Departments</TableCell>
                                      <TableCell>Actions</TableCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {assignments
                                      .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date))
                                      .map((assignment) => (
                                        <TableRow key={assignment.assignment_id}>
                                          <TableCell>
                                            <Box>
                                              <Typography variant="body2">{assignment.exam_date}</Typography>
                                              <Typography variant="caption">
                                                {assignment.start_time} - {assignment.end_time}
                                              </Typography>
                                            </Box>
                                          </TableCell>
                                          <TableCell>
                                            <Box>
                                              <Typography variant="body2">
                                                {assignment.course_code} - Sec {assignment.section_number}
                                              </Typography>
                                              <Typography variant="caption">
                                                {assignment.course_name}
                                              </Typography>
                                            </Box>
                                          </TableCell>
                                          <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                              <Avatar className="proctor-avatar-extra-small">
                                                {assignment.proctor_name?.charAt(0)}
                                              </Avatar>
                                              <Box>
                                                <Typography variant="body2">
                                                  {assignment.proctor_name}
                                                </Typography>
                                                <Chip
                                                  label={assignment.is_lead_proctor ? 'Lead' : 'Proctor'}
                                                  size="small"
                                                  color={assignment.is_lead_proctor ? 'primary' : 'default'}
                                                />
                                              </Box>
                                            </Box>
                                          </TableCell>
                                          <TableCell>
                                            <Box display="flex" alignItems="center" gap={1}>
                                              <Chip
                                                label={assignment.course_department}
                                                size="small"
                                                className="department-chip-tiny"
                                                style={{ backgroundColor: getDepartmentColor(assignment.course_department) }}
                                              />
                                              <ArrowForwardIcon fontSize="small" />
                                              <Chip
                                                label={assignment.proctor_department}
                                                size="small"
                                                className="department-chip-tiny"
                                                style={{ backgroundColor: getDepartmentColor(assignment.proctor_department) }}
                                              />
                                            </Box>
                                          </TableCell>
                                          <TableCell>
                                            <IconButton
                                              size="small"
                                              onClick={() => handleManualAssignment('remove', assignment.exam_schedule_id, assignment.proctor_id)}
                                            >
                                              <DeleteIcon />
                                            </IconButton>
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                  </TableBody>
                                </Table>
                              </TableContainer>
                            </CardContent>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                  </div>
                )}

                {groupBy === 'none' && (
                  <div className="list-view">
                    <TableContainer component={Paper} className="advanced-table">
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Date</TableCell>
                            <TableCell>Time</TableCell>
                            <TableCell>Course & Section</TableCell>
                            <TableCell>Room</TableCell>
                            <TableCell>Proctor</TableCell>
                            <TableCell>Departments</TableCell>
                            <TableCell>Match</TableCell>
                            <TableCell>Role</TableCell>
                            <TableCell>Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {currentAssignments
                            .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date))
                            .map((assignment) => (
                              <TableRow key={assignment.assignment_id} className="advanced-row">
                                <TableCell>
                                  <Typography variant="body2" className="date-cell">
                                    {new Date(assignment.exam_date).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric'
                                    })}
                                  </Typography>
                                  <Typography variant="caption" className="weekday">
                                    {new Date(assignment.exam_date).toLocaleDateString('en-US', {
                                      weekday: 'short'
                                    })}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Box className="time-cell">
                                    <Typography variant="body2">{assignment.start_time}</Typography>
                                    <Typography variant="caption">to</Typography>
                                    <Typography variant="body2">{assignment.end_time}</Typography>
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  <Box className="course-cell">
                                    <Typography variant="body2" className="course-code">
                                      {assignment.course_code}
                                    </Typography>
                                    <Typography variant="caption">
                                      Sec {assignment.section_number}
                                    </Typography>
                                    <Typography variant="caption" color="textSecondary" display="block">
                                      {assignment.course_name}
                                    </Typography>
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={assignment.room_code || 'N/A'}
                                    size="small"
                                    variant="outlined"
                                    icon={<MeetingRoomIcon fontSize="small" />}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Box className="proctor-cell">
                                    <Avatar className="proctor-avatar-small">
                                      {assignment.proctor_name?.charAt(0)}
                                    </Avatar>
                                    <Box sx={{ ml: 1 }}>
                                      <Typography variant="body2">{assignment.proctor_name}</Typography>
                                      <Typography variant="caption">{assignment.proctor_email}</Typography>
                                    </Box>
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  <Box className="department-cell">
                                    <Chip
                                      label={assignment.course_department}
                                      size="small"
                                      className="department-chip"
                                      style={{ backgroundColor: getDepartmentColor(assignment.course_department) }}
                                    />
                                    <ArrowRightAltIcon fontSize="small" sx={{ mx: 0.5 }} />
                                    <Chip
                                      label={assignment.proctor_department}
                                      size="small"
                                      className={`department-chip ${assignment.course_department_id === assignment.proctor_department_id ? 'match' : 'no-match'}`}
                                      style={{ backgroundColor: getDepartmentColor(assignment.proctor_department) }}
                                    />
                                  </Box>
                                </TableCell>
                                <TableCell>
                                  {assignment.course_department_id === assignment.proctor_department_id ? (
                                    <CheckIcon color="success" />
                                  ) : (
                                    <CloseIcon color="error" />
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={assignment.is_lead_proctor ? 'Lead' : 'Proctor'}
                                    size="small"
                                    color={assignment.is_lead_proctor ? 'primary' : 'default'}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Box className="action-cell">
                                    <Tooltip title="Remove Assignment">
                                      <IconButton
                                        size="small"
                                        onClick={() => handleManualAssignment('remove', assignment.exam_schedule_id, assignment.proctor_id)}
                                        className="delete-btn"
                                      >
                                        <DeleteIcon />
                                      </IconButton>
                                    </Tooltip>
                                    <Tooltip title="View Details">
                                      <IconButton size="small" className="view-btn">
                                        <VisibilityIcon />
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                </TableCell>
                              </TableRow>
                            ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </div>
                )}

                {/* Calendar View (Optional) */}
                {groupBy === 'calendar' && (
                  <div className="calendar-view">
                    <Card>
                      <CardHeader
                        title="Calendar View"
                        subheader="Drag and drop to reschedule"
                        action={
                          <Button startIcon={<TodayIcon />}>Today</Button>
                        }
                      />
                      <CardContent>
                        <Typography color="textSecondary">
                          Calendar view would show assignments on a calendar grid
                        </Typography>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tabValue === 3 && (
          <div className="aap-tab-content">
            <div className="tab-header">
              <Typography variant="h6" className="tab-title">
                Proctor Workload Distribution
              </Typography>
              <Button
                variant="outlined"
                onClick={fetchProctorWorkload}
                startIcon={<RefreshIcon />}
                className="secondary-btn"
              >
                Refresh
              </Button>
            </div>

            {proctorWorkload.length === 0 ? (
              <Alert severity="info" className="empty-alert">
                No workload data available.
              </Alert>
            ) : (
              <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                  <TableContainer component={Paper} className="table-container">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Proctor</TableCell>
                          <TableCell>Department</TableCell>
                          <TableCell>Total Assignments</TableCell>
                          <TableCell>Lead Assignments</TableCell>
                          <TableCell>Workload %</TableCell>
                          <TableCell>Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {proctorWorkload
                          .sort((a, b) => (b.assignment_count || 0) - (a.assignment_count || 0))
                          .map((proctor) => {
                            const workloadPercent = ((proctor.assignment_count || 0) / 3) * 100;
                            
                            return (
                              <TableRow key={proctor.id}>
                                <TableCell>
                                  <div className="proctor-info">
                                    <Avatar className="proctor-avatar-small">
                                      {proctor.full_name?.charAt(0)}
                                    </Avatar>
                                    <div>
                                      <Typography variant="body2">{proctor.full_name}</Typography>
                                      <Typography variant="caption">{proctor.email}</Typography>
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={proctor.department_name || 'No Department'}
                                    size="small"
                                    className="department-chip"
                                    style={{ backgroundColor: getDepartmentColor(proctor.department_name) }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Typography variant="body2">
                                    {proctor.assignment_count || 0}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <Typography variant="body2">
                                    {proctor.lead_count || 0}
                                  </Typography>
                                </TableCell>
                                <TableCell>
                                  <div className="workload-bar-container">
                                    <div
                                      className={`workload-bar ${workloadPercent > 100 ? 'overloaded' : workloadPercent > 80 ? 'high' : 'normal'}`}
                                      style={{ width: `${Math.min(workloadPercent, 100)}%` }}
                                    />
                                    <Typography variant="caption" className="workload-percent">
                                      {Math.round(workloadPercent)}%
                                    </Typography>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    label={proctor.assignment_count === 0 ? 'Available' : 
                                           workloadPercent > 100 ? 'Overloaded' : 
                                           workloadPercent > 80 ? 'High' : 'Normal'}
                                    color={proctor.assignment_count === 0 ? 'default' : 
                                           workloadPercent > 100 ? 'error' : 
                                           workloadPercent > 80 ? 'warning' : 'success'}
                                    size="small"
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Card className="workload-summary-card">
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Workload Summary
                      </Typography>
                      <List>
                        <ListItem>
                          <ListItemText
                            primary="Total Proctors"
                            secondary={proctorWorkload.length}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemText
                            primary="Active Proctors"
                            secondary={proctorWorkload.filter(p => (p.assignment_count || 0) > 0).length}
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemText
                            primary="Average Assignments"
                            secondary={
                              (proctorWorkload.reduce((sum, p) => sum + (p.assignment_count || 0), 0) / 
                              proctorWorkload.length).toFixed(1)
                            }
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemText
                            primary="Max Assignments"
                            secondary={Math.max(...proctorWorkload.map(p => p.assignment_count || 0))}
                          />
                        </ListItem>
                        <Divider />
                        <ListItem>
                          <ListItemText
                            primary="Recommendation"
                            secondary={
                              proctorWorkload.filter(p => (p.assignment_count || 0) > 3).length > 0
                                ? 'Some proctors are overloaded. Consider redistributing.'
                                : 'Workload distribution is balanced.'
                            }
                          />
                        </ListItem>
                      </List>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}
          </div>
        )}
      </Paper>

      {/* Actions Footer - Like Schedule Generator */}
      <div className="aap-actions">
        <div>
          <Button onClick={handleResetAll} startIcon={<RefreshIcon />} className="link-btn">
            Reset All
          </Button>
        </div>

        <div className="actions-right">
          {activeStep > 0 && activeStep < 3 && (
            <Button 
              onClick={() => setActiveStep(activeStep - 1)} 
              disabled={loading}
              className="link-btn" 
              sx={{ mr: 1 }}
            >
              Back
            </Button>
          )}
          {activeStep === 1 && (
            <Button 
              onClick={handleGenerateAssignments}
              disabled={loading || examsNeedingProctors.length === 0}
              variant="contained"
              className="primary-btn"
              sx={{ mr: 1 }}
            >
              Generate Assignments
            </Button>
          )}
          {activeStep === 2 && generatedAssignments.length > 0 && (
            <>
              <Button 
                onClick={handleReset}
                disabled={loading}
                variant="outlined"
                className="secondary-btn"
                sx={{ mr: 1 }}
              >
                Regenerate
              </Button>
              <Button 
                onClick={handleSaveAssignments}
                disabled={loading}
                variant="contained"
                startIcon={<SaveIcon />}
                className="primary-btn save-btn"
              >
                Save to Database
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <CircularProgress />
          <Typography variant="body1" className="loading-text">
            Processing proctor assignments...
          </Typography>
        </div>
      )}
    </Container>
  );
};

export default AdminAssignProctors;