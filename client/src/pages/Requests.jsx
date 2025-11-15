import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { requestsAPI, projectsAPI } from '../services/api';
import toast from 'react-hot-toast';

const Requests = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [formData, setFormData] = useState({
    teacherId: '',
    projectId: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await requestsAPI.getAll();
      setRequests(response.data.requests || []);
    } catch (error) {
      console.error('Fetch requests error:', error);
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableTeachers = async () => {
    try {
      setLoadingTeachers(true);
      const response = await requestsAPI.getAvailableTeachers();
      setTeachers(response.data.teachers || []);
    } catch (error) {
      console.error('Fetch teachers error:', error);
      toast.error('Failed to load available teachers');
    } finally {
      setLoadingTeachers(false);
    }
  };

  const fetchMyProjects = async () => {
    try {
      setLoadingProjects(true);
      const response = await projectsAPI.getMyProjects();
      setProjects(response.data.projects || []);
    } catch (error) {
      console.error('Fetch projects error:', error);
      toast.error('Failed to load your projects');
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleOpenModal = () => {
    setShowModal(true);
    fetchAvailableTeachers();
    fetchMyProjects();
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({ teacherId: '', projectId: '', message: '' });
  };

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    
    if (!formData.projectId) {
      toast.error('Please select a project');
      return;
    }
    
    if (!formData.teacherId) {
      toast.error('Please select a teacher');
      return;
    }

    try {
      setSubmitting(true);
      await requestsAPI.send(formData);
      toast.success('Request sent successfully!');
      handleCloseModal();
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = async (requestId) => {
    if (!window.confirm('Are you sure you want to cancel this request?')) {
      return;
    }

    try {
      await requestsAPI.cancel(requestId);
      toast.success('Request cancelled');
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel request');
    }
  };

  const handleRespondToRequest = async (requestId, status) => {
    const responseMessage = prompt(`Enter response message (optional):`);
    
    try {
      await requestsAPI.respond(requestId, { status, responseMessage });
      toast.success(`Request ${status} successfully!`);
      fetchRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to respond to request');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'accepted':
      case 'approved': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'rejected': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default: return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
    }
  };

  const filteredRequests = requests.filter(request => {
    if (filter === 'all') return true;
    // Handle both 'approved' and 'accepted' statuses
    if (filter === 'approved') {
      return request.status === 'approved' || request.status === 'accepted';
    }
    return request.status === filter;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Requests</h1>
          <p className="text-gray-600 dark:text-gray-400">Loading requests...</p>
        </div>
        <div className="space-y-4">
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Requests</h1>
          <p className="text-gray-600 dark:text-gray-400">
            {user.role === 'Student' ? 'Your supervisor requests' : 'Manage supervision requests'}
          </p>
        </div>
        
        {user.role === 'Student' && (
          <button onClick={handleOpenModal} className="btn btn-primary flex items-center">
            <span className="mr-2">➕</span>
            New Request
          </button>
        )}
      </div>

      {/* Filters */}
      {requests.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {['all', 'pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                filter === status
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      )}

      {/* Requests List */}
      {filteredRequests.length > 0 ? (
        <div className="space-y-4">
          {filteredRequests.map((request) => (
            <div key={request._id} className="card p-6 hover:shadow-lg transition-all duration-300">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      Supervision Request
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
                      {request.status}
                    </span>
                  </div>
                  {request.projectId && (
                    <p className="text-sm font-medium text-primary-600 dark:text-primary-400 mb-1">
                      Project: {request.projectId.title}
                    </p>
                  )}
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    {user.role !== 'Student' && request.studentId?.name && (
                      <>From: {request.studentId.name} • </>
                    )}
                    {user.role !== 'Teacher' && request.teacherId?.name && (
                      <>To: {request.teacherId.name} • </>
                    )}
                    {new Date(request.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              
              {request.message && (
                <p className="text-gray-700 dark:text-gray-300 mb-4">{request.message}</p>
              )}
              
              {request.responseMessage && (
                <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Response:</p>
                  <p className="text-gray-700 dark:text-gray-300">{request.responseMessage}</p>
                </div>
              )}
              
              {user.role === 'Teacher' && request.status === 'pending' && (
                <div className="flex gap-2 mt-4">
                  <button 
                    onClick={() => handleRespondToRequest(request._id, 'accepted')}
                    className="btn btn-success text-sm"
                  >
                    Accept
                  </button>
                  <button 
                    onClick={() => handleRespondToRequest(request._id, 'rejected')}
                    className="btn btn-danger text-sm"
                  >
                    Reject
                  </button>
                </div>
              )}
              
              {user.role === 'Student' && request.status === 'pending' && (
                <div className="flex gap-2 mt-4">
                  <button 
                    onClick={() => handleCancelRequest(request._id)}
                    className="btn btn-secondary text-sm"
                  >
                    Cancel Request
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <div className="mx-auto w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-2xl flex items-center justify-center mb-6">
            <span className="text-4xl">💬</span>
          </div>
          
          <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {filter === 'all' ? 'No requests found' : `No ${filter} requests`}
          </h3>
          
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-md mx-auto">
            {user.role === 'Student' 
              ? "You haven't sent any supervision requests yet. Find a supervisor and send your first request!" 
              : `No requests match the ${filter} filter.`
            }
          </p>
          
          {user.role === 'Student' && filter === 'all' && (
            <button onClick={handleOpenModal} className="btn btn-primary inline-flex items-center">
              <span className="mr-2">➕</span>
              Send First Request
            </button>
          )}
        </div>
      )}

      {/* Send Request Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  Send Supervision Request
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmitRequest} className="p-6 space-y-6">
              {/* Project Selection */}
              <div>
                <label className="label">Select Project *</label>
                {loadingProjects ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </div>
                ) : projects.length > 0 ? (
                  <div className="space-y-2">
                    {projects.map((project) => (
                      <label
                        key={project._id}
                        className={`block p-3 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.projectId === project._id
                            ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="projectId"
                          value={project._id}
                          checked={formData.projectId === project._id}
                          onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 dark:text-gray-100">
                              {project.title}
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-1">
                              {project.description}
                            </p>
                          </div>
                          <span className={`ml-3 px-2 py-1 rounded-full text-xs font-medium ${
                            project.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                            project.status === 'rejected' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                            'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                          }`}>
                            {project.status}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <p className="mb-4">You don't have any projects yet.</p>
                    <a href="/projects/create" className="btn btn-primary text-sm">
                      Create a Project First
                    </a>
                  </div>
                )}
              </div>

              <div>
                <label className="label">Select Teacher *</label>
                {loadingTeachers ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </div>
                ) : teachers.length > 0 ? (
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {teachers.map((teacher) => (
                      <label
                        key={teacher._id}
                        className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.teacherId === teacher._id
                            ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/20'
                            : 'border-gray-200 dark:border-gray-700 hover:border-primary-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="teacherId"
                          value={teacher._id}
                          checked={formData.teacherId === teacher._id}
                          onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                          className="sr-only"
                        />
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
                              {teacher.name}
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {teacher.email} • {teacher.department}
                            </p>
                            {teacher.expertise && teacher.expertise.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {teacher.expertise.map((exp, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded-full text-gray-700 dark:text-gray-300"
                                  >
                                    {exp}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="text-right ml-4">
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                              {teacher.availability} / {teacher.maxStudents} slots
                            </span>
                            {teacher.matchScore > 0 && (
                              <div className="text-xs text-primary-600 dark:text-primary-400 mt-1">
                                {teacher.matchScore}% match
                              </div>
                            )}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    No available teachers found
                  </div>
                )}
              </div>

              <div>
                <label className="label">Message (Optional)</label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="input min-h-[120px]"
                  placeholder="Introduce yourself and explain why you'd like this teacher to supervise your project..."
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="btn btn-secondary flex-1"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                  disabled={submitting || !formData.teacherId || !formData.projectId}
                >
                  {submitting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Requests;