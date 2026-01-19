// src/components/schedule/RoomView.js
import React from 'react';
import {
  Paper,
  Typography,
  Grid,
  Box,
  Card,
  CardContent,
  Chip,
  Divider
} from '@mui/material';
import { MeetingRoom, Chair, People } from '@mui/icons-material';

const RoomView = ({ roomAssignments }) => {
  if (!roomAssignments || !roomAssignments.scheduled_exams) {
    return (
      <Paper sx={{ p: 3, mt: 3 }}>
        <Typography color="text.secondary">
          No room assignments available
        </Typography>
      </Paper>
    );
  }

  // Group exams by room
  const examsByRoom = {};
  roomAssignments.scheduled_exams.forEach(exam => {
    if (exam.room_code && exam.room_code !== 'UNASSIGNED') {
      if (!examsByRoom[exam.room_code]) {
        examsByRoom[exam.room_code] = [];
      }
      examsByRoom[exam.room_code].push(exam);
    }
  });

  // Get seat color box
  const SeatColorBox = ({ color }) => (
    <Box
      sx={{
        width: 20,
        height: 20,
        backgroundColor: color,
        borderRadius: '50%',
        border: '1px solid #ccc',
        display: 'inline-block',
        mr: 1,
        verticalAlign: 'middle'
      }}
    />
  );

  // Get color for seat type
  const getSeatColor = (color) => {
    switch(color) {
      case 'blue': return '#1976d2';
      case 'yellow': return '#ffd600';
      case 'green': return '#4caf50';
      case 'orange': return '#ff9800';
      default: return '#757575';
    }
  };

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Box display="flex" alignItems="center" mb={3}>
        <MeetingRoom sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6">
          Room Allocation View
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {Object.entries(examsByRoom).map(([roomCode, exams]) => {
          // Get room details from first exam
          const room = exams[0];
          
          // Calculate total students in this room
          const totalStudents = exams.reduce((sum, exam) => 
            sum + (exam.enrolled_students || 0), 0
          );
          
          // Group exams by seat color
          const examsBySeatColor = {};
          exams.forEach(exam => {
            if (exam.seat_color) {
              if (!examsBySeatColor[exam.seat_color]) {
                examsBySeatColor[exam.seat_color] = [];
              }
              examsBySeatColor[exam.seat_color].push(exam);
            }
          });

          return (
            <Grid item xs={12} md={6} key={roomCode}>
              <Card variant="outlined">
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Box>
                      <Typography variant="h6" gutterBottom>
                        {roomCode} - {room.room_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {room.building} • Capacity: {room.total_capacity || 'N/A'}
                      </Typography>
                    </Box>
                    <Chip 
                      icon={<People />}
                      label={`${totalStudents} students`}
                      color="primary"
                      size="small"
                    />
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography variant="subtitle2" gutterBottom>
                    Seat Color Distribution:
                  </Typography>

                  {Object.entries(examsBySeatColor).map(([seatColor, colorExams]) => (
                    <Box key={seatColor} sx={{ mb: 2, p: 1, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                      <Box display="flex" alignItems="center" mb={1}>
                        <SeatColorBox color={getSeatColor(seatColor)} />
                        <Typography variant="subtitle2">
                          {seatColor.charAt(0).toUpperCase() + seatColor.slice(1)} Seats
                        </Typography>
                        <Chip 
                          label={`${colorExams.length} exam(s)`}
                          size="small"
                          sx={{ ml: 2 }}
                        />
                      </Box>

                      <Box sx={{ pl: 3 }}>
                        {colorExams.map((exam, idx) => (
                          <Box key={idx} sx={{ mb: 1 }}>
                            <Typography variant="body2">
                              {exam.course_code} - {exam.course_name}
                            </Typography>
                            <Box display="flex" gap={2}>
                              <Typography variant="caption" color="text.secondary">
                                Level {exam.level}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {exam.enrolled_students} students
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Time Slot {exam.time_slot + 1}
                              </Typography>
                            </Box>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  ))}

                  {/* Room Visualization (Simple) */}
                  <Box sx={{ mt: 3 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Room Layout:
                    </Typography>
                    <Box
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: 1,
                        p: 2,
                        bgcolor: '#e0e0e0',
                        borderRadius: 1
                      }}
                    >
                      {Object.keys(examsBySeatColor).map((color, idx) => (
                        <Box
                          key={idx}
                          sx={{
                            p: 2,
                            bgcolor: getSeatColor(color),
                            color: 'white',
                            textAlign: 'center',
                            borderRadius: 1
                          }}
                        >
                          <Chair sx={{ fontSize: 20 }} />
                          <Typography variant="caption" display="block">
                            {color.charAt(0).toUpperCase()}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      {/* Show unassigned exams */}
      {roomAssignments.scheduled_exams.filter(e => e.room_code === 'UNASSIGNED').length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" color="error" gutterBottom>
            Unassigned Exams
          </Typography>
          <Grid container spacing={2}>
            {roomAssignments.scheduled_exams
              .filter(e => e.room_code === 'UNASSIGNED')
              .map((exam, idx) => (
                <Grid item xs={12} sm={6} md={4} key={idx}>
                  <Card sx={{ bgcolor: '#ffebee' }}>
                    <CardContent>
                      <Typography variant="subtitle2">
                        {exam.course_code} - {exam.course_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Level {exam.level} • {exam.enrolled_students} students
                      </Typography>
                      <Typography variant="caption" color="error">
                        No room available (requires {exam.enrolled_students} seats)
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
          </Grid>
        </Box>
      )}
    </Paper>
  );
};

export default RoomView;