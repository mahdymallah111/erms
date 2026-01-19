// src/components/schedule/LevelLegend.js
import React from 'react';
import { Box, Typography, Chip } from '@mui/material';

const LevelLegend = () => {
  const levels = [
    { level: 100, label: 'Freshman', color: '#4caf50' },
    { level: 200, label: 'Sophomore', color: '#2196f3' },
    { level: 300, label: 'Junior', color: '#ff9800' },
    { level: 400, label: 'Senior', color: '#f44336' },
  ];

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
      <Typography variant="body2" sx={{ mr: 1 }}>
        Level Legend:
      </Typography>
      {levels.map((item) => (
        <Chip
          key={item.level}
          label={`${item.level} (${item.label})`}
          size="small"
          sx={{ 
            backgroundColor: item.color,
            color: 'white'
          }}
        />
      ))}
    </Box>
  );
};

export default LevelLegend;