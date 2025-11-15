import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const ColorPicker = () => {
  const { colorTheme, changeColorTheme, colorThemes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const handleThemeChange = (themeKey) => {
    try {
      changeColorTheme(themeKey);
      setIsOpen(false);
    } catch (error) {
      console.error('Theme change error:', error);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center px-3 py-2 text-sm text-gray-300 rounded-lg hover:bg-slate-700 hover:text-white transition-all duration-300"
        title="Change Color Theme"
      >
        <span>🎨</span>
        <span className="ml-2 hidden sm:inline">Themes</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop with stronger blur - covers entire screen including sidebar */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-md z-[50]" 
              onClick={() => setIsOpen(false)}
            />
            
            {/* Color picker dropdown - positioned below button */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.2 }}
              className="fixed right-4 top-16 z-[60] w-80 bg-slate-800/95 backdrop-blur-xl border border-slate-600 rounded-xl shadow-2xl p-5"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-white">
                  Color Themes
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-white text-2xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-700"
                >
                  ×
                </button>
              </div>
              
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {Object.entries(colorThemes).map(([key, theme]) => (
                  <motion.button
                    key={key}
                    onClick={() => handleThemeChange(key)}
                    className={`w-full relative flex items-center gap-3 p-3 rounded-lg border transition-all duration-300 ${
                      colorTheme === key
                        ? 'border-primary-500 bg-slate-700'
                        : 'border-slate-600 hover:border-slate-500 bg-slate-900/50 hover:bg-slate-700/50'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Color circles */}
                    <div className="flex items-center space-x-1">
                      <div 
                        className="w-5 h-5 rounded-full shadow-md border border-slate-900"
                        style={{ backgroundColor: theme.primary }}
                      />
                      <div 
                        className="w-5 h-5 rounded-full shadow-md border border-slate-900"
                        style={{ backgroundColor: theme.secondary }}
                      />
                      <div 
                        className="w-5 h-5 rounded-full shadow-md border border-slate-900"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                    
                    {/* Theme name and gradient */}
                    <div className="flex-1">
                      <div className="text-sm font-medium text-white mb-1.5">
                        {theme.name}
                      </div>
                      <div 
                        className="h-1.5 rounded-full"
                        style={{
                          background: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.secondary} 50%, ${theme.accent} 100%)`
                        }}
                      />
                    </div>
                    
                    {/* Active indicator */}
                    {colorTheme === key && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      >
                        ✓
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ColorPicker;
