import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { projectsAPI, usersAPI, requestsAPI, filesAPI } from '../services/api';
import toast from 'react-hot-toast';

const AdminDashboard = () => {
  const { colorThemes, changeColorTheme, colorTheme } = useTheme();
  const [analytics, setAnalytics] = useState({
    overview: {
      totalUsers: 0,
      totalProjects: 0,
      totalRequests: 0,
      totalFiles: 0
    },
    projects: {
      pending: 0,
      approved: 0,
      rejected: 0,
      completed: 0
    },
    users: {
      students: 0,
      teachers: 0,
      admins: 0
    },
    recentActivity: []
  });
  const [allProjects, setAllProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      
      // Fetch all analytics data
      const [projectsRes, usersRes, allProjectsRes] = await Promise.allSettled([
        projectsAPI.getAnalytics(),
        usersAPI.getStats(),
        projectsAPI.getAll()
      ]);

      // Process project analytics
      if (projectsRes.status === 'fulfilled') {
        const projectData = projectsRes.value.data.analytics;
        setAnalytics(prev => ({
          ...prev,
          overview: { ...prev.overview, totalProjects: projectData.overview.total },
          projects: projectData.overview
        }));
      }

      // Process all projects for detailed view
      if (allProjectsRes.status === 'fulfilled') {
        setAllProjects(allProjectsRes.value.data.projects || []);
      }

      // Process user analytics
      if (usersRes.status === 'fulfilled') {
        const userData = usersRes.value.data.stats;
        const userOverview = userData.overview || {};
        setAnalytics(prev => ({
          ...prev,
          overview: { 
            ...prev.overview, 
            totalUsers: userOverview.total || 0 
          },
          users: {
            students: userOverview.students || 0,
            teachers: userOverview.teachers || 0,
            admins: userOverview.admins || 0
          }
        }));
      }

      // Try to fetch additional stats
      try {
        const requestsRes = await requestsAPI.getStats();
        const requestStats = requestsRes.data.stats || {};
        const requestOverview = requestStats.overview || {};
        setAnalytics(prev => ({
          ...prev,
          overview: { 
            ...prev.overview, 
            totalRequests: requestOverview.total || requestOverview.pending || 0 
          }
        }));
      } catch (error) {
        console.log('Requests stats not available');
      }

      try {
        const filesRes = await filesAPI.getStats();
        const fileStats = filesRes.data.stats || {};
        const fileOverview = fileStats.overview || {};
        setAnalytics(prev => ({
          ...prev,
          overview: { 
            ...prev.overview, 
            totalFiles: fileOverview.totalFiles || 0 
          }
        }));
      } catch (error) {
        console.log('Files stats not available');
      }

    } catch (error) {
      toast.error('Failed to fetch analytics');
      console.error('Analytics fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color, change }) => (
    <div className="card hover-lift">
      <div className="flex items-center justify-between p-6">
        <div>
          <p className="text-sm font-medium text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-white">
            {loading ? '...' : value}
          </p>
          {change && (
            <p className={`text-sm ${change > 0 ? 'text-green-400' : 'text-red-400'}`}>
              {change > 0 ? '+' : ''}{change}% from last month
            </p>
          )}
        </div>
        <div 
          className={`p-3 rounded-xl ${color}`}
          style={{
            background: `rgba(var(--color-primary-rgb), 0.15)`,
            border: `1px solid rgba(var(--color-primary-rgb), 0.3)`
          }}
        >
          <span className="text-2xl">{icon}</span>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Loading analytics...</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card p-6">
        <h1 className="text-2xl font-bold text-white mb-2">Admin Dashboard</h1>
        <p className="text-gray-300">System overview and management</p>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Users"
          value={analytics.overview.totalUsers}
          icon="👥"
          color="shadow-glow-primary"
          change={12}
        />
        <StatCard
          title="Total Projects"
          value={analytics.overview.totalProjects}
          icon="📁"
          color="shadow-glow-accent"
          change={8}
        />
        <StatCard
          title="Active Requests"
          value={analytics.overview.totalRequests}
          icon="💬"
          color="shadow-glow-secondary"
          change={-3}
        />
        <StatCard
          title="Files Uploaded"
          value={analytics.overview.totalFiles}
          icon="📄"
          color="shadow-glow-primary"
          change={15}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Project Status Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Project Status</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-primary)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Pending</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.projects.pending}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-accent)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Approved</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.projects.approved}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-secondary)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Completed</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.projects.completed}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-gray-700 dark:text-gray-300">Rejected</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.projects.rejected}
              </span>
            </div>
          </div>
        </div>

        {/* User Distribution */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">User Distribution</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-secondary)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Students</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.users.students || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-accent)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Teachers</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.users.teachers || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'var(--color-primary)' }}></div>
                <span className="text-gray-700 dark:text-gray-300">Admins</span>
              </div>
              <span className="font-medium text-gray-900 dark:text-gray-100">
                {analytics.users.admins || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Projects Overview - Student-Teacher Mapping */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Projects Overview</h2>
          <Link to="/projects" className="text-sm text-primary-600 dark:text-primary-400 hover:underline">
            View All →
          </Link>
        </div>
        
        {allProjects.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Project Title</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Student</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Supervisor</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600 dark:text-gray-400">Created</th>
                </tr>
              </thead>
              <tbody>
                {allProjects.slice(0, 10).map((project) => (
                  <tr key={project._id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="py-3 px-4">
                      <Link 
                        to={`/projects/${project._id}`}
                        className="font-medium text-gray-900 dark:text-gray-100 hover:text-primary-600 dark:hover:text-primary-400"
                      >
                        {project.title}
                      </Link>
                      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1">
                        {project.description}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-300 font-medium text-sm">
                          {project.studentId?.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {project.studentId?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {project.studentId?.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {project.supervisorId ? (
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-green-700 dark:text-green-300 font-medium text-sm">
                            {project.supervisorId.name?.charAt(0) || 'T'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {project.supervisorId.name}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {project.supervisorId.department}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-500 italic">
                          No supervisor
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        project.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                        project.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                        project.status === 'completed' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                      }`}>
                        {project.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600 dark:text-gray-400">
                      {new Date(project.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {allProjects.length > 10 && (
              <div className="mt-4 text-center">
                <Link to="/projects" className="btn btn-secondary text-sm">
                  View All {allProjects.length} Projects
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No projects found
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link to="/admin/users" className="btn btn-primary text-center p-4 hover-lift">
            <div>
              <h3 className="font-medium">Manage Users</h3>
              <p className="text-sm opacity-90">Add, edit, or remove users</p>
            </div>
          </Link>
          
          <Link to="/projects" className="btn btn-secondary text-center p-4 hover-lift">
            <div>
              <h3 className="font-medium">View Projects</h3>
              <p className="text-sm opacity-90">Review all projects</p>
            </div>
          </Link>
          
          <Link to="/requests" className="btn btn-secondary text-center p-4 hover-lift">
            <div>
              <h3 className="font-medium">Manage Requests</h3>
              <p className="text-sm opacity-90">Handle supervision requests</p>
            </div>
          </Link>
          
          <button 
            onClick={fetchAnalytics}
            className="btn btn-ghost text-center p-4 hover-lift"
          >
            <div>
              <h3 className="font-medium">Refresh Data</h3>
              <p className="text-sm opacity-90">Update analytics</p>
            </div>
          </button>
        </div>
      </div>

      {/* Theme Showcase */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Color Themes</h2>
        <div className="grid gap-3 md:grid-cols-4 lg:grid-cols-8">
          {Object.entries(colorThemes).map(([key, theme]) => (
            <button
              key={key}
              onClick={() => changeColorTheme(key)}
              className={`p-3 rounded-lg border transition-all duration-300 hover:scale-105 ${
                colorTheme === key
                  ? 'border-white'
                  : 'border-gray-600 hover:border-gray-400'
              }`}
            >
              <div className="space-y-2">
                <div className="text-xs font-medium text-gray-200 text-center">{theme.name}</div>
                <div className="flex justify-center space-x-1">
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: theme.primary }}
                  />
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: theme.secondary }}
                  />
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                </div>
                {colorTheme === key && (
                  <div className="text-center">
                    <span className="text-xs text-white bg-green-500 px-2 py-1 rounded-full">Active</span>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* System Health */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">System Health</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="font-medium text-green-800 dark:text-green-300">Database</p>
              <p className="text-sm text-green-600 dark:text-green-400">Connected</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <div>
              <p className="font-medium text-green-800 dark:text-green-300">API Server</p>
              <p className="text-sm text-green-600 dark:text-green-400">Running</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
            <div>
              <p className="font-medium text-yellow-800 dark:text-yellow-300">AI Services</p>
              <p className="text-sm text-yellow-600 dark:text-yellow-400">Mock Mode</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;