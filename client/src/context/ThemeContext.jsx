import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

// Predefined color themes with better contrast
const colorThemes = {
  cyberpunk: {
    name: 'Cyberpunk',
    primary: '#a855f7', // Softer purple
    secondary: '#0891b2', // Darker cyan
    accent: '#16a34a', // Darker green
    gradient: 'from-purple-500 via-cyan-600 to-green-600'
  },
  neonBlue: {
    name: 'Neon Blue',
    primary: '#2563eb', // Darker blue
    secondary: '#7c3aed', // Darker purple
    accent: '#0891b2', // Darker cyan
    gradient: 'from-blue-600 via-purple-600 to-cyan-600'
  },
  synthwave: {
    name: 'Synthwave',
    primary: '#ea580c', // Darker orange
    secondary: '#db2777', // Darker pink
    accent: '#7c3aed', // Darker purple
    gradient: 'from-orange-600 via-pink-600 to-purple-600'
  },
  matrix: {
    name: 'Matrix',
    primary: '#16a34a', // Darker green
    secondary: '#059669', // Darker emerald
    accent: '#0891b2', // Darker cyan
    gradient: 'from-green-600 via-emerald-600 to-cyan-600'
  },
  vaporwave: {
    name: 'Vaporwave',
    primary: '#db2777', // Darker pink
    secondary: '#7c3aed', // Darker purple
    accent: '#0891b2', // Darker cyan
    gradient: 'from-pink-600 via-purple-600 to-cyan-600'
  },
  fire: {
    name: 'Fire',
    primary: '#dc2626', // Darker red
    secondary: '#ea580c', // Darker orange
    accent: '#ca8a04', // Darker yellow
    gradient: 'from-red-600 via-orange-600 to-yellow-600'
  },
  ocean: {
    name: 'Ocean',
    primary: '#0284c7', // Darker sky blue
    secondary: '#0891b2', // Darker cyan
    accent: '#059669', // Darker emerald
    gradient: 'from-sky-600 via-cyan-600 to-emerald-600'
  },
  sunset: {
    name: 'Sunset',
    primary: '#ea580c', // Darker orange
    secondary: '#db2777', // Darker pink
    accent: '#7c3aed', // Darker purple
    gradient: 'from-orange-600 via-pink-600 to-purple-600'
  }
};

// Utility functions for color manipulation
const hexToRgb = (hex) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
};

const getLuminance = (r, g, b) => {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
};

const getContrastRatio = (color1, color2) => {
  const lum1 = getLuminance(color1.r, color1.g, color1.b);
  const lum2 = getLuminance(color2.r, color2.g, color2.b);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
};

const getOptimalTextColor = (backgroundColor, isDark = true) => {
  const bgRgb = hexToRgb(backgroundColor);
  if (!bgRgb) return isDark ? '#ffffff' : '#000000';
  
  const whiteRgb = { r: 255, g: 255, b: 255 };
  const blackRgb = { r: 0, g: 0, b: 0 };
  const lightGrayRgb = { r: 243, g: 244, b: 246 }; // gray-100
  const darkGrayRgb = { r: 17, g: 24, b: 39 }; // gray-900
  
  const whiteContrast = getContrastRatio(bgRgb, whiteRgb);
  const blackContrast = getContrastRatio(bgRgb, blackRgb);
  const lightGrayContrast = getContrastRatio(bgRgb, lightGrayRgb);
  const darkGrayContrast = getContrastRatio(bgRgb, darkGrayRgb);
  
  if (isDark) {
    // For dark mode, prefer white or light gray
    return whiteContrast > lightGrayContrast ? '#ffffff' : '#f3f4f6';
  } else {
    // For light mode, prefer black or dark gray
    return blackContrast > darkGrayContrast ? '#000000' : '#111827';
  }
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'dark';
    }
    return 'dark';
  });

  const [colorTheme, setColorTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('colorTheme') || 'cyberpunk';
    }
    return 'cyberpunk';
  });

  useEffect(() => {
    try {
      const root = window.document.documentElement;
      root.classList.remove('light', 'dark');
      root.classList.add(theme);
      localStorage.setItem('theme', theme);
      
      // Apply color theme CSS variables
      const currentColorTheme = colorThemes[colorTheme];
      if (currentColorTheme) {
        root.style.setProperty('--color-primary', currentColorTheme.primary);
        root.style.setProperty('--color-secondary', currentColorTheme.secondary);
        root.style.setProperty('--color-accent', currentColorTheme.accent);
        
        // Convert hex to RGB for transparency effects
        const primaryRgb = hexToRgb(currentColorTheme.primary);
        const secondaryRgb = hexToRgb(currentColorTheme.secondary);
        const accentRgb = hexToRgb(currentColorTheme.accent);
        
        if (primaryRgb) {
          root.style.setProperty('--color-primary-rgb', `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`);
        }
        if (secondaryRgb) {
          root.style.setProperty('--color-secondary-rgb', `${secondaryRgb.r}, ${secondaryRgb.g}, ${secondaryRgb.b}`);
        }
        if (accentRgb) {
          root.style.setProperty('--color-accent-rgb', `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`);
        }
        
        // Calculate optimal text colors for better contrast
        const isDark = theme === 'dark';
        const primaryTextColor = getOptimalTextColor(currentColorTheme.primary, isDark);
        const secondaryTextColor = getOptimalTextColor(currentColorTheme.secondary, isDark);
        const accentTextColor = getOptimalTextColor(currentColorTheme.accent, isDark);
        
        root.style.setProperty('--color-primary-text', primaryTextColor);
        root.style.setProperty('--color-secondary-text', secondaryTextColor);
        root.style.setProperty('--color-accent-text', accentTextColor);
      }
      
      localStorage.setItem('colorTheme', colorTheme);
    } catch (error) {
      console.error('Error applying theme:', error);
    }
  }, [theme, colorTheme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const changeColorTheme = (newColorTheme) => {
    try {
      if (colorThemes[newColorTheme]) {
        setColorTheme(newColorTheme);
      } else {
        console.error('Invalid color theme:', newColorTheme);
      }
    } catch (error) {
      console.error('Error changing color theme:', error);
    }
  };

  const getCurrentColorTheme = () => {
    return colorThemes[colorTheme];
  };

  const createCustomTheme = (name, primary, secondary, accent) => {
    const customTheme = {
      name,
      primary,
      secondary,
      accent,
      gradient: `from-[${primary}] via-[${secondary}] to-[${accent}]`
    };
    
    // In a real app, you'd save this to localStorage or a database
    return customTheme;
  };

  return (
    <ThemeContext.Provider value={{ 
      theme, 
      toggleTheme, 
      colorTheme, 
      changeColorTheme, 
      colorThemes, 
      getCurrentColorTheme,
      createCustomTheme,
      getOptimalTextColor
    }}>
      {children}
    </ThemeContext.Provider>
  );
};