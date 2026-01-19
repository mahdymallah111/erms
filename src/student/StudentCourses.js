import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Card, CardContent, Grid,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Button, Chip, Divider, Alert, CircularProgress,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Tabs, Tab, List, ListItem, ListItemText,
  Avatar, IconButton, Tooltip
} from '@mui/material';
import {
  School, People, CalendarMonth, AccessTime,
  Room, Assignment, Schedule, LibraryBooks,
  Today, MenuBook, Download,   Visibility, 
  Email, Phone
} from '@mui/icons-material';

const StudentCourses = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseDetails, setCourseDetails] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  
  // Dialog states
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Fetch student data
  const fetchStudentData = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');
      
      // Fetch enrollments and exams in parallel
      const [enrollmentsRes, examsRes] = await Promise.all([
        fetch('http://localhost:5000/api/student/enrolled-courses', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('http://localhost:5000/api/student/exam-schedule', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      // Process responses
      if (!enrollmentsRes.ok) throw new Error('Failed to fetch enrollments');
      const enrollmentsData = await enrollmentsRes.json();
      setEnrollments(enrollmentsData);

      if (examsRes.ok) {
        const examsData = await examsRes.json();
        setExams(examsData);
      }

    } catch (err) {
      console.error('Fetch error:', err);
      setError(`Failed to load student data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch course details
  const fetchCourseDetails = async (enrollmentId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/student/course/${enrollmentId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch course details');
      const data = await response.json();
      setCourseDetails(data);
      setDetailsOpen(true);
    } catch (err) {
      setError('Failed to load course details');
    }
  };

  // Get next exam
  const getNextExam = () => {
    const today = new Date();
    const upcoming = exams
      .filter(exam => new Date(exam.exam_date) >= today)
      .sort((a, b) => new Date(a.exam_date) - new Date(b.exam_date));
    
    return upcoming.length > 0 ? upcoming[0] : null;
  };

  // Generate iCalendar for exams
  const generateCalendar = () => {
    if (exams.length === 0) return;
    
    let calendarContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//University//Exam Schedule//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH\n`;
    
    exams.forEach((exam, index) => {
      const examDate = new Date(exam.exam_date);
      const startTime = exam.start_time.split(':');
      const endTime = exam.end_time.split(':');
      
      const startDateTime = new Date(
        examDate.getFullYear(),
        examDate.getMonth(),
        examDate.getDate(),
        parseInt(startTime[0]),
        parseInt(startTime[1])
      );
      
      const endDateTime = new Date(
        examDate.getFullYear(),
        examDate.getMonth(),
        examDate.getDate(),
        parseInt(endTime[0]),
        parseInt(endTime[1])
      );
      
      const formattedStart = startDateTime.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const formattedEnd = endDateTime.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      
      calendarContent += `BEGIN:VEVENT
UID:exam${index}@university.edu
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z
DTSTART:${formattedStart}
DTEND:${formattedEnd}
SUMMARY:${exam.course_code} ${exam.type_name} Exam
DESCRIPTION:${exam.course_name}\\nRoom: ${exam.room_name} (${exam.room_code})\\nInstructor: ${exam.instructor_name}
LOCATION:${exam.building}, ${exam.room_name}
END:VEVENT\n`;
    });
    
    calendarContent += 'END:VCALENDAR';
    
    const blob = new Blob([calendarContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exam-schedule.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Calculate total credits
  const calculateTotalCredits = () => {
    return enrollments.reduce((sum, enrollment) => sum + (enrollment.credits || 0), 0);
  };

  useEffect(() => {
    fetchStudentData();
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
          <School sx={{ mr: 1, verticalAlign: 'middle' }} />
          My Courses & Exam Schedule
        </Typography>
        <Button
          variant="contained"
          startIcon={<CalendarMonth />}
          onClick={generateCalendar}
          disabled={exams.length === 0}
        >
          Export Exam Calendar
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <LibraryBooks sx={{ fontSize: 40, color: '#1976d2', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary">Enrolled Courses</Typography>
                  <Typography variant="h4">
                    {enrollments.length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <MenuBook sx={{ fontSize: 40, color: '#4caf50', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary">Total Credits</Typography>
                  <Typography variant="h4">
                    {calculateTotalCredits()}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card elevation={3}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Schedule sx={{ fontSize: 40, color: '#9c27b0', mr: 2 }} />
                <Box>
                  <Typography color="textSecondary">Upcoming Exams</Typography>
                  <Typography variant="h4">
                    {exams.filter(exam => new Date(exam.exam_date) >= new Date()).length}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Tabs for different views */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab label="My Courses" icon={<School />} />
          <Tab label="Exam Schedule" icon={<CalendarMonth />} />
        </Tabs>
      </Box>

      {/* Tab 1: My Courses */}
      {tabValue === 0 && (
        <>
          <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
            Currently Enrolled Courses ({enrollments.length})
          </Typography>
          <TableContainer component={Paper} elevation={3}>
            <Table>
              <TableHead sx={{ bgcolor: '#f5f5f5' }}>
                <TableRow>
                  <TableCell><strong>Course Code</strong></TableCell>
                  <TableCell><strong>Course Name</strong></TableCell>
                  <TableCell><strong>Section</strong></TableCell>
                  <TableCell><strong>Instructor</strong></TableCell>
                  <TableCell><strong>Credits</strong></TableCell>
                  <TableCell><strong>Level</strong></TableCell>
                  <TableCell><strong>Semester</strong></TableCell>
                  <TableCell><strong>Exam Date</strong></TableCell>
                  <TableCell><strong>Actions</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {enrollments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Box sx={{ textAlign: 'center' }}>
                        <School sx={{ fontSize: 60, color: '#e0e0e0', mb: 2 }} />
                        <Typography variant="h6" color="textSecondary" gutterBottom>
                          No Courses Enrolled
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          You are not currently enrolled in any courses.
                        </Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                ) : (
                  enrollments.map((enrollment) => {
                    const courseExam = exams.find(exam => 
                      exam.course_code === enrollment.course_code && 
                      exam.section_number === enrollment.section_number
                    );
                    
                    return (
                      <TableRow key={enrollment.enrollment_id} hover>
                        <TableCell>
                          <Typography variant="subtitle1" fontWeight="bold">
                            {enrollment.course_code}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {enrollment.course_name}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {enrollment.department_name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={`Section ${enrollment.section_number}`}
                            color="primary"
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {enrollment.instructor_name}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {enrollment.total_enrolled || 0} students
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={`${enrollment.credits} CR`}
                            color="info"
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={`Level ${enrollment.level}`}
                            color={enrollment.level >= 400 ? 'error' : enrollment.level >= 300 ? 'warning' : 'success'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {enrollment.semester_name}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {enrollment.start_date ? 
                              `${new Date(enrollment.start_date).toLocaleDateString()} - ${new Date(enrollment.end_date).toLocaleDateString()}` 
                              : 'N/A'
                            }
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {courseExam ? (
                            <Box>
                              <Typography variant="body2">
                                {new Date(courseExam.exam_date).toLocaleDateString()}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {courseExam.start_time}
                              </Typography>
                            </Box>
                          ) : (
                            <Typography color="textSecondary">Not scheduled</Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Box display="flex" gap={1}>
                            <Tooltip title="View Course Details">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => fetchCourseDetails(enrollment.enrollment_id)}
                              >
                                <Visibility />
                              </IconButton>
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
        </>
      )}

{/* Tab 2: Exam Schedule - Enhanced Professional View */}
{tabValue === 1 && (
  <>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
      <Typography variant="h5" fontWeight="bold" gutterBottom>
        My Exam Schedule
      </Typography>
      <Box sx={{ display: 'flex', gap: 2 }}>
        {getNextExam() && (
          <Chip 
            icon={<Today />}
            label={`Next Exam: ${getNextExam().course_code} on ${new Date(getNextExam().exam_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
            color="primary"
            variant="filled"
            sx={{ fontWeight: 'bold' }}
          />
        )}
        <Button
          variant="outlined"
          startIcon={<Download />}
          onClick={generateCalendar}
          disabled={exams.length === 0}
        >
          Export Calendar
        </Button>
      </Box>
    </Box>

    {exams.length === 0 ? (
      <Card sx={{ textAlign: 'center', py: 6, borderRadius: 2, boxShadow: 2 }}>
        <CalendarMonth sx={{ fontSize: 80, color: '#e0e0e0', mb: 2 }} />
        <Typography variant="h5" color="textSecondary" gutterBottom fontWeight="medium">
          No Exams Scheduled
        </Typography>
        <Typography variant="body1" color="textSecondary" sx={{ maxWidth: 400, mx: 'auto', mb: 3 }}>
          You don't have any exams scheduled for this semester.
        </Typography>
      </Card>
    ) : (
      <>
        {/* Exam Summary Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={3}>
            <Card sx={{ 
              borderRadius: 2, 
              boxShadow: 2,
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              color: 'white'
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {exams.length}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Exams
                    </Typography>
                  </Box>
                  <Assignment sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Card sx={{ 
              borderRadius: 2, 
              boxShadow: 2,
              background: 'linear-gradient(135deg, #4caf50 0%, #81c784 100%)',
              color: 'white'
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {exams.filter(exam => new Date(exam.exam_date) >= new Date()).length}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Upcoming Exams
                    </Typography>
                  </Box>
                  <Schedule sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Card sx={{ 
              borderRadius: 2, 
              boxShadow: 2,
              background: 'linear-gradient(135deg, #ff9800 0%, #ffb74d 100%)',
              color: 'white'
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {exams.filter(exam => exam.exam_type === 'midterm').length}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Midterm Exams
                    </Typography>
                  </Box>
                  <AccessTime sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <Card sx={{ 
              borderRadius: 2, 
              boxShadow: 2,
              background: 'linear-gradient(135deg, #f44336 0%, #ef5350 100%)',
              color: 'white'
            }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="h4" fontWeight="bold">
                      {exams.filter(exam => exam.exam_type === 'final').length}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Final Exams
                    </Typography>
                  </Box>
                  <School sx={{ fontSize: 40, opacity: 0.8 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filter Controls */}
        <Card sx={{ mb: 3, borderRadius: 2, boxShadow: 1 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Typography variant="body1" fontWeight="medium">Filter by:</Typography>
              <Chip 
                label="All Exams" 
                color="primary" 
                variant="filled"
                clickable
              />
              <Chip 
                label="Upcoming" 
                variant="outlined" 
                clickable
              />
              <Chip 
                label="Midterms" 
                variant="outlined" 
                clickable
              />
              <Chip 
                label="Finals" 
                variant="outlined" 
                clickable
              />
              <Chip 
                label="This Week" 
                variant="outlined" 
                clickable
              />
            </Box>
          </CardContent>
        </Card>

        {/* Calendar Timeline View */}
        <Card sx={{ mb: 4, borderRadius: 2, boxShadow: 2 }}>
          <CardContent>
            <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <CalendarMonth sx={{ mr: 1 }} />
              Exam Calendar Timeline
            </Typography>
            
            {/* Timeline */}
            <Box sx={{ 
              display: 'flex', 
              overflowX: 'auto',
              py: 2,
              '&::-webkit-scrollbar': {
                height: 8,
              },
              '&::-webkit-scrollbar-track': {
                background: '#f1f1f1',
                borderRadius: 4,
              },
              '&::-webkit-scrollbar-thumb': {
                background: '#888',
                borderRadius: 4,
              },
            }}>
              {[...new Set(exams.map(exam => exam.exam_date))].sort().map((date, index) => {
                const dateExams = exams.filter(exam => exam.exam_date === date);
                const examDate = new Date(date);
                const isToday = examDate.toDateString() === new Date().toDateString();
                
                return (
                  <Box key={index} sx={{ 
                    minWidth: 200, 
                    mr: 2, 
                    p: 2, 
                    border: 1, 
                    borderColor: 'divider', 
                    borderRadius: 2,
                    bgcolor: isToday ? '#e3f2fd' : 'transparent'
                  }}>
                    <Typography variant="subtitle2" fontWeight="bold" color={isToday ? 'primary' : 'text.primary'}>
                      {examDate.toLocaleDateString('en-US', { weekday: 'short' })}
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {examDate.getDate()}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {examDate.toLocaleDateString('en-US', { month: 'short' })}
                    </Typography>
                    
                    <Divider sx={{ my: 1 }} />
                    
                    <Box sx={{ mt: 1 }}>
                      {dateExams.map((exam, idx) => (
                        <Chip
                          key={idx}
                          label={`${exam.course_code} ${exam.start_time}`}
                          size="small"
                          color={exam.exam_type === 'final' ? 'error' : 'warning'}
                          sx={{ 
                            mb: 0.5, 
                            display: 'block',
                            fontSize: '0.75rem'
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </CardContent>
        </Card>

        {/* Detailed Exam Cards */}
        <Typography variant="h6" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Assignment sx={{ mr: 1 }} />
          Exam Details
        </Typography>
        
        <Grid container spacing={3}>
          {exams.map((exam) => {
            const examDate = new Date(exam.exam_date);
            const isUpcoming = examDate >= new Date();
            const isToday = examDate.toDateString() === new Date().toDateString();
            const daysUntil = Math.ceil((examDate - new Date()) / (1000 * 60 * 60 * 24));
            
            return (
              <Grid item xs={12} md={6} key={exam.id}>
                <Card sx={{ 
                  borderRadius: 2,
                  boxShadow: isToday ? 3 : 1,
                  border: isToday ? 2 : 1,
                  borderColor: isToday ? 'primary.main' : 'divider',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: 4,
                  }
                }}>
                  <CardContent>
                    {/* Exam Header */}
                    <Box sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'flex-start',
                      mb: 2 
                    }}>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.5 }}>
                          <Typography variant="h6" fontWeight="bold" sx={{ mr: 1 }}>
                            {exam.course_code}
                          </Typography>
                          <Chip
                            label={exam.type_name}
                            size="small"
                            sx={{ 
                              fontWeight: 'bold',
                              bgcolor: exam.exam_type === 'final' ? '#ffebee' : '#fff3e0',
                              color: exam.exam_type === 'final' ? '#c62828' : '#f57c00'
                            }}
                          />
                        </Box>
                        <Typography variant="body2" color="textSecondary">
                          {exam.course_name}
                        </Typography>
                      </Box>
                      
                      {/* Status Badge */}
                      <Box sx={{ textAlign: 'right' }}>
                        {isToday ? (
                          <Chip 
                            label="TODAY" 
                            color="primary" 
                            size="small"
                            sx={{ fontWeight: 'bold', mb: 0.5 }}
                          />
                        ) : isUpcoming ? (
                          <Chip 
                            label={`IN ${daysUntil} DAY${daysUntil !== 1 ? 'S' : ''}`} 
                            color="info" 
                            size="small"
                            sx={{ fontWeight: 'bold', mb: 0.5 }}
                          />
                        ) : (
                          <Chip 
                            label="COMPLETED" 
                            color="default" 
                            size="small"
                            sx={{ fontWeight: 'bold', mb: 0.5 }}
                          />
                        )}
                        <Typography variant="caption" color="textSecondary" display="block">
                          {exam.semester_name}
                        </Typography>
                      </Box>
                    </Box>
                    
                    {/* Exam Details Grid */}
                    <Grid container spacing={2} sx={{ mb: 2 }}>
                      <Grid item xs={6}>
                        <Box sx={{ 
                          p: 1.5, 
                          bgcolor: '#f8f9fa', 
                          borderRadius: 1,
                          borderLeft: 3,
                          borderColor: 'primary.main'
                        }}>
                          <Typography variant="caption" color="textSecondary" display="block">
                            <CalendarMonth sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />
                            Date
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {examDate.toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </Typography>
                        </Box>
                      </Grid>
                      
                      <Grid item xs={6}>
                        <Box sx={{ 
                          p: 1.5, 
                          bgcolor: '#f8f9fa', 
                          borderRadius: 1,
                          borderLeft: 3,
                          borderColor: 'secondary.main'
                        }}>
                          <Typography variant="caption" color="textSecondary" display="block">
                            <AccessTime sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />
                            Time
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {exam.start_time} - {exam.end_time}
                          </Typography>
                        </Box>
                      </Grid>
                      
                      <Grid item xs={6}>
                        <Box sx={{ 
                          p: 1.5, 
                          bgcolor: '#f8f9fa', 
                          borderRadius: 1,
                          borderLeft: 3,
                          borderColor: 'success.main'
                        }}>
                          <Typography variant="caption" color="textSecondary" display="block">
                            <Room sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />
                            Room
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {exam.room_name} ({exam.room_code})
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {exam.building}
                          </Typography>
                        </Box>
                      </Grid>
                      
                      <Grid item xs={6}>
                        <Box sx={{ 
                          p: 1.5, 
                          bgcolor: '#f8f9fa', 
                          borderRadius: 1,
                          borderLeft: 3,
                          borderColor: 'warning.main'
                        }}>
                          <Typography variant="caption" color="textSecondary" display="block">
                            <People sx={{ fontSize: 14, verticalAlign: 'middle', mr: 0.5 }} />
                            Instructor
                          </Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {exam.instructor_name}
                          </Typography>
                        </Box>
                      </Grid>
                    </Grid>
                    
                    {/* Additional Information */}
                    <Box sx={{ 
                      p: 2, 
                      bgcolor: '#f0f7ff', 
                      borderRadius: 1,
                      border: '1px dashed #90caf9'
                    }}>
                      <Typography variant="subtitle2" fontWeight="bold" color="primary" gutterBottom>
                        Exam Information
                      </Typography>
                      
                      <Grid container spacing={1}>
                        {exam.assigned_seat_color && (
                          <Grid item xs={6}>
                            <Typography variant="caption" color="textSecondary">Seat Color:</Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
                              <Box sx={{ 
                                width: 16, 
                                height: 16, 
                                borderRadius: '50%', 
                                mr: 1,
                                bgcolor: {
                                  blue: '#1976d2',
                                  yellow: '#ffd600',
                                  green: '#4caf50',
                                  orange: '#ff9800'
                                }[exam.assigned_seat_color] || '#757575',
                                border: '2px solid white',
                                boxShadow: 1
                              }} />
                              <Typography variant="body2" fontWeight="medium" textTransform="capitalize">
                                {exam.assigned_seat_color} Section
                              </Typography>
                            </Box>
                          </Grid>
                        )}
                        
                        <Grid item xs={6}>
                          <Typography variant="caption" color="textSecondary">Duration:</Typography>
                          <Typography variant="body2" fontWeight="medium">
                            {(() => {
                              const start = new Date(`2000-01-01T${exam.start_time}`);
                              const end = new Date(`2000-01-01T${exam.end_time}`);
                              const diff = (end - start) / (1000 * 60);
                              return `${diff} minutes`;
                            })()}
                          </Typography>
                        </Grid>
                        
                        <Grid item xs={6}>
                          <Typography variant="caption" color="textSecondary">Schedule Version:</Typography>
                          <Typography variant="body2" fontWeight="medium">
                            v{exam.schedule_version || 1}
                          </Typography>
                        </Grid>
                        
                        <Grid item xs={6}>
                          <Typography variant="caption" color="textSecondary">Status:</Typography>
                          <Chip 
                            label={exam.status || 'Scheduled'}
                            size="small"
                            color={exam.status === 'scheduled' ? 'success' : 'default'}
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        </Grid>
                      </Grid>
                      
                      {/* Important Notes Section */}
                      <Box sx={{ mt: 2, pt: 1, borderTop: '1px dashed #90caf9' }}>
                        <Typography variant="caption" fontWeight="bold" color="textSecondary">
                          IMPORTANT REMINDERS:
                        </Typography>
                        <Typography variant="caption" color="textSecondary" display="block">
                          • Arrive 15 minutes before the exam starts
                        </Typography>
                        <Typography variant="caption" color="textSecondary" display="block">
                          • Bring your student ID and required materials
                        </Typography>
                        <Typography variant="caption" color="textSecondary" display="block">
                          • Check your Room and seat color upon entry
                        </Typography>
                      </Box>
                    </Box>
                    
                    {/* Action Buttons */}
                    <Box sx={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center',
                      mt: 2,
                      pt: 2,
                      borderTop: '1px solid #e0e0e0'
                    }}>
                     
                      <Box>
                        <Button 
                          size="small" 
                          variant="outlined" 
                          startIcon={<CalendarMonth />}
                          sx={{ mr: 1 }}
                        >
                          Add to Calendar
                        </Button>
                      
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>

       
        
      </>
    )}
  </>
)}

      {/* Course Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center">
            <School sx={{ mr: 1 }} />
            Course Details: {courseDetails?.course?.course_code}
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          {courseDetails && (
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Typography variant="h5" gutterBottom>
                  {courseDetails.course.course_name}
                </Typography>
                <Divider sx={{ my: 2 }} />
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Course Information</Typography>
                <List dense>
                  <ListItem>
                    <ListItemText 
                      primary="Course Code" 
                      secondary={courseDetails.course.course_code}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Section" 
                      secondary={`Section ${courseDetails.course.section_number}`}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Credits" 
                      secondary={`${courseDetails.course.credits} credit hours`}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Level" 
                      secondary={`Level ${courseDetails.course.level}`}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Department" 
                      secondary={courseDetails.course.department_name}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Semester" 
                      secondary={courseDetails.course.semester_name}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText 
                      primary="Enrollment Date" 
                      secondary={new Date(courseDetails.course.enrolled_at).toLocaleDateString()}
                    />
                  </ListItem>
                </List>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>Instructor Information</Typography>
                <Card variant="outlined">
                  <CardContent>
                    <Box display="flex" alignItems="center" mb={2}>
                      <Avatar sx={{ mr: 2, bgcolor: '#1976d2' }}>
                        {courseDetails.course.instructor_name?.charAt(0)}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold">
                          {courseDetails.course.instructor_name}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          Course Instructor
                        </Typography>
                      </Box>
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Grid container spacing={1}>
                      <Grid item xs={12}>
                        <Box display="flex" alignItems="center">
                          <Email fontSize="small" sx={{ mr: 1, color: '#666' }} />
                          <Typography variant="body2">
                            {courseDetails.course.instructor_email}
                          </Typography>
                        </Box>
                      </Grid>
                      {courseDetails.course.instructor_phone && (
                        <Grid item xs={12}>
                          <Box display="flex" alignItems="center">
                            <Phone fontSize="small" sx={{ mr: 1, color: '#666' }} />
                            <Typography variant="body2">
                              {courseDetails.course.instructor_phone}
                            </Typography>
                          </Box>
                        </Grid>
                      )}
                      {courseDetails.course.instructor_office && (
                        <Grid item xs={12}>
                          <Box display="flex" alignItems="center">
                            <Room fontSize="small" sx={{ mr: 1, color: '#666' }} />
                            <Typography variant="body2">
                              {courseDetails.course.instructor_office}
                            </Typography>
                          </Box>
                        </Grid>
                      )}
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>
              
              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />
                <Typography variant="h6" gutterBottom>Class Information</Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6} md={3}>
                    <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
                      <Typography variant="h4">{courseDetails.classmates}</Typography>
                      <Typography variant="body2" color="textSecondary">Classmates</Typography>
                    </Card>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
                      <Typography variant="h4">{courseDetails.course.max_capacity}</Typography>
                      <Typography variant="body2" color="textSecondary">Max Capacity</Typography>
                    </Card>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
                      <Typography variant="h4">
                        {courseDetails.classmates + 1}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">Total Enrolled</Typography>
                    </Card>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Card variant="outlined" sx={{ textAlign: 'center', p: 2 }}>
                      <Typography variant="h4">
                        {Math.round(((courseDetails.classmates + 1) / courseDetails.course.max_capacity) * 100)}%
                      </Typography>
                      <Typography variant="body2" color="textSecondary">Capacity Used</Typography>
                    </Card>
                  </Grid>
                </Grid>
              </Grid>
              
              {courseDetails.exams && courseDetails.exams.length > 0 && (
                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="h6" gutterBottom>Exam Schedule</Typography>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><strong>Type</strong></TableCell>
                          <TableCell><strong>Date</strong></TableCell>
                          <TableCell><strong>Time</strong></TableCell>
                          <TableCell><strong>Room</strong></TableCell>
                          <TableCell><strong>Status</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {courseDetails.exams.map((exam) => (
                          <TableRow key={exam.id}>
                            <TableCell>
                              <Chip 
                                label={exam.type_name}
                                color={exam.type_name === 'final' ? 'error' : 'warning'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              {new Date(exam.exam_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{exam.start_time} - {exam.end_time}</TableCell>
                            <TableCell>{exam.room_name} ({exam.room_code})</TableCell>
                            <TableCell>
                              <Chip 
                                label={exam.status || 'scheduled'}
                                color={exam.status === 'scheduled' ? 'success' : 'warning'}
                                size="small"
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default StudentCourses;