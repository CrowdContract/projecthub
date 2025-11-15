import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsAPI } from '../services/api';
import toast from 'react-hot-toast';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchProject();
    }
  }, [id]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      const response = await projectsAPI.getById(id);
      setProject(response.data.project);
    } catch (error) {
      toast.error('Failed to fetch project details');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveReject = async (newStatus) => {
    const feedback = prompt(`Enter feedback for ${newStatus} (optional):`);
    
    try {
      await projectsAPI.updateStatus(id, { status: newStatus, feedback });
      toast.success(`Project ${newStatus} successfully!`);
      fetchProject(); // Refresh project data
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${newStatus} project`);
    }
  };

  const handleDeleteProject = async () => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this project? This action cannot be undone and will remove all associated data including files, reviews, and requests.'
    );
    
    if (!confirmDelete) return;
    
    try {
      await projectsAPI.delete(id);
      toast.success('Project deleted successfully');
      navigate('/projects');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete project');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'rejected': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      case 'completed': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      default: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-8 w-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          <div className="h-8 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
        </div>
        <div className="card p-6 space-y-4">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse"></div>
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Project Not Found</h1>
        <div className="card p-6 text-center">
          <p className="text-gray-600 dark:text-gray-400">The requested project could not be found.</p>
          <button
            onClick={() => navigate('/projects')}
            className="btn btn-primary mt-4"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          ←
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{project.title}</h1>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(project.status)}`}>
              {project.status}
            </span>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            Created on {new Date(project.createdAt).toLocaleDateString()}
          </p>
        </div>
        
        {/* Approval Buttons for Teachers/Admins */}
        {(user.role === 'Teacher' || user.role === 'Admin') && project.status === 'pending' && (
          <div className="flex gap-2">
            <button
              onClick={() => handleApproveReject('approved')}
              className="btn btn-success flex items-center"
            >
              <span className="mr-2">✓</span>
              Approve
            </button>
            <button
              onClick={() => handleApproveReject('rejected')}
              className="btn btn-danger flex items-center"
            >
              <span className="mr-2">✕</span>
              Reject
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Description</h2>
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{project.description}</p>
          </div>

          {/* Problem Statement */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Problem Statement</h2>
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{project.problemStatement}</p>
          </div>

          {/* Expected Outcome */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Expected Outcome</h2>
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{project.expectedOutcome}</p>
          </div>

          {/* AI Review */}
          {project.aiReview && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">AI Analysis</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Review</h3>
                  <p className="text-gray-700 dark:text-gray-300">{project.aiReview.reviewText}</p>
                </div>
                
                {project.aiReview.strengths?.length > 0 && (
                  <div>
                    <h3 className="font-medium text-green-700 dark:text-green-300 mb-2">Strengths</h3>
                    <ul className="list-disc list-inside space-y-1">
                      {project.aiReview.strengths.map((strength, index) => (
                        <li key={index} className="text-gray-700 dark:text-gray-300">{strength}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {project.aiReview.weaknesses?.length > 0 && (
                  <div>
                    <h3 className="font-medium text-red-700 dark:text-red-300 mb-2">Areas for Improvement</h3>
                    <ul className="list-disc list-inside space-y-1">
                      {project.aiReview.weaknesses.map((weakness, index) => (
                        <li key={index} className="text-gray-700 dark:text-gray-300">{weakness}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Project Info */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Project Info</h2>
            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Student</p>
                <p className="text-gray-900 dark:text-gray-100">{project.studentId?.name || 'Unknown'}</p>
              </div>
              
              {project.supervisorId && (
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Supervisor</p>
                  <p className="text-gray-900 dark:text-gray-100">{project.supervisorId.name}</p>
                </div>
              )}
              
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Status</p>
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                  {project.status}
                </span>
              </div>
            </div>
          </div>

          {/* Technology Stack */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Technology Stack</h2>
            <div className="flex flex-wrap gap-2">
              {project.techStack.map((tech, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300 rounded-full text-sm font-medium"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Project Links */}
          {(project.githubRepo || project.liveDemo || project.documentation) && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Project Links</h2>
              <div className="space-y-3">
                {project.githubRepo && (
                  <a
                    href={project.githubRepo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">GitHub Repository</p>
                      <p className="text-gray-900 dark:text-gray-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400">
                        {project.githubRepo}
                      </p>
                    </div>
                    <span className="text-gray-400">→</span>
                  </a>
                )}
                
                {project.liveDemo && (
                  <a
                    href={project.liveDemo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Live Demo</p>
                      <p className="text-gray-900 dark:text-gray-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400">
                        {project.liveDemo}
                      </p>
                    </div>
                    <span className="text-gray-400">→</span>
                  </a>
                )}
                
                {project.documentation && (
                  <a
                    href={project.documentation}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Documentation</p>
                      <p className="text-gray-900 dark:text-gray-100 truncate group-hover:text-primary-600 dark:group-hover:text-primary-400">
                        {project.documentation}
                      </p>
                    </div>
                    <span className="text-gray-400">→</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* AI Scores */}
          {project.aiReview && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">AI Scores</h2>
              <div className="space-y-3">
                {project.aiReview.complexityLevel && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Complexity</p>
                    <p className="text-gray-900 dark:text-gray-100 capitalize">{project.aiReview.complexityLevel}</p>
                  </div>
                )}
                
                {project.aiReview.innovationScore && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Innovation Score</p>
                    <p className="text-gray-900 dark:text-gray-100">{project.aiReview.innovationScore}/10</p>
                  </div>
                )}
                
                {project.aiReview.plagiarismScore !== undefined && (
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Plagiarism Score</p>
                    <p className={`font-medium ${
                      project.aiReview.plagiarismScore > 50 
                        ? 'text-red-600 dark:text-red-400' 
                        : 'text-green-600 dark:text-green-400'
                    }`}>
                      {project.aiReview.plagiarismScore}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Danger Zone - Delete Project */}
          {(user.role === 'Admin' || (user.role === 'Student' && project.studentId?._id === user.id)) && (
            <div className="card p-6 border-2 border-red-500/20">
              <h2 className="text-lg font-semibold text-red-600 dark:text-red-400 mb-2">Danger Zone</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Once you delete this project, there is no going back. This will permanently delete the project and all associated data.
              </p>
              <button
                onClick={handleDeleteProject}
                className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
              >
                Delete Project
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectDetails;