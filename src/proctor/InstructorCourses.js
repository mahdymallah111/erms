import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Typography, 
  Box, 
  Card, 
  CardContent, 
  Grid, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow, 
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Chip,
  Divider,
  CircularProgress
} from '@mui/material';
import { 
  School, 
  People, 
  // Schedule, 
  Edit, 
  Visibility,
  CalendarMonth,
  Room
} from '@mui/icons-material';

const InstructorCourses = () => {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSection, setSelectedSection] = useState(null);
  const [students, setStudents] = useState([]);
  const [examSchedule, setExamSchedule] = useState([]);
  
  // Dialog states
  const [editOpen, setEditOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editForm, setEditForm] = useState({ max_capacity: '', notes: '' });

  // Fetch instructor's sections
  const fetchSections = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/instructor/sections', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch sections');
      
      const data = await response.json();
      setSections(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch exam schedule
  const fetchExamSchedule = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/instructor/exam-schedule', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setExamSchedule(data);
      }
    } catch (err) {
      console.error('Error fetching exam schedule:', err);
    }
  };

  useEffect(() => {
    fetchSections();
    fetchExamSchedule();
  }, []);

  // Handle view section details
  const handleViewDetails = async (section) => {
    try {
      setSelectedSection(section);
      const token = localStorage.getItem('token');
      
      // Fetch students for this section
      const response = await fetch(`http://localhost:5000/api/instructor/sections/${section.id}/students`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const studentData = await response.json();
        setStudents(studentData);
      }
      
      setDetailsOpen(true);
    } catch (err) {
      setError('Failed to load section details');
    }
  };

  // Handle edit section
  const handleEditClick = (section) => {
    setSelectedSection(section);
    setEditForm({
      max_capacity: section.max_capacity.toString(),
      notes: section.notes || ''
    });
    setEditOpen(true);
  };

  // Handle form submission
  const handleEditSubmit = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/instructor/sections/${selectedSection.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(editForm)
      });
      
      if (!response.ok) throw new Error('Failed to update section');
      
      // Refresh sections
      fetchSections();
      setEditOpen(false);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  // Get exam for a specific section
  const getSectionExam = (sectionId) => {
    return examSchedule.find(exam => exam.section_id === sectionId);
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        <School sx={{ mr: 1, verticalAlign: 'middle' }} />
        My Teaching Sections
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      
      {/* Stats Summary */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Sections
              </Typography>
              <Typography variant="h3">
                {sections.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Students
              </Typography>
              <Typography variant="h3">
                {sections.reduce((sum, section) => sum + parseInt(section.enrolled_students || 0), 0)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Exams Scheduled
              </Typography>
              <Typography variant="h3">
                {examSchedule.length}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      
      {/* Sections Table */}
      <TableContainer component={Paper} elevation={3}>
        <Table>
          <TableHead sx={{ bgcolor: '#f5f5f5' }}>
            <TableRow>
              <TableCell><strong>Course</strong></TableCell>
              <TableCell><strong>Section</strong></TableCell>
              <TableCell><strong>Semester</strong></TableCell>
              <TableCell><strong>Level</strong></TableCell>
              <TableCell><strong>Students</strong></TableCell>
              <TableCell><strong>Exam Info</strong></TableCell>
              <TableCell><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sections.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="textSecondary">
                    No teaching sections found for this semester.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              sections.map((section) => {
                const exam = getSectionExam(section.id);
                return (
                  <TableRow key={section.id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {section.course_code}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {section.course_name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={`Section ${section.section_number}`} color="primary" size="small" />
                    </TableCell>
                    <TableCell>{section.semester_name}</TableCell>
                    <TableCell>
                      <Chip 
                        label={`Level ${section.level}`} 
                        color={section.level >= 400 ? 'error' : section.level >= 300 ? 'warning' : 'success'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <People fontSize="small" sx={{ mr: 1, color: '#666' }} />
                        <Typography>
                          {section.enrolled_students || 0} / {section.max_capacity}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {exam ? (
                        <Box>
                          <Typography variant="body2">
                            {new Date(exam.exam_date).toLocaleDateString()}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {exam.start_time} - {exam.end_time} ({exam.room_code})
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="body2" color="textSecondary">
                          No exam scheduled
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Box display="flex" gap={1}>
                        <Button
                          variant="outlined"
                          size="small"
                          startIcon={<Visibility />}
                          onClick={() => handleViewDetails(section)}
                        >
                          View
                        </Button>
                        <Button
                          variant="contained"
                          size="small"
                          startIcon={<Edit />}
                          onClick={() => handleEditClick(section)}
                        >
                          Edit
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
      
      {/* Section Details Dialog */}
      <Dialog 
        open={detailsOpen} 
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center">
            <School sx={{ mr: 1 }} />
            Section Details: {selectedSection?.course_code} - Section {selectedSection?.section_number}
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {selectedSection && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Course Information
                </Typography>
                <Typography><strong>Course:</strong> {selectedSection.course_name}</Typography>
                <Typography><strong>Code:</strong> {selectedSection.course_code}</Typography>
                <Typography><strong>Credits:</strong> {selectedSection.credits}</Typography>
                <Typography><strong>Level:</strong> {selectedSection.level}</Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Section Information
                </Typography>
                <Typography><strong>Section:</strong> {selectedSection.section_number}</Typography>
                <Typography><strong>Capacity:</strong> {selectedSection.enrolled_students || 0} / {selectedSection.max_capacity}</Typography>
                <Typography><strong>Semester:</strong> {selectedSection.semester_name}</Typography>
              </Grid>
              
              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  <People sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Enrolled Students ({students.length})
                </Typography>
                {students.length > 0 ? (
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><strong>ID</strong></TableCell>
                          <TableCell><strong>Name</strong></TableCell>
                          <TableCell><strong>Email</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {students.map((student) => (
                          <TableRow key={student.id}>
                            <TableCell>{student.university_id}</TableCell>
                            <TableCell>{student.full_name}</TableCell>
                            <TableCell>{student.email}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                ) : (
                  <Typography color="textSecondary">No students enrolled</Typography>
                )}
              </Grid>
              
              {/* Exam Information */}
              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  <CalendarMonth sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Exam Information
                </Typography>
                {getSectionExam(selectedSection.id) ? (
                  <Card variant="outlined">
                    <CardContent>
                      <Grid container spacing={2}>
                        <Grid item xs={6}>
                          <Typography variant="body2"><strong>Date:</strong></Typography>
                          <Typography>
                            {new Date(getSectionExam(selectedSection.id).exam_date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="body2"><strong>Time:</strong></Typography>
                          <Typography>
                            {getSectionExam(selectedSection.id).start_time} - {getSectionExam(selectedSection.id).end_time}
                          </Typography>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="body2"><strong>Room:</strong></Typography>
                          <Box display="flex" alignItems="center">
                            <Room fontSize="small" sx={{ mr: 1 }} />
                            <Typography>
                              {getSectionExam(selectedSection.id).room_name} ({getSectionExam(selectedSection.id).room_code})
                            </Typography>
                          </Box>
                        </Grid>
                        <Grid item xs={6}>
                          <Typography variant="body2"><strong>Type:</strong></Typography>
                          <Typography>
                            {getSectionExam(selectedSection.id).type_name}
                          </Typography>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                ) : (
                  <Typography color="textSecondary">No exam scheduled for this section</Typography>
                )}
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
      
      {/* Edit Section Dialog */}
      <Dialog open={editOpen} onClose={() => setEditOpen(false)}>
        <DialogTitle>Edit Section Information</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, minWidth: 300 }}>
            <TextField
              fullWidth
              label="Max Capacity"
              type="number"
              value={editForm.max_capacity}
              onChange={(e) => setEditForm({...editForm, max_capacity: e.target.value})}
              margin="normal"
              helperText="Maximum number of students allowed"
            />
            <TextField
              fullWidth
              label="Notes"
              multiline
              rows={3}
              value={editForm.notes}
              onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
              margin="normal"
              helperText="Optional notes about this section"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button onClick={handleEditSubmit} variant="contained" color="primary">
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
  
};



export default InstructorCourses;