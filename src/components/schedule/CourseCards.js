// src/components/schedule/CourseCards.js
import React from 'react';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Chip,
  Divider
} from '@mui/material';
import { School, Schedule, People, MeetingRoom } from '@mui/icons-material';

const CourseCards = ({ courses, showDetails = false }) => {
  // Get color for level
  const getLevelColor = (level) => {
    switch(level) {
      case 100: return '#4caf50';
      case 200: return '#2196f3';
      case 300: return '#ff9800';
      case 400: return '#f44336';
      default: return '#9e9e9e';
    }
  };

  if (!courses || courses.length === 0) {
    return (
      <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
        No courses available
      </Typography>
    );
  }

  return (
    <Grid container spacing={2}>
      {courses.map((course, index) => (
        <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
          <Card 
            sx={{ 
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderLeft: `4px solid ${getLevelColor(course.level)}`
            }}
          >
            <CardContent>
              {/* Course Header */}
              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={1}>
                <Box>
                  <Typography variant="h6" component="div" gutterBottom>
                    {course.course_code}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {course.course_name}
                  </Typography>
                </Box>
                <Chip
                  label={`L${course.level}`}
                  size="small"
                  sx={{
                    backgroundColor: getLevelColor(course.level),
                    color: 'white',
                    fontWeight: 'bold'
                  }}
                />
              </Box>

              <Divider sx={{ my: 1 }} />

              {/* Course Details */}
              <Box sx={{ mt: 1 }}>
                {showDetails && course.department_name && (
                  <Box display="flex" alignItems="center" mb={1}>
                    <School sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {course.department_name}
                    </Typography>
                  </Box>
                )}

                <Box display="flex" alignItems="center" mb={1}>
                  <People sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2">
                    {course.enrolled_students || 0} enrolled
                  </Typography>
                </Box>

                {course.duration && (
                  <Box display="flex" alignItems="center" mb={1}>
                    <Schedule sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {course.duration} minutes
                    </Typography>
                  </Box>
                )}

                {course.room_code && course.room_code !== 'UNASSIGNED' && (
                  <Box display="flex" alignItems="center" mb={1}>
                    <MeetingRoom sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                    <Typography variant="body2">
                      {course.room_code}
                    </Typography>
                  </Box>
                )}

                {course.seat_color && (
                  <Box display="flex" alignItems="center">
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        backgroundColor: 
                          course.seat_color === 'blue' ? '#1976d2' :
                          course.seat_color === 'yellow' ? '#ffd600' :
                          course.seat_color === 'green' ? '#4caf50' :
                          course.seat_color === 'orange' ? '#ff9800' : '#757575',
                        borderRadius: '50%',
                        mr: 1,
                        border: '1px solid #ccc'
                      }}
                    />
                    <Typography variant="body2">
                      {course.seat_color} seats
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Status Badge */}
              {course.status && (
                <Box sx={{ mt: 2 }}>
                  <Chip
                    label={course.status}
                    size="small"
                    color={
                      course.status === 'scheduled' ? 'success' :
                      course.status === 'pending' ? 'warning' :
                      course.status === 'error' ? 'error' : 'default'
                    }
                  />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default CourseCards;