import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { projectsAPI, requestsAPI, filesAPI } from '../services/api';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const { colorThemes, colorTheme } = useTheme();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    projects: 0,
    requests: 0,
    files: 0
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching dashboard data for user:', user);
      
      // Fetch projects - both students and teachers use getMyProjects
      try {
        const projectsResponse = await projectsAPI.getMyProjects();
        console.log('Projects response:', projectsResponse);
        
        const projects = projectsResponse.data.projects || [];
        setRecentProjects(projects.slice(0, 3));
        setStats(prev => ({ ...prev, projects: projects.length }));
      } catch (error) {
        console.error('Projects fetch error:', error);
        setStats(prev => ({ ...prev, projects: 0 }));
      }

      // Fetch requests stats
      try {
        const requestsResponse = await requestsAPI.getAll();
        console.log('Requests response:', requestsResponse);
        const requests = requestsResponse.data.requests || [];
        setStats(prev => ({ ...prev, requests: requests.length }));
      } catch (error) {
        console.error('Requests fetch error:', error);
        setStats(prev => ({ ...prev, requests: 0 }));
      }

      // Fetch files stats
      try {
        const filesResponse = await filesAPI.getAll();
        console.log('Files response:', filesResponse);
        const files = filesResponse.data.files || [];
        const total = filesResponse.data.pagination?.total || files.length;
        setStats(prev => ({ ...prev, files: total }));
      } catch (error) {
        console.error('Files fetch error:', error);
        setStats(prev => ({ ...prev, files: 0 }));
      }

    } catch (error) {
      console.error('Dashboard data fetch error:', error);
      console.error('Error response:', error.response);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const currentTheme = colorThemes[colorTheme];
    switch (status) {
      case 'approved': return 'text-white bg-green-600/80';
      case 'rejected': return 'text-white bg-red-600/80';
      case 'completed': return 'text-white bg-blue-600/80';
      default: return `text-white` + (currentTheme ? ` bg-[${currentTheme.primary}]/80` : ' bg-purple-600/80');
    }
  };

  const handleDeleteProject = async (e, projectId, projectTitle) => {
    e.preventDefault(); // Prevent navigation to project details
    e.stopPropagation();
    
    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${projectTitle}"? This action cannot be undone.`
    );
    
    if (!confirmDelete) return;
    
    try {
      await projectsAPI.delete(projectId);
      toast.success('Project deleted successfully');
      fetchDashboardData(); // Refresh the dashboard
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete project');
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="card p-6">
        <h1 className="text-2xl font-bold text-white mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-gray-300">
          Role: <span className="text-white font-medium px-2 py-1 rounded bg-slate-700">{user?.role}</span> | 
          Department: <span className="text-white font-medium px-2 py-1 rounded ml-2 bg-slate-700">{user?.department || 'Not specified'}</span>
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card hover-lift">
          <div className="flex items-center p-6">
            <div className="p-3 rounded-xl bg-slate-700 border border-slate-600">
              <span className="text-2xl">📊</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-400">Projects</p>
              <p className="text-2xl font-bold text-white">
                {loading ? '...' : stats.projects}
              </p>
            </div>
          </div>
        </div>

        <div className="card hover-lift">
          <div className="flex items-center p-6">
            <div className="p-3 rounded-xl bg-slate-700 border border-slate-600">
              <span className="text-2xl">📋</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-400">Requests</p>
              <p className="text-2xl font-bold text-white">
                {loading ? '...' : stats.requests}
              </p>
            </div>
          </div>
        </div>

        <div className="card hover-lift">
          <div className="flex items-center p-6">
            <div className="p-3 rounded-xl bg-slate-700 border border-slate-600">
              <span className="text-2xl">📄</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-400">Files</p>
              <p className="text-2xl font-bold text-white">
                {loading ? '...' : stats.files}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Projects */}
      {recentProjects.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Recent Projects</h2>
            <Link to="/projects" className="hover:text-white transition-all duration-300 text-sm font-medium" style={{ color: 'var(--color-primary)' }}>
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {recentProjects.map((project) => {
              // For students, getMyProjects only returns their own projects
              const canDelete = user.role === 'Admin' || user.role === 'Student';
              
              return (
                <Link
                  key={project._id}
                  to={`/projects/${project._id}`}
                  className="group flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors relative"
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-gray-900 dark:text-gray-100">{project.title}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                      {project.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                      {project.status}
                    </span>
                    {/* Delete button */}
                    {canDelete && (
                      <button
                        onClick={(e) => handleDeleteProject(e, project._id, project.title)}
                        className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-all"
                        title="Delete project"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {user?.role === 'Student' && (
            <Link to="/projects/create" className="btn btn-primary text-left p-4 hover-lift">
              <div>
                <h3 className="font-medium">Create New Project</h3>
                <p className="text-sm opacity-90">Start your final year project</p>
              </div>
            </Link>
          )}
          
          <Link to="/projects" className="btn btn-secondary text-left p-4 hover-lift">
            <div>
              <h3 className="font-medium">View Projects</h3>
              <p className="text-sm opacity-90">Browse all projects</p>
            </div>
          </Link>
          
          <Link to="/requests" className="btn btn-secondary text-left p-4 hover-lift">
            <div>
              <h3 className="font-medium">Requests</h3>
              <p className="text-sm opacity-90">Manage your requests</p>
            </div>
          </Link>
          
          <Link to="/profile" className="btn btn-secondary text-left p-4 hover-lift">
            <div>
              <h3 className="font-medium">Profile Settings</h3>
              <p className="text-sm opacity-90">Update your profile</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;