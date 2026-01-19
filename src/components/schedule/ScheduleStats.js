// src/components/schedule/ScheduleStats.js
import React from 'react';
import { Card, CardContent, Typography, Grid } from '@mui/material';

const ScheduleStats = ({ stats }) => {
  const items = [
    { label: 'Total Courses', value: stats.total_courses },
    { label: 'Time Slots', value: stats.total_time_slots },
    { label: 'Exam Type', value: stats.exam_type },
    { label: 'Algorithm', value: 'Level-Based' },
  ];

  return (
    <Grid container spacing={2}>
      {items.map((item, index) => (
        <Grid item xs={6} sm={3} key={index}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h6">
                {item.value}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {item.label}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
};

export default ScheduleStats;