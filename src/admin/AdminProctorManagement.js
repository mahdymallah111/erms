// admin/AdminProctorManagement.js
import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Paper, Grid, Card, CardContent,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Chip, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  Alert, Snackbar, CircularProgress, Tooltip, Badge,
  Tabs, Tab, Accordion, AccordionSummary, AccordionDetails,
  Switch, FormControlLabel
} from '@mui/material';
import {
  People, Schedule, Assignment, CheckCircle, Cancel,
  Add, Delete, Visibility, Refresh, Download, FilterList,
  ExpandMore, Warning, PersonAdd, AutoFixHigh, History,
  BarChart, Notifications, SwapHoriz, CalendarToday
} from '@mui/icons-material';
import axios from 'axios';
import { format } from 'date-fns';

const AdminProctorManagement = () => {
  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [availableProctors, setAvailableProctors] = useState([]);
  const [assignedProctors, setAssignedProctors] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [autoAssignDialogOpen, setAutoAssignDialogOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [activeTab, setActiveTab] = useState(0);
  const [filters, setFilters] = useState({
    examType: 'all',
    dateFrom: '',
    dateTo: '',
    department: 'all'
  });
  const [workloadReport, setWorkloadReport] = useState(null);

  // Fetch scheduled exams
  const fetchScheduledExams = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Fetch both midterm and final schedules
      const [midtermRes, finalRes] = await Promise.all([
        axios.get('http://localhost:5000/api/scheduling/view/midterm', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/scheduling/view/final', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      const allExams = [
        ...midtermRes.data.map(exam => ({ ...exam, exam_type: 'midterm' })),
        ...finalRes.data.map(exam => ({ ...exam, exam_type: 'final' }))
      ];
      
      // Fetch proctor counts for each exam
      const examsWithProctorCounts = await Promise.all(
        allExams.map(async (exam) => {
          try {
            const proctorsRes = await axios.get(
              `http://localhost:5000/api/admin/exams/${exam.id}/proctors`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            return {
              ...exam,
              proctor_count: proctorsRes.data.stats.total_assigned,
              head_proctor_count: proctorsRes.data.stats.head_proctors,
              confirmed_proctors: proctorsRes.data.stats.confirmed
            };
          } catch (err) {
            return { ...exam, proctor_count: 0, head_proctor_count: 0, confirmed_proctors: 0 };
          }
        })
      );
      
      setExams(examsWithProctorCounts);
    } catch (error) {
      console.error('Error fetching exams:', error);
      showSnackbar('Failed to load exams', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fetch available proctors for selected exam
  const fetchAvailableProctors = async (examId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/admin/proctors/available?exam_id=${examId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAvailableProctors(response.data.available_proctors || []);
      return response.data;
    } catch (error) {
      console.error('Error fetching available proctors:', error);
      showSnackbar('Failed to load available proctors', 'error');
      return null;
    }
  };

  // Fetch assigned proctors for selected exam
  const fetchAssignedProctors = async (examId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/admin/exams/${examId}/proctors`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAssignedProctors(response.data.assigned_proctors || []);
      return response.data;
    } catch (error) {
      console.error('Error fetching assigned proctors:', error);
      showSnackbar('Failed to load assigned proctors', 'error');
      return null;
    }
  };

  // Handle exam selection
  const handleSelectExam = async (exam) => {
    setSelectedExam(exam);
    const [availableData, assignedData] = await Promise.all([
      fetchAvailableProctors(exam.id),
      fetchAssignedProctors(exam.id)
    ]);
    
    // Calculate required proctors
    const roomCapacity = exam.total_capacity || 100;
    const requiredProctors = {
      head_proctor: 1,
      assistant_proctors: roomCapacity < 50 ? 1 : roomCapacity < 100 ? 2 : 3
    };
    
    setSelectedExam(prev => ({
      ...prev,
      ...availableData?.exam_details,
      required_proctors: requiredProctors,
      room_capacity: roomCapacity
    }));
    
    setDialogOpen(true);
  };

  // Assign proctor to exam
  const handleAssignProctor = async (instructorId, proctorRole) => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/admin/proctors/assign',
        {
          exam_schedule_id: selectedExam.id,
          assignments: [{ instructor_id: instructorId, proctor_role: proctorRole }]
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Refresh data
      await Promise.all([
        fetchAvailableProctors(selectedExam.id),
        fetchAssignedProctors(selectedExam.id)
      ]);
      
      showSnackbar('Proctor assigned successfully', 'success');
      fetchScheduledExams(); // Update exam list
    } catch (error) {
      console.error('Error assigning proctor:', error);
      showSnackbar('Failed to assign proctor', 'error');
    }
  };

  // Remove proctor assignment
  const handleRemoveProctor = async (assignmentId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `http://localhost:5000/api/admin/proctors/${assignmentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Refresh data
      await fetchAssignedProctors(selectedExam.id);
      showSnackbar('Proctor removed successfully', 'success');
      fetchScheduledExams(); // Update exam list
    } catch (error) {
      console.error('Error removing proctor:', error);
      showSnackbar('Failed to remove proctor', 'error');
    }
  };

  // Auto-assign proctors
  const handleAutoAssign = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/admin/proctors/auto-assign',
        { exam_schedule_id: selectedExam.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Refresh data
      await Promise.all([
        fetchAvailableProctors(selectedExam.id),
        fetchAssignedProctors(selectedExam.id)
      ]);
      
      showSnackbar(response.data.message, 'success');
      fetchScheduledExams(); // Update exam list
    } catch (error) {
      console.error('Error auto-assigning proctors:', error);
      showSnackbar(error.response?.data?.message || 'Failed to auto-assign proctors', 'error');
    }
  };

  // Bulk assign proctors
  const handleBulkAssign = async (assignments) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/admin/proctors/bulk-assign',
        { assignments },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      showSnackbar(response.data.message, 'success');
      setBulkDialogOpen(false);
      fetchScheduledExams(); // Update exam list
    } catch (error) {
      console.error('Error bulk assigning proctors:', error);
      showSnackbar('Failed to bulk assign proctors', 'error');
    }
  };

  // Fetch workload report
  const fetchWorkloadReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:5000/api/admin/proctors/workload-report?${new URLSearchParams(filters)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setWorkloadReport(response.data);
    } catch (error) {
      console.error('Error fetching workload report:', error);
      showSnackbar('Failed to load workload report', 'error');
    }
  };

  // Snackbar helper
  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  // Initialize
  useEffect(() => {
    fetchScheduledExams();
  }, []);

  useEffect(() => {
    if (activeTab === 2) { // Workload report tab
      fetchWorkloadReport();
    }
  }, [activeTab, filters]);

  // Filter exams
  const filteredExams = exams.filter(exam => {
    if (filters.examType !== 'all' && exam.exam_type !== filters.examType) return false;
    if (filters.dateFrom && new Date(exam.exam_date) < new Date(filters.dateFrom)) return false;
    if (filters.dateTo && new Date(exam.exam_date) > new Date(filters.dateTo)) return false;
    return true;
  });

  // Calculate statistics
  const stats = {
    totalExams: exams.length,
    examsWithProctors: exams.filter(e => e.proctor_count > 0).length,
    totalProctorAssignments: exams.reduce((sum, e) => sum + e.proctor_count, 0),
    pendingConfirmations: exams.reduce((sum, e) => sum + (e.proctor_count - e.confirmed_proctors), 0)
  };

  if (loading && exams.length === 0) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          <People sx={{ verticalAlign: 'middle', mr: 2 }} />
          Proctor Management
        </Typography>
        <Typography color="text.secondary">
          Assign and manage proctors for scheduled exams
        </Typography>
      </Box>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Exams
              </Typography>
              <Typography variant="h4">
                {stats.totalExams}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                With Proctors
              </Typography>
              <Typography variant="h4" color="primary">
                {stats.examsWithProctors}
              </Typography>
              {/* <Typography variant="body2">
                {Math.round((stats.examsWithProctors / stats.totalExams) * 100)}% coverage
              </Typography> */}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Total Assignments
              </Typography>
              <Typography variant="h4">
                {stats.totalProctorAssignments}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Pending Confirmations
              </Typography>
              <Typography variant="h4" color={stats.pendingConfirmations > 0 ? 'warning.main' : 'success.main'}>
                {stats.pendingConfirmations}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, val) => setActiveTab(val)}>
          <Tab icon={<Schedule />} label="Exam Schedule" />
          <Tab icon={<Assignment />} label="Proctor Assignment" />
          <Tab icon={<BarChart />} label="Workload Report" />
          <Tab icon={<History />} label="Assignment History" />
        </Tabs>
      </Paper>

      {/* Exam Schedule Tab */}
      {activeTab === 0 && (
        <Box>
          {/* Filters */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Exam Type</InputLabel>
                  <Select
                    value={filters.examType}
                    onChange={(e) => setFilters({ ...filters, examType: e.target.value })}
                    label="Exam Type"
                  >
                    <MenuItem value="all">All Types</MenuItem>
                    <MenuItem value="midterm">Midterm</MenuItem>
                    <MenuItem value="final">Final</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="From Date"
                  InputLabelProps={{ shrink: true }}
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="To Date"
                  InputLabelProps={{ shrink: true }}
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<FilterList />}
                  onClick={() => setFilters({
                    examType: 'all',
                    dateFrom: '',
                    dateTo: '',
                    department: 'all'
                  })}
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Exams Table */}
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Exam Date</TableCell>
                  <TableCell>Course</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell>Room</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Proctors</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredExams.map((exam) => (
                  <TableRow key={exam.id} hover>
                    <TableCell>
                      {format(new Date(exam.exam_date), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="bold">
                        {exam.course_code}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {exam.course_name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {exam.start_time} - {exam.end_time}
                    </TableCell>
                    <TableCell>
                      {exam.room_code || 'TBD'}
                      {exam.total_capacity && (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {exam.total_capacity} seats
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={exam.exam_type}
                        color={exam.exam_type === 'midterm' ? 'primary' : 'secondary'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Badge
                          badgeContent={exam.proctor_count}
                          color={
                            exam.proctor_count === 0 ? 'error' :
                            exam.proctor_count < 2 ? 'warning' : 'success'
                          }
                        >
                          <People />
                        </Badge>
                        <Typography variant="body2">
                          {exam.head_proctor_count} head, {exam.proctor_count - exam.head_proctor_count} asst.
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {exam.proctor_count === 0 ? (
                        <Chip label="No Proctors" color="error" size="small" />
                      ) : exam.confirmed_proctors === exam.proctor_count ? (
                        <Chip label="All Confirmed" color="success" size="small" icon={<CheckCircle />} />
                      ) : (
                        <Chip 
                          label={`${exam.confirmed_proctors}/${exam.proctor_count} Confirmed`} 
                          color="warning" 
                          size="small" 
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Assign Proctors">
                        <IconButton
                          color="primary"
                          onClick={() => handleSelectExam(exam)}
                        >
                          <PersonAdd />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Auto Assign">
                        <IconButton
                          color="secondary"
                          onClick={() => {
                            setSelectedExam(exam);
                            setAutoAssignDialogOpen(true);
                          }}
                        >
                          <AutoFixHigh />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="View Details">
                        <IconButton>
                          <Visibility />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {/* Proctor Assignment Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={() => setDialogOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          Assign Proctors: {selectedExam?.course_code} - {selectedExam?.course_name}
          <Typography variant="body2" color="text.secondary">
            {selectedExam?.exam_date} | {selectedExam?.start_time} - {selectedExam?.end_time} | Room: {selectedExam?.room_code}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {selectedExam && (
            <Grid container spacing={3}>
              {/* Left Column: Available Proctors */}
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Available Proctors
                  <Chip 
                    label={`${availableProctors.length} available`}
                    size="small"
                    sx={{ ml: 2 }}
                  />
                </Typography>
                
                <Paper variant="outlined" sx={{ p: 2, maxHeight: 400, overflow: 'auto' }}>
                  {availableProctors.length === 0 ? (
                    <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                      No available proctors found
                    </Typography>
                  ) : (
                    availableProctors.map((proctor) => (
                      <Card key={proctor.id} variant="outlined" sx={{ mb: 2 }}>
                        <CardContent sx={{ py: 2 }}>
                          <Grid container alignItems="center" spacing={2}>
                            <Grid item xs={8}>
                              <Typography fontWeight="bold">
                                {proctor.full_name}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {proctor.department_name} • {proctor.assignments_this_week} assignments this week
                              </Typography>
                              {proctor.availability === 'preferred' && (
                                <Chip label="Preferred" color="success" size="small" sx={{ mt: 1 }} />
                              )}
                            </Grid>
                            <Grid item xs={4} textAlign="right">
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() => handleAssignProctor(proctor.id, 'head_proctor')}
                                sx={{ mb: 1 }}
                                fullWidth
                              >
                                Head Proctor
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => handleAssignProctor(proctor.id, 'assistant_proctor')}
                                fullWidth
                              >
                                Assistant
                              </Button>
                            </Grid>
                          </Grid>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </Paper>
              </Grid>

              {/* Right Column: Assigned Proctors */}
              <Grid item xs={12} md={6}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">
                    Assigned Proctors
                  </Typography>
                  <Box>
                    <Button
                      size="small"
                      startIcon={<AutoFixHigh />}
                      onClick={handleAutoAssign}
                    >
                      Auto Assign
                    </Button>
                    <Button
                      size="small"
                      startIcon={<Refresh />}
                      onClick={() => {
                        fetchAvailableProctors(selectedExam.id);
                        fetchAssignedProctors(selectedExam.id);
                      }}
                      sx={{ ml: 1 }}
                    >
                      Refresh
                    </Button>
                  </Box>
                </Box>

                {/* Requirements Alert */}
                <Alert 
                  severity={selectedExam?.required_proctors ? 
                    (assignedProctors.length >= selectedExam.required_proctors.head_proctor + selectedExam.required_proctors.assistant_proctors ? 
                      "success" : "warning") : "info"}
                  sx={{ mb: 2 }}
                >
                  <Typography variant="body2">
                    <strong>Requirements:</strong> {selectedExam?.required_proctors?.head_proctor || 1} head proctor + 
                    {selectedExam?.required_proctors?.assistant_proctors || 2} assistants ({selectedExam?.room_capacity || 100} seats)
                  </Typography>
                </Alert>

                <Paper variant="outlined" sx={{ p: 2, maxHeight: 400, overflow: 'auto' }}>
                  {assignedProctors.length === 0 ? (
                    <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                      No proctors assigned yet
                    </Typography>
                  ) : (
                    assignedProctors.map((assignment) => (
                      <Card key={assignment.id} variant="outlined" sx={{ mb: 2 }}>
                        <CardContent sx={{ py: 2 }}>
                          <Grid container alignItems="center" spacing={2}>
                            <Grid item xs={7}>
                              <Box display="flex" alignItems="center" gap={1}>
                                <Typography fontWeight="bold">
                                  {assignment.full_name}
                                </Typography>
                                <Chip
                                  label={assignment.proctor_role.replace('_', ' ')}
                                  color={assignment.proctor_role === 'head_proctor' ? 'primary' : 'default'}
                                  size="small"
                                />
                              </Box>
                              <Typography variant="body2" color="text.secondary">
                                {assignment.department_name} • {assignment.email}
                              </Typography>
                              <Box mt={1}>
                                <Chip
                                  label={assignment.assignment_status}
                                  color={
                                    assignment.assignment_status === 'confirmed' ? 'success' :
                                    assignment.assignment_status === 'pending' ? 'warning' : 'error'
                                  }
                                  size="small"
                                  icon={assignment.assignment_status === 'confirmed' ? <CheckCircle /> : null}
                                />
                              </Box>
                            </Grid>
                            <Grid item xs={5} textAlign="right">
                              <IconButton
                                color="error"
                                onClick={() => handleRemoveProctor(assignment.id)}
                                size="small"
                              >
                                <Delete />
                              </IconButton>
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => {
                                  // Swap role logic
                                  const newRole = assignment.proctor_role === 'head_proctor' ? 
                                    'assistant_proctor' : 'head_proctor';
                                  handleAssignProctor(assignment.instructor_id, newRole);
                                }}
                                sx={{ ml: 1 }}
                              >
                                <SwapHoriz fontSize="small" />
                              </Button>
                            </Grid>
                          </Grid>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </Paper>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Close</Button>
          <Button 
            variant="contained" 
            onClick={() => {
              // Show auto-assign confirmation
              setAutoAssignDialogOpen(true);
            }}
          >
            Auto Assign Missing
          </Button>
        </DialogActions>
      </Dialog>

      {/* Auto Assign Dialog */}
      <Dialog open={autoAssignDialogOpen} onClose={() => setAutoAssignDialogOpen(false)}>
        <DialogTitle>Auto Assign Proctors</DialogTitle>
        <DialogContent>
          <Typography paragraph>
            The system will automatically assign proctors based on:
          </Typography>
          <ul>
            <li>Instructor availability</li>
            <li>Workload balancing</li>
            <li>Conflict prevention (won't assign teaching instructors)</li>
            <li>Room capacity requirements</li>
          </ul>
          <Typography variant="body2" color="text.secondary">
            Current requirements: {selectedExam?.required_proctors?.head_proctor || 1} head + 
            {selectedExam?.required_proctors?.assistant_proctors || 2} assistants
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAutoAssignDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={() => {
              handleAutoAssign();
              setAutoAssignDialogOpen(false);
            }}
          >
            Proceed with Auto Assign
          </Button>
        </DialogActions>
      </Dialog>

      {/* Workload Report Tab */}
      {activeTab === 2 && workloadReport && (
        <Box>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Proctor Workload Report
            </Typography>
            <Typography color="text.secondary" gutterBottom>
              Period: {workloadReport.report_period.start_date} to {workloadReport.report_period.end_date}
            </Typography>
            
            <Box sx={{ mt: 3 }}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Instructor</TableCell>
                      <TableCell>Department</TableCell>
                      <TableCell align="right">Total Assignments</TableCell>
                      <TableCell align="right">Head Proctor</TableCell>
                      <TableCell align="right">Confirmed</TableCell>
                      <TableCell>First Assignment</TableCell>
                      <TableCell>Last Assignment</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {workloadReport.workload_summary.map((instructor) => (
                      <TableRow key={instructor.instructor_id}>
                        <TableCell>
                          <Typography fontWeight="bold">{instructor.full_name}</Typography>
                          <Typography variant="body2" color="text.secondary">{instructor.email}</Typography>
                        </TableCell>
                        <TableCell>{instructor.department_name}</TableCell>
                        <TableCell align="right">
                          <Chip
                            label={instructor.total_assignments}
                            color={
                              instructor.total_assignments > 10 ? 'error' :
                              instructor.total_assignments > 5 ? 'warning' : 'default'
                            }
                            size="small"
                          />
                        </TableCell>
                        <TableCell align="right">{instructor.head_proctor_count}</TableCell>
                        <TableCell align="right">{instructor.confirmed_assignments}</TableCell>
                        <TableCell>{instructor.first_assignment || '-'}</TableCell>
                        <TableCell>{instructor.last_assignment || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Paper>
        </Box>
      )}

      {/* Assignment History Tab */}
      {activeTab === 3 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Assignment History
          </Typography>
          <Typography color="text.secondary" align="center" sx={{ py: 8 }}>
            Assignment history feature coming soon...
          </Typography>
        </Paper>
      )}

      {/* Action Buttons */}
      <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between' }}>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={fetchScheduledExams}
        >
          Refresh Data
        </Button>
        <Box>
          <Button
            variant="contained"
            startIcon={<Download />}
            sx={{ mr: 2 }}
          >
            Export Report
          </Button>
          <Button
            variant="outlined"
            startIcon={<Notifications />}
            onClick={() => showSnackbar('Notification feature coming soon', 'info')}
          >
            Send Reminders
          </Button>
        </Box>
      </Box>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default AdminProctorManagement;