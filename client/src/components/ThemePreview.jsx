import React from 'react';
import { useTheme } from '../context/ThemeContext';

const ThemePreview = ({ theme }) => {
  const { getCurrentColorTheme } = useTheme();
  const currentTheme = getCurrentColorTheme();
  
  return (
    <div className="space-y-3">
      {/* Color swatches */}
      <div className="flex space-x-2">
        <div 
          className="w-8 h-8 rounded-lg shadow-lg border-2 border-white/20"
          style={{ backgroundColor: theme.primary }}
          title={`Primary: ${theme.primary}`}
        />
        <div 
          className="w-8 h-8 rounded-lg shadow-lg border-2 border-white/20"
          style={{ backgroundColor: theme.secondary }}
          title={`Secondary: ${theme.secondary}`}
        />
        <div 
          className="w-8 h-8 rounded-lg shadow-lg border-2 border-white/20"
          style={{ backgroundColor: theme.accent }}
          title={`Accent: ${theme.accent}`}
        />
      </div>
      
      {/* Sample UI elements */}
      <div className="space-y-2">
        {/* Button preview */}
        <div 
          className="px-3 py-2 rounded-lg text-sm font-medium text-center"
          style={{
            background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
            color: 'white'
          }}
        >
          Sample Button
        </div>
        
        {/* Card preview */}
        <div 
          className="p-3 rounded-lg border"
          style={{
            background: `linear-gradient(135deg, rgba(26, 26, 46, 0.9) 0%, rgba(22, 33, 62, 0.8) 100%)`,
            borderColor: `${theme.primary}40`
          }}
        >
          <div className="text-xs text-gray-300">Sample Card</div>
          <div 
            className="text-sm font-medium"
            style={{ color: theme.primary }}
          >
            With themed accent
          </div>
        </div>
        
        {/* Gradient preview */}
        <div 
          className="h-4 rounded-full"
          style={{
            background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 50%, ${theme.accent} 100%)`
          }}
        />
      </div>
    </div>
  );
};

export default ThemePreview;