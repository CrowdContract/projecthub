import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { projectsAPI } from '../services/api';

const CreateProject = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    techStack: [],
    problemStatement: '',
    expectedOutcome: '',
    githubRepo: '',
    liveDemo: '',
    documentation: ''
  });
  const [techInput, setTechInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const addTechStack = () => {
    if (techInput.trim() && !formData.techStack.includes(techInput.trim())) {
      setFormData({
        ...formData,
        techStack: [...formData.techStack, techInput.trim()]
      });
      setTechInput('');
    }
  };

  const removeTechStack = (tech) => {
    setFormData({
      ...formData,
      techStack: formData.techStack.filter(t => t !== tech)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.techStack.length === 0) {
      toast.error('Please add at least one technology');
      return;
    }
    
    setLoading(true);
    try {
      const response = await projectsAPI.create(formData);
      toast.success('Project created successfully! 🎉');
      navigate('/projects');
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create project';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
        >
          ←
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create New Project</h1>
          <p className="text-gray-600 dark:text-gray-400">Submit your final year project proposal</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <div>
          <label htmlFor="title" className="label">
            Project Title *
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            className="input"
            placeholder="Enter your project title"
            value={formData.title}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="description" className="label">
            Project Description *
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={4}
            className="input"
            placeholder="Provide a detailed description of your project"
            value={formData.description}
            onChange={handleChange}
          />
        </div>

        <div>
          <label className="label">
            Technology Stack *
          </label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              className="input flex-1"
              placeholder="Add technology (e.g., React, Node.js)"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTechStack())}
            />
            <button
              type="button"
              onClick={addTechStack}
              className="btn btn-secondary"
            >
              ➕
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {formData.techStack.map((tech, index) => (
              <span
                key={index}
                className="flex items-center gap-1 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-800 dark:text-primary-300 rounded-full text-sm"
              >
                {tech}
                <button
                  type="button"
                  onClick={() => removeTechStack(tech)}
                  className="hover:bg-primary-200 dark:hover:bg-primary-800 rounded-full p-0.5"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="problemStatement" className="label">
            Problem Statement *
          </label>
          <textarea
            id="problemStatement"
            name="problemStatement"
            required
            rows={4}
            className="input"
            placeholder="Describe the problem your project aims to solve"
            value={formData.problemStatement}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="expectedOutcome" className="label">
            Expected Outcome *
          </label>
          <textarea
            id="expectedOutcome"
            name="expectedOutcome"
            required
            rows={4}
            className="input"
            placeholder="Describe what you expect to achieve with this project"
            value={formData.expectedOutcome}
            onChange={handleChange}
          />
        </div>

        {/* GitHub & Links Section */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            Project Links (Optional)
          </h3>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="githubRepo" className="label">
                GitHub Repository
              </label>
              <input
                id="githubRepo"
                name="githubRepo"
                type="url"
                className="input"
                placeholder="https://github.com/username/repository"
                value={formData.githubRepo}
                onChange={handleChange}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Link to your project's GitHub repository
              </p>
            </div>

            <div>
              <label htmlFor="liveDemo" className="label">
                Live Demo URL
              </label>
              <input
                id="liveDemo"
                name="liveDemo"
                type="url"
                className="input"
                placeholder="https://your-project-demo.com"
                value={formData.liveDemo}
                onChange={handleChange}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Link to your deployed project or demo
              </p>
            </div>

            <div>
              <label htmlFor="documentation" className="label">
                Documentation URL
              </label>
              <input
                id="documentation"
                name="documentation"
                type="url"
                className="input"
                placeholder="https://docs.your-project.com"
                value={formData.documentation}
                onChange={handleChange}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Link to project documentation or wiki
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Project'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateProject;