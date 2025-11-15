import Groq from "groq-sdk";
import { HfInference } from "@huggingface/inference";
import natural from "natural";
import Project from "../models/project.js";
import User from "../models/user.js";
import AIReview from "../models/aiReview.js";

// Initialize AI services only if API keys are available
let groq = null;
let hf = null;

if (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY !== 'your_groq_api_key_here') {
  groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
  });
}

if (process.env.HUGGINGFACE_API_KEY && process.env.HUGGINGFACE_API_KEY !== 'your_huggingface_api_key_here') {
  hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
}

// AI Proposal Reviewer
export const reviewProposal = async (projectData) => {
  const startTime = Date.now();
  
  if (!groq) {
    // Return mock data when Groq API is not available
    return {
      strengths: ["Well-defined project scope", "Good technology choice", "Clear problem statement"],
      weaknesses: ["Could benefit from more detailed timeline", "Risk assessment needed"],
      suggestions: ["Consider adding more specific milestones", "Include backup plans for technical challenges"],
      complexityLevel: "medium",
      innovationScore: 7,
      reviewText: "This is a mock AI review. Please configure GROQ_API_KEY for actual AI analysis.",
      processingTime: Date.now() - startTime
    };
  }
  
  const prompt = `Act as a university project supervisor. Review this project proposal and provide detailed feedback:

Title: ${projectData.title}
Description: ${projectData.description}
Tech Stack: ${projectData.techStack.join(", ")}
Problem Statement: ${projectData.problemStatement}
Expected Outcome: ${projectData.expectedOutcome}

Please provide:
1. Strengths (list 3-5 points)
2. Weaknesses (list 3-5 points)  
3. Suggestions for improvement (list 3-5 points)
4. Complexity level (low/medium/high/very_high)
5. Innovation score (1-10)

Format your response as JSON with the following structure:
{
  "strengths": ["strength1", "strength2", ...],
  "weaknesses": ["weakness1", "weakness2", ...],
  "suggestions": ["suggestion1", "suggestion2", ...],
  "complexityLevel": "medium",
  "innovationScore": 7,
  "reviewText": "Overall detailed review..."
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama3-8b-8192",
      temperature: 0.3,
      max_tokens: 1500
    });

    const response = JSON.parse(completion.choices[0].message.content);
    const processingTime = Date.now() - startTime;

    return {
      ...response,
      processingTime
    };
  } catch (error) {
    console.error("AI Review Error:", error);
    throw new Error("Failed to generate AI review");
  }
};

// Plagiarism Detection
export const checkPlagiarism = async (projectText, projectId) => {
  if (!hf) {
    // Return mock data when HuggingFace API is not available
    return {
      plagiarismScore: 15,
      plagiarismDetails: {
        similarProjects: [],
        riskLevel: "low"
      }
    };
  }

  try {
    // Get embeddings for the current project
    const currentEmbedding = await hf.featureExtraction({
      model: "sentence-transformers/all-MiniLM-L6-v2",
      inputs: projectText
    });

    // Get all other projects for comparison
    const otherProjects = await Project.find({ 
      _id: { $ne: projectId },
      status: { $in: ["approved", "completed"] }
    }).select("title description problemStatement expectedOutcome");

    const similarities = [];
    
    for (const project of otherProjects) {
      const compareText = `${project.title} ${project.description} ${project.problemStatement} ${project.expectedOutcome}`;
      
      const compareEmbedding = await hf.featureExtraction({
        model: "sentence-transformers/all-MiniLM-L6-v2",
        inputs: compareText
      });

      // Calculate cosine similarity
      const similarity = cosineSimilarity(currentEmbedding, compareEmbedding);
      
      if (similarity > 0.3) { // Threshold for potential plagiarism
        similarities.push({
          projectId: project._id,
          similarity: Math.round(similarity * 100),
          matchedText: findMatchingText(projectText, compareText)
        });
      }
    }

    // Sort by similarity score
    similarities.sort((a, b) => b.similarity - a.similarity);

    const maxSimilarity = similarities.length > 0 ? similarities[0].similarity : 0;
    let riskLevel = "low";
    
    if (maxSimilarity > 70) riskLevel = "high";
    else if (maxSimilarity > 50) riskLevel = "medium";

    return {
      plagiarismScore: maxSimilarity,
      plagiarismDetails: {
        similarProjects: similarities.slice(0, 5), // Top 5 similar projects
        riskLevel
      }
    };
  } catch (error) {
    console.error("Plagiarism Check Error:", error);
    return {
      plagiarismScore: 0,
      plagiarismDetails: {
        similarProjects: [],
        riskLevel: "low"
      }
    };
  }
};

// Supervisor Recommendation
export const recommendSupervisors = async (techStack) => {
  try {
    const teachers = await User.find({ 
      role: "Teacher",
      expertise: { $exists: true, $ne: [] }
    }).select("name email expertise assignedStudents maxStudents");

    const recommendations = [];

    for (const teacher of teachers) {
      // Check if teacher has capacity
      if (teacher.assignedStudents.length >= teacher.maxStudents) {
        continue;
      }

      // Calculate match score based on expertise overlap
      const matchScore = calculateExpertiseMatch(techStack, teacher.expertise);
      
      if (matchScore > 0.2) { // Minimum threshold
        recommendations.push({
          teacherId: teacher._id,
          matchScore: Math.round(matchScore * 100),
          reasons: getMatchReasons(techStack, teacher.expertise)
        });
      }
    }

    // Sort by match score
    recommendations.sort((a, b) => b.matchScore - a.matchScore);

    return recommendations.slice(0, 5); // Top 5 recommendations
  } catch (error) {
    console.error("Supervisor Recommendation Error:", error);
    return [];
  }
};

// Generate AI Feedback
export const generateFeedback = async (reportText, projectTitle) => {
  const prompt = `Generate feedback for this project progress report:

Project: ${projectTitle}
Progress Report: ${reportText}

Please provide:
1. Strengths in the current progress
2. Areas that need improvement
3. Specific suggestions for next steps
4. Overall assessment

Format as JSON:
{
  "strengths": ["strength1", "strength2", ...],
  "improvements": ["improvement1", "improvement2", ...],
  "suggestions": ["suggestion1", "suggestion2", ...],
  "assessment": "overall assessment text"
}`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama3-8b-8192",
      temperature: 0.3,
      max_tokens: 1000
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (error) {
    console.error("AI Feedback Error:", error);
    throw new Error("Failed to generate AI feedback");
  }
};

// Progress Prediction
export const predictProgress = async (projectData, milestones, submissions) => {
  try {
    // Simple ML model for progress prediction
    const factors = [];
    
    // Factor 1: Milestone completion rate
    const completedMilestones = milestones.filter(m => m.status === "completed").length;
    const milestoneCompletionRate = milestones.length > 0 ? completedMilestones / milestones.length : 0;
    factors.push({
      factor: "Milestone Completion",
      impact: milestoneCompletionRate > 0.7 ? "positive" : milestoneCompletionRate > 0.4 ? "neutral" : "negative",
      weight: 0.4
    });

    // Factor 2: Submission frequency
    const submissionFrequency = submissions.length / Math.max(1, getDaysSinceStart(projectData.createdAt));
    factors.push({
      factor: "Submission Frequency",
      impact: submissionFrequency > 0.1 ? "positive" : submissionFrequency > 0.05 ? "neutral" : "negative",
      weight: 0.3
    });

    // Factor 3: Project complexity vs time remaining
    const complexityWeight = projectData.aiReview?.complexityLevel === "high" ? 0.8 : 
                           projectData.aiReview?.complexityLevel === "medium" ? 0.6 : 0.4;
    factors.push({
      factor: "Project Complexity",
      impact: complexityWeight < 0.6 ? "positive" : complexityWeight < 0.8 ? "neutral" : "negative",
      weight: 0.3
    });

    // Calculate completion probability
    let completionProbability = 50; // Base probability
    
    factors.forEach(factor => {
      if (factor.impact === "positive") {
        completionProbability += factor.weight * 30;
      } else if (factor.impact === "negative") {
        completionProbability -= factor.weight * 30;
      }
    });

    completionProbability = Math.max(10, Math.min(95, completionProbability));

    // Determine risk level
    let riskLevel = "low";
    if (completionProbability < 40) riskLevel = "high";
    else if (completionProbability < 70) riskLevel = "medium";

    // Estimate completion date
    const estimatedCompletionDate = new Date();
    estimatedCompletionDate.setDate(estimatedCompletionDate.getDate() + 
      Math.round((100 - completionProbability) * 2)); // Rough estimation

    return {
      completionProbability: Math.round(completionProbability),
      riskLevel,
      estimatedCompletionDate,
      factors
    };
  } catch (error) {
    console.error("Progress Prediction Error:", error);
    return {
      completionProbability: 50,
      riskLevel: "medium",
      estimatedCompletionDate: new Date(),
      factors: []
    };
  }
};

// Helper functions
function cosineSimilarity(vecA, vecB) {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magnitudeA * magnitudeB);
}

function findMatchingText(text1, text2) {
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);
  
  let maxMatch = "";
  for (let i = 0; i < words1.length - 5; i++) {
    const phrase = words1.slice(i, i + 6).join(" ");
    if (text2.toLowerCase().includes(phrase) && phrase.length > maxMatch.length) {
      maxMatch = phrase;
    }
  }
  
  return maxMatch;
}

function calculateExpertiseMatch(techStack, expertise) {
  const techLower = techStack.map(tech => tech.toLowerCase());
  const expLower = expertise.map(exp => exp.toLowerCase());
  
  let matches = 0;
  techLower.forEach(tech => {
    expLower.forEach(exp => {
      if (tech.includes(exp) || exp.includes(tech) || 
          natural.JaroWinklerDistance(tech, exp) > 0.8) {
        matches++;
      }
    });
  });
  
  return matches / Math.max(techStack.length, expertise.length);
}

function getMatchReasons(techStack, expertise) {
  const reasons = [];
  const techLower = techStack.map(tech => tech.toLowerCase());
  const expLower = expertise.map(exp => exp.toLowerCase());
  
  techLower.forEach(tech => {
    expLower.forEach(exp => {
      if (tech.includes(exp) || exp.includes(tech)) {
        reasons.push(`Expertise in ${exp} matches ${tech}`);
      }
    });
  });
  
  return reasons.slice(0, 3); // Top 3 reasons
}

function getDaysSinceStart(startDate) {
  const now = new Date();
  const start = new Date(startDate);
  return Math.floor((now - start) / (1000 * 60 * 60 * 24));
}