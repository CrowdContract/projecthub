import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import ColorPicker from './ColorPicker';

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navigation = [
    { name: 'Dashboard', href: '/', current: location.pathname === '/' },
    { name: 'Projects', href: '/projects', current: location.pathname.startsWith('/projects') },
    { name: 'Requests', href: '/requests', current: location.pathname === '/requests' },
    ...(user?.role !== 'Admin' ? [{ name: 'Files', href: '/files', current: location.pathname === '/files' }] : []),
    { name: 'Profile', href: '/profile', current: location.pathname === '/profile' },
  ];

  // Add admin navigation for admin users
  if (user?.role === 'Admin') {
    navigation.push(
      { name: 'Admin Dashboard', href: '/admin', current: location.pathname === '/admin' },
      { name: 'User Management', href: '/admin/users', current: location.pathname === '/admin/users' }
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 cyber-grid flex">
      {/* Sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0">
        <div className="flex flex-col w-64">
          <div className="flex flex-col flex-grow card border-r border-slate-600">
            {/* Logo */}
            <div 
              className="flex items-center flex-shrink-0 px-6 py-6 bg-slate-800" 
            >
              <h1 className="text-xl font-bold text-white">ProjectHub</h1>
            </div>
            
            {/* Navigation */}
            <nav className="flex-1 px-4 py-6 space-y-2">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-300 group ${
                    item.current
                      ? 'text-white bg-slate-700 border border-slate-600'
                      : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span>{item.name}</span>
                </Link>
              ))}
            </nav>
            
            {/* User section */}
            <div className="px-4 py-4 border-t border-slate-600">
              <div className="flex items-center mb-4 p-3 rounded-xl bg-slate-800">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold bg-slate-600">
                  <span>{user?.name?.charAt(0)}</span>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-semibold text-white">{user?.name}</p>
                  <p className="text-xs text-gray-400">{user?.role}</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-2 text-sm text-gray-300 rounded-lg hover:bg-red-900/20 hover:text-red-400 transition-all duration-300"
                >
                  <span className="mr-3">→</span>
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Mobile sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 flex z-40 lg:hidden">
          <div className="fixed inset-0 bg-dark-900/80 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex-1 flex flex-col max-w-xs w-full card border-r border-slate-600">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
                onClick={() => setSidebarOpen(false)}
              >
                <span className="sr-only">Close sidebar</span>
                <span className="text-white text-xl">×</span>
              </button>
            </div>
            
            {/* Mobile navigation content */}
            <div className="flex-1 h-0 pt-5 pb-4 overflow-y-auto">
              <div className="flex-shrink-0 flex items-center px-4">
                <h1 className="text-xl font-bold text-white">ProjectHub</h1>
              </div>
              <nav className="mt-5 px-2 space-y-1">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`group flex items-center px-2 py-2 text-base font-medium rounded-md transition-all duration-300 ${
                      item.current
                        ? 'text-white bg-slate-700'
                        : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <span className="mr-3">{item.name}</span>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </div>
      )}
      
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="card border-b border-slate-600">
          <div className="flex items-center justify-between px-4 py-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-300 hover:text-white focus:outline-none focus:text-white transition-all duration-300 lg:hidden"
            >
              <span className="sr-only">Open sidebar</span>
              <span className="text-xl">☰</span>
            </button>
            <h1 className="text-lg font-semibold text-white lg:hidden">ProjectHub</h1>
            
            {/* Right side - Theme controls */}
            <div className="flex items-center space-x-3 ml-auto">
              <ColorPicker />
              
              <button
                onClick={toggleTheme}
                className="flex items-center px-3 py-2 text-sm text-gray-300 rounded-lg hover:bg-slate-700 hover:text-white transition-all duration-300"
              >
                <span>{theme === 'dark' ? '☀️' : '🌙'}</span>
                <span className="ml-2 hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
              
              <div className="hidden lg:flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs text-green-400">Online</span>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-900">
          <div className="container mx-auto px-4 lg:px-6 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;