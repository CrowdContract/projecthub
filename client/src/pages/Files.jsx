import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { filesAPI, projectsAPI } from '../services/api';
import toast from 'react-hot-toast';

const Files = () => {
  const { user } = useAuth();

  const [files, setFiles] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [expandedProjects, setExpandedProjects] = useState({});
  const [uploadFormData, setUploadFormData] = useState({
    type: 'other',
    description: '',
    file: null,
    projectId: ''
  });
  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);

  useEffect(() => {
    fetchFiles();
    fetchProjects();
    
    // Add global drag and drop listeners
    const handleDragEnter = (e) => {
      e.preventDefault();
      dragCounter.current++;
      if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      dragCounter.current--;
      if (dragCounter.current === 0) {
        setIsDragging(false);
      }
    };

    const handleDragOver = (e) => {
      e.preventDefault();
    };

    const handleDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      dragCounter.current = 0;
      
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFilesSelected(e.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const response = await filesAPI.getAll();
      setFiles(response.data.files || []);
    } catch (error) {
      console.error('Fetch files error:', error);
      toast.error('Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await projectsAPI.getMyProjects();
      const projectsList = response.data.projects || [];
      setProjects(projectsList);
      
      // Auto-expand all projects initially
      const expanded = {};
      projectsList.forEach(project => {
        expanded[project._id] = true;
      });
      setExpandedProjects(expanded);
    } catch (error) {
      console.error('Fetch projects error:', error);
    }
  };

  const toggleProject = (projectId) => {
    setExpandedProjects(prev => ({
      ...prev,
      [projectId]: !prev[projectId]
    }));
  };

  const getFilesByProject = (projectId) => {
    return files.filter(file => {
      // Backend returns projectId field (can be populated object or just ID)
      const fileProjectId = file.projectId?._id || file.projectId;
      return fileProjectId === projectId || fileProjectId?.toString() === projectId?.toString();
    });
  };

  const handleOpenModal = () => {
    // Open file browser - project selection will happen in the modal
    fileInputRef.current?.click();
  };

  const handleFilesSelected = (fileList) => {
    const file = fileList[0]; // Take first file
    if (file) {
      setUploadFormData({
        ...uploadFormData,
        file: file
      });
      setShowUploadModal(true);
    }
  };

  const handleFileInputChange = (event) => {
    handleFilesSelected(event.target.files);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    
    if (!uploadFormData.file) {
      toast.error('Please select a file');
      return;
    }

    if (!uploadFormData.projectId) {
      toast.error('Please select a project');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFormData.file);
      formData.append('type', uploadFormData.type);
      formData.append('description', uploadFormData.description);
      formData.append('projectId', uploadFormData.projectId);

      await filesAPI.upload(formData);
      
      toast.success('File uploaded successfully! 🎉');
      setShowUploadModal(false);
      setUploadFormData({ type: 'other', description: '', file: null, projectId: '' });
      fetchFiles();
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to upload file';
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (fileId, fileName) => {
    try {
      const response = await filesAPI.download(fileId);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Download started');
    } catch (error) {
      toast.error('Failed to download file');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;
    
    try {
      await filesAPI.delete(fileId);
      toast.success('File deleted successfully');
      fetchFiles();
    } catch (error) {
      toast.error('Failed to delete file');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileTypeLabel = (type) => {
    const types = {
      proposal: 'Proposal',
      progress_report: 'Progress Report',
      final_report: 'Final Report',
      presentation: 'Presentation',
      source_code: 'Source Code',
      other: 'Other'
    };
    return types[type] || 'Document';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Files</h1>
          <p className="text-gray-600 dark:text-gray-400">Loading files...</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Files</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your project files • Drag & drop anywhere to upload
          </p>
        </div>
        
        <div className="flex gap-2">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <button
            onClick={handleOpenModal}
            className="btn btn-primary flex items-center"
          >
            Upload File
          </button>
        </div>
      </div>

      {/* Drag and Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 bg-primary-600/20 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-2xl border-4 border-dashed border-primary-600 max-w-md">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">
                Drop your file here
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Release to upload your file
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Upload File
                </h2>
                <button
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFormData({ type: 'other', description: '', file: null, projectId: '' });
                  }}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4">
              {/* File Preview */}
              {uploadFormData.file && (
                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 dark:text-gray-100 truncate">
                      {uploadFormData.file.name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {formatFileSize(uploadFormData.file.size)}
                    </p>
                  </div>
                </div>
              )}

              {/* Project Selection */}
              <div>
                <label className="label">Select Project *</label>
                {projects.length > 0 ? (
                  <select
                    value={uploadFormData.projectId}
                    onChange={(e) => setUploadFormData({ ...uploadFormData, projectId: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Choose a project...</option>
                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.title} ({project.status})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-sm text-gray-500 dark:text-gray-400 p-3 bg-gray-50 dark:bg-gray-900 rounded">
                    You don't have any projects yet. <a href="/projects/create" className="text-primary-600 hover:underline">Create one first</a>
                  </div>
                )}
              </div>

              <div>
                <label className="label">File Type *</label>
                <select
                  value={uploadFormData.type}
                  onChange={(e) => setUploadFormData({ ...uploadFormData, type: e.target.value })}
                  className="input"
                  required
                >
                  <option value="proposal">Proposal</option>
                  <option value="progress_report">Progress Report</option>
                  <option value="final_report">Final Report</option>
                  <option value="presentation">Presentation</option>
                  <option value="source_code">Source Code</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  value={uploadFormData.description}
                  onChange={(e) => setUploadFormData({ ...uploadFormData, description: e.target.value })}
                  className="input min-h-[100px]"
                  placeholder="Add a description for this file..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFormData({ type: 'other', description: '', file: null, projectId: '' });
                  }}
                  className="btn btn-secondary flex-1"
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Files Grid */}
      {projects.length > 0 ? (
        <div className="space-y-3">
          {projects.map((project) => {
            const projectFiles = getFilesByProject(project._id);
            const isExpanded = expandedProjects[project._id];
            
            return (
              <div key={project._id} className="card overflow-hidden">
                {/* Project Header */}
                <button
                  onClick={() => toggleProject(project._id)}
                  className="w-full p-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 text-left min-w-0">
                    <span className="text-lg transform transition-transform duration-200 flex-shrink-0" style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}>
                      ▶
                    </span>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {project.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="px-2 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300 rounded-full text-xs font-medium">
                        {projectFiles.length} {projectFiles.length === 1 ? 'file' : 'files'}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        project.status === 'approved' 
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : project.status === 'pending'
                          ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300'
                      }`}>
                        {project.status}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Files Grid - Collapsible */}
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-700">
                    {projectFiles.length > 0 ? (
                      <div className="p-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                        {projectFiles.map((file) => (
                          <div key={file._id} className="card p-4 hover:shadow-lg transition-all duration-300 group">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                                  {file.originalName || file.filename}
                                </h3>
                                <p className="text-xs text-gray-600 dark:text-gray-400">
                                  {formatFileSize(file.size)}
                                </p>
                              </div>
                              
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2">
                                <button
                                  onClick={() => handleDownload(file._id, file.originalName || file.filename)}
                                  className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-xs"
                                  title="Download"
                                >
                                  ↓
                                </button>
                                {(user.role === 'Admin' || file.uploadedBy?._id === user._id) && (
                                  <button
                                    onClick={() => handleDelete(file._id)}
                                    className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded text-xs"
                                    title="Delete"
                                  >
                                    ×
                                  </button>
                                )}
                              </div>
                            </div>
                            
                            <div className="mb-2">
                              <span className="px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300 rounded-full text-xs font-medium">
                                {getFileTypeLabel(file.type)}
                              </span>
                            </div>
                            
                            {file.description && (
                              <p className="text-gray-600 dark:text-gray-400 text-xs mb-2 line-clamp-2">
                                {file.description}
                              </p>
                            )}
                            
                            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-200 dark:border-gray-700">
                              <span>
                                {file.uploadedBy?.name || 'Unknown'}
                              </span>
                              <span>
                                {new Date(file.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center">
                        <p className="text-gray-600 dark:text-gray-400 text-sm mb-3">
                          No files uploaded yet
                        </p>
                        <button
                          onClick={() => {
                            setUploadFormData({ ...uploadFormData, projectId: project._id });
                            fileInputRef.current?.click();
                          }}
                          className="btn btn-primary inline-flex items-center text-sm"
                        >
                          Upload File
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card p-6 text-center">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-2">
            No projects yet
          </h3>
          
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
            Create a project first to start uploading files.
          </p>
          
          <a
            href="/projects/create"
            className="btn btn-primary inline-flex items-center"
          >
            Create Your First Project
          </a>
        </div>
      )}
    </div>
  );
};

export default Files;
