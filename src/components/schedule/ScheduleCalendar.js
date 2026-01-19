// src/components/schedule/ScheduleCalendar.js
import React from 'react';
import { 
  Paper, 
  Typography, 
  Table, 
  TableBody, 
  TableCell, 
  TableContainer, 
  TableHead, 
  TableRow,
  Box,
  Chip
} from '@mui/material';
import { CalendarToday, AccessTime } from '@mui/icons-material';

const ScheduleCalendar = ({ schedule, examType }) => {
  // Mock time slots (you can make this dynamic)
  const timeSlots = [
    { id: 0, time: '9:00 AM - 10:30 AM' },
    { id: 1, time: '11:00 AM - 12:30 PM' },
    { id: 2, time: '2:00 PM - 3:30 PM' },
    { id: 3, time: '4:00 PM - 5:30 PM' },
  ];

  // Mock days (you can make this dynamic based on exam type)
  const days = examType === 'midterm' 
    ? ['Friday', 'Saturday'] 
    : ['Monday', 'Tuesday', 'Wednesday', 'Thursday'];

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

  // Mock data structure (replace with your actual schedule data)
  const calendarData = days.map(day => ({
    day,
    slots: timeSlots.map(slot => ({
      ...slot,
      exams: schedule?.filter(exam => 
        exam.time_slot === slot.id
      ) || []
    }))
  }));

  return (
    <Paper sx={{ p: 3, mt: 3 }}>
      <Box display="flex" alignItems="center" mb={3}>
        <CalendarToday sx={{ mr: 1, color: 'primary.main' }} />
        <Typography variant="h6">
          Exam Schedule Calendar - {examType === 'midterm' ? 'Midterm' : 'Final'} Exams
        </Typography>
      </Box>

      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell width="150px">
                <Box display="flex" alignItems="center">
                  <AccessTime sx={{ mr: 1, fontSize: 16 }} />
                  <Typography variant="subtitle2">Time Slot</Typography>
                </Box>
              </TableCell>
              {days.map(day => (
                <TableCell key={day} align="center">
                  <Typography variant="subtitle2">{day}</Typography>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {timeSlots.map(timeSlot => (
              <TableRow key={timeSlot.id}>
                <TableCell>
                  <Typography variant="body2">{timeSlot.time}</Typography>
                </TableCell>
                {days.map(day => {
                  const dayData = calendarData.find(d => d.day === day);
                  const slotData = dayData?.slots.find(s => s.id === timeSlot.id);
                  const exams = slotData?.exams || [];
                  
                  return (
                    <TableCell key={`${day}-${timeSlot.id}`} sx={{ height: '120px' }}>
                      {exams.length > 0 ? (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                          {exams.map((exam, idx) => (
                            <Paper
                              key={idx}
                              sx={{
                                p: 1,
                                backgroundColor: getLevelColor(exam.level),
                                color: 'white',
                                cursor: 'pointer',
                                '&:hover': { opacity: 0.9 }
                              }}
                            >
                              <Typography variant="caption" display="block">
                                {exam.course_code}
                              </Typography>
                              <Typography variant="caption" display="block" sx={{ opacity: 0.9 }}>
                                {exam.room_code || 'TBA'}
                              </Typography>
                              <Typography variant="caption" display="block" sx={{ opacity: 0.9 }}>
                                {exam.enrolled_students} students
                              </Typography>
                            </Paper>
                          ))}
                        </Box>
                      ) : (
                        <Typography variant="body2" color="text.secondary" align="center">
                          No exams
                        </Typography>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Legend */}
      <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Level Colors:
        </Typography>
        {[100, 200, 300, 400].map(level => (
          <Box key={level} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box
              sx={{
                width: 16,
                height: 16,
                backgroundColor: getLevelColor(level),
                borderRadius: '2px'
              }}
            />
            <Typography variant="caption">Level {level}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  );
};

export default ScheduleCalendar;