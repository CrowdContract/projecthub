import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from './models/user.js';
import Project from './models/project.js';
import Request from './models/request.js';
import File from './models/file.js';
import AIReview from './models/aiReview.js';
import { config } from 'dotenv';

config({ path: './server/.env' });

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    await User.deleteMany({});
    await Project.deleteMany({});
    await Request.deleteMany({});
    await File.deleteMany({});
    await AIReview.deleteMany({});
    
    console.log('Cleared existing data');

    const hashedPassword = await bcrypt.hash('password123', 12);
    
    // Create Users
    const users = await User.create([
      // Admin
      {
        name: 'Admin User',
        email: 'admin@test.com',
        password: hashedPassword,
        role: 'Admin',
        department: 'Administration'
      },
      // Teachers
      {
        name: 'Dr. Sarah Johnson',
        email: 'teacher@test.com',
        password: hashedPassword,
        role: 'Teacher',
        department: 'Computer Science',
        expertise: ['Machine Learning', 'AI', 'Data Science', 'Python'],
        maxStudents: 10,
        assignedStudents: []
      },
      {
        name: 'Prof. Michael Chen',
        email: 'michael.chen@teacher.edu',
        password: hashedPassword,
        role: 'Teacher',
        department: 'Computer Science',
        expertise: ['Web Development', 'React', 'Node.js', 'Full Stack'],
        maxStudents: 8,
        assignedStudents: []
      },
      {
        name: 'Dr. Emily Rodriguez',
        email: 'emily.rodriguez@teacher.edu',
        password: hashedPassword,
        role: 'Teacher',
        department: 'Information Technology',
        expertise: ['Mobile Development', 'Flutter', 'React Native', 'iOS'],
        maxStudents: 12,
        assignedStudents: []
      },
      {
        name: 'Prof. David Kumar',
        email: 'david.kumar@teacher.edu',
        password: hashedPassword,
        role: 'Teacher',
        department: 'Computer Science',
        expertise: ['Blockchain', 'Cybersecurity', 'Cloud Computing', 'DevOps'],
        maxStudents: 10,
        assignedStudents: []
      },
      // Students
      {
        name: 'Alice Johnson',
        email: 'student@test.com',
        password: hashedPassword,
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Bob Smith',
        email: 'bob.smith@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Carol Davis',
        email: 'carol.davis@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Information Technology'
      },
      {
        name: 'David Wilson',
        email: 'david.wilson@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Emma Brown',
        email: 'emma.brown@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Information Technology'
      },
      {
        name: 'Frank Martinez',
        email: 'frank.martinez@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Grace Lee',
        email: 'grace.lee@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Henry Taylor',
        email: 'henry.taylor@student.edu',
        password: hashedPassword,
        role: 'Student',
        department: 'Information Technology'
      }
    ]);

    console.log(`Created ${users.length} users`);

    const [admin, teacher1, teacher2, teacher3, teacher4, student1, student2, student3, student4, student5, student6, student7, student8] = users;

    // Create Projects
    const projects = await Project.create([
      {
        title: 'AI-Powered Healthcare Diagnosis System',
        description: 'A machine learning system that assists doctors in diagnosing diseases using medical imaging and patient data. The system uses deep learning models to analyze X-rays, MRIs, and CT scans.',
        techStack: ['Python', 'TensorFlow', 'Flask', 'React', 'MongoDB'],
        problemStatement: 'Medical diagnosis is time-consuming and prone to human error. There is a need for an AI assistant that can provide quick preliminary analysis.',
        expectedOutcome: 'A web application that can analyze medical images with 90% accuracy and provide diagnostic suggestions to healthcare professionals.',
        githubRepo: 'https://github.com/alice-johnson/healthcare-ai',
        liveDemo: 'https://healthcare-ai-demo.vercel.app',
        documentation: 'https://healthcare-ai-docs.netlify.app',
        studentId: student1._id,
        supervisorId: teacher1._id,
        status: 'in_progress',
        milestones: [
          {
            title: 'Data Collection and Preprocessing',
            description: 'Gather medical imaging dataset and preprocess for training',
            dueDate: new Date('2026-04-15'),
            status: 'completed',
            completedDate: new Date('2026-04-10')
          },
          {
            title: 'Model Training',
            description: 'Train CNN models on the dataset',
            dueDate: new Date('2026-05-15'),
            status: 'in_progress'
          },
          {
            title: 'Web Interface Development',
            description: 'Build React frontend and Flask backend',
            dueDate: new Date('2026-06-15'),
            status: 'pending'
          }
        ],
        feedback: [
          {
            author: teacher1._id,
            content: 'Excellent progress on data preprocessing. Make sure to validate your model with diverse datasets.',
            date: new Date('2026-04-12'),
            type: 'teacher'
          }
        ]
      },
      {
        title: 'E-Commerce Platform with Real-time Analytics',
        description: 'A full-stack e-commerce platform with real-time sales analytics, inventory management, and customer behavior tracking.',
        techStack: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Redis', 'Socket.io'],
        problemStatement: 'Small businesses lack affordable e-commerce solutions with real-time analytics capabilities.',
        expectedOutcome: 'A scalable e-commerce platform with dashboard showing real-time sales metrics and customer insights.',
        githubRepo: 'https://github.com/bob-smith/ecommerce-platform',
        liveDemo: 'https://ecommerce-demo.herokuapp.com',
        studentId: student2._id,
        supervisorId: teacher2._id,
        status: 'approved',
        milestones: [
          {
            title: 'Database Design',
            description: 'Design and implement database schema',
            dueDate: new Date('2026-04-20'),
            status: 'completed',
            completedDate: new Date('2026-04-18')
          },
          {
            title: 'Backend API Development',
            description: 'Create RESTful APIs for all features',
            dueDate: new Date('2026-05-20'),
            status: 'in_progress'
          }
        ],
        feedback: [
          {
            author: teacher2._id,
            content: 'Great database design! Consider adding indexes for better query performance.',
            date: new Date('2026-04-19'),
            type: 'teacher'
          }
        ]
      },
      {
        title: 'Mobile Fitness Tracking App',
        description: 'A cross-platform mobile app for tracking workouts, nutrition, and health metrics with social features.',
        techStack: ['React Native', 'Firebase', 'Node.js', 'MongoDB'],
        problemStatement: 'Existing fitness apps lack social motivation features and personalized workout recommendations.',
        expectedOutcome: 'A mobile app with AI-powered workout suggestions and social challenges to keep users motivated.',
        studentId: student3._id,
        supervisorId: teacher3._id,
        status: 'in_progress',
        milestones: [
          {
            title: 'UI/UX Design',
            description: 'Create mockups and user flow diagrams',
            dueDate: new Date('2026-04-10'),
            status: 'completed',
            completedDate: new Date('2026-04-08')
          },
          {
            title: 'Core Features Implementation',
            description: 'Implement workout tracking and nutrition logging',
            dueDate: new Date('2026-05-10'),
            status: 'in_progress'
          }
        ]
      },
      {
        title: 'Blockchain-based Supply Chain Management',
        description: 'A decentralized supply chain tracking system using blockchain technology to ensure transparency and prevent fraud.',
        techStack: ['Ethereum', 'Solidity', 'Web3.js', 'React', 'Node.js'],
        problemStatement: 'Supply chains lack transparency, making it difficult to verify product authenticity and track origins.',
        expectedOutcome: 'A blockchain platform where every step of the supply chain is recorded immutably.',
        githubRepo: 'https://github.com/david-wilson/blockchain-supply-chain',
        documentation: 'https://blockchain-supply-docs.gitbook.io',
        studentId: student4._id,
        supervisorId: teacher4._id,
        status: 'approved',
        milestones: [
          {
            title: 'Smart Contract Development',
            description: 'Write and test Solidity smart contracts',
            dueDate: new Date('2026-05-01'),
            status: 'in_progress'
          }
        ]
      },
      {
        title: 'Smart Home Automation System',
        description: 'An IoT-based home automation system with voice control and mobile app integration.',
        techStack: ['Arduino', 'Raspberry Pi', 'Python', 'Flutter', 'MQTT'],
        problemStatement: 'Home automation systems are expensive and not customizable for individual needs.',
        expectedOutcome: 'An affordable DIY smart home system with voice commands and remote control via mobile app.',
        studentId: student5._id,
        status: 'pending',
        milestones: []
      },
      {
        title: 'Online Learning Platform with Gamification',
        description: 'An educational platform that uses gamification techniques to make learning more engaging.',
        techStack: ['Vue.js', 'Django', 'PostgreSQL', 'WebRTC'],
        problemStatement: 'Online learning platforms have low engagement rates and high dropout rates.',
        expectedOutcome: 'A platform with badges, leaderboards, and interactive challenges to boost student engagement.',
        studentId: student6._id,
        supervisorId: teacher2._id, // Assigned when request was accepted
        status: 'approved', // Auto-approved when request was accepted
        milestones: []
      },
      {
        title: 'AI Chatbot for Mental Health Support',
        description: 'A conversational AI chatbot that provides mental health support and resources.',
        techStack: ['Python', 'NLP', 'Transformers', 'React', 'FastAPI'],
        problemStatement: 'Mental health support is not easily accessible, and many people hesitate to seek help.',
        expectedOutcome: 'An empathetic chatbot that can provide initial support and direct users to professional help.',
        studentId: student7._id,
        supervisorId: teacher1._id,
        status: 'in_progress',
        milestones: [
          {
            title: 'NLP Model Training',
            description: 'Train conversational model on mental health datasets',
            dueDate: new Date('2026-05-05'),
            status: 'in_progress'
          }
        ]
      },
      {
        title: 'Augmented Reality Museum Guide',
        description: 'An AR mobile app that enhances museum visits with interactive 3D models and historical information.',
        techStack: ['Unity', 'ARCore', 'ARKit', 'C#', 'Firebase'],
        problemStatement: 'Museum exhibits lack interactive elements, making them less engaging for younger audiences.',
        expectedOutcome: 'An AR app that brings exhibits to life with 3D animations and interactive storytelling.',
        studentId: student8._id,
        supervisorId: teacher3._id,
        status: 'approved',
        milestones: [
          {
            title: '3D Model Creation',
            description: 'Create 3D models of museum artifacts',
            dueDate: new Date('2026-04-25'),
            status: 'completed',
            completedDate: new Date('2026-04-22')
          }
        ]
      }
    ]);

    console.log(`Created ${projects.length} projects`);

    // Update users with project assignments
    await User.findByIdAndUpdate(student1._id, { 
      project: projects[0]._id, 
      supervisor: teacher1._id 
    });
    await User.findByIdAndUpdate(student2._id, { 
      project: projects[1]._id, 
      supervisor: teacher2._id 
    });
    await User.findByIdAndUpdate(student3._id, { 
      project: projects[2]._id, 
      supervisor: teacher3._id 
    });
    await User.findByIdAndUpdate(student4._id, { 
      project: projects[3]._id, 
      supervisor: teacher4._id 
    });
    await User.findByIdAndUpdate(student5._id, { project: projects[4]._id });
    await User.findByIdAndUpdate(student6._id, { 
      project: projects[5]._id, 
      supervisor: teacher2._id // Assigned when request was accepted
    });
    await User.findByIdAndUpdate(student6._id, { project: projects[5]._id });
    await User.findByIdAndUpdate(student7._id, { 
      project: projects[6]._id, 
      supervisor: teacher1._id 
    });
    await User.findByIdAndUpdate(student8._id, { 
      project: projects[7]._id, 
      supervisor: teacher3._id 
    });

    // Update teachers with assigned students
    await User.findByIdAndUpdate(teacher1._id, { 
      assignedStudents: [student1._id, student7._id] 
    });
    await User.findByIdAndUpdate(teacher2._id, { 
      assignedStudents: [student2._id, student6._id] // Added student6 (Frank)
    });
    await User.findByIdAndUpdate(teacher3._id, { 
      assignedStudents: [student3._id, student8._id] 
    });
    await User.findByIdAndUpdate(teacher4._id, { 
      assignedStudents: [student4._id] 
    });

    // Create AI Reviews
    const aiReviews = await AIReview.create([
      {
        projectId: projects[0]._id,
        reviewText: 'This project demonstrates strong technical merit with a clear focus on healthcare innovation. The use of deep learning for medical imaging is highly relevant and impactful.',
        strengths: [
          'Addresses a real-world problem in healthcare',
          'Uses state-of-the-art deep learning techniques',
          'Clear technical stack and implementation plan',
          'High social impact potential'
        ],
        weaknesses: [
          'May require extensive medical dataset which could be difficult to obtain',
          'Regulatory compliance for medical software not addressed',
          'Privacy concerns with patient data need more attention'
        ],
        suggestions: [
          'Consider partnering with a medical institution for data access',
          'Research HIPAA compliance requirements',
          'Add data anonymization techniques to the proposal',
          'Include validation with medical professionals in the timeline'
        ],
        complexityLevel: 'very_high',
        innovationScore: 9,
        plagiarismScore: 5,
        plagiarismDetails: {
          similarProjects: [],
          riskLevel: 'low'
        },
        progressPrediction: {
          completionProbability: 75,
          riskLevel: 'medium',
          estimatedCompletionDate: new Date('2026-07-15'),
          factors: [
            { factor: 'Technical Complexity', impact: 'High', weight: 0.4 },
            { factor: 'Data Availability', impact: 'Medium', weight: 0.3 },
            { factor: 'Student Capability', impact: 'High', weight: 0.3 }
          ]
        },
        recommendedSupervisors: [
          {
            teacherId: teacher1._id,
            matchScore: 95,
            reasons: ['Expert in Machine Learning and AI', 'Experience with healthcare projects']
          }
        ],
        aiModel: 'groq-llama3',
        processingTime: 2500
      },
      {
        projectId: projects[1]._id,
        reviewText: 'Solid full-stack project with practical business applications. The real-time analytics component adds significant value.',
        strengths: [
          'Comprehensive tech stack covering modern web development',
          'Real-time features add complexity and value',
          'Clear business use case',
          'Scalability considerations included'
        ],
        weaknesses: [
          'E-commerce is a common project topic',
          'Security considerations need more detail',
          'Payment gateway integration not mentioned'
        ],
        suggestions: [
          'Add unique features to differentiate from existing platforms',
          'Include detailed security measures (authentication, data encryption)',
          'Plan for payment gateway integration (Stripe, PayPal)',
          'Consider adding AI-powered product recommendations'
        ],
        complexityLevel: 'high',
        innovationScore: 7,
        plagiarismScore: 8,
        plagiarismDetails: {
          similarProjects: [],
          riskLevel: 'low'
        },
        progressPrediction: {
          completionProbability: 85,
          riskLevel: 'low',
          estimatedCompletionDate: new Date('2026-06-30'),
          factors: [
            { factor: 'Technical Complexity', impact: 'Medium', weight: 0.3 },
            { factor: 'Well-defined Scope', impact: 'High', weight: 0.4 },
            { factor: 'Available Resources', impact: 'High', weight: 0.3 }
          ]
        },
        recommendedSupervisors: [
          {
            teacherId: teacher2._id,
            matchScore: 92,
            reasons: ['Expert in Web Development and Full Stack', 'Experience with React and Node.js']
          }
        ],
        aiModel: 'groq-llama3',
        processingTime: 2200
      },
      {
        projectId: projects[2]._id,
        reviewText: 'Engaging mobile development project with good focus on user experience and social features.',
        strengths: [
          'Addresses user engagement problem in fitness apps',
          'Cross-platform approach is practical',
          'Social features add innovation',
          'AI-powered recommendations show technical depth'
        ],
        weaknesses: [
          'Fitness tracking is a saturated market',
          'AI recommendation algorithm not detailed',
          'Data privacy for health information needs attention'
        ],
        suggestions: [
          'Define unique value proposition clearly',
          'Detail the AI recommendation algorithm',
          'Include health data privacy compliance (GDPR, HIPAA)',
          'Consider integration with wearable devices'
        ],
        complexityLevel: 'high',
        innovationScore: 7,
        plagiarismScore: 6,
        plagiarismDetails: {
          similarProjects: [],
          riskLevel: 'low'
        },
        progressPrediction: {
          completionProbability: 80,
          riskLevel: 'medium',
          estimatedCompletionDate: new Date('2026-07-01'),
          factors: [
            { factor: 'Mobile Development Complexity', impact: 'Medium', weight: 0.35 },
            { factor: 'AI Integration', impact: 'Medium', weight: 0.35 },
            { factor: 'UI/UX Design', impact: 'Medium', weight: 0.3 }
          ]
        },
        recommendedSupervisors: [
          {
            teacherId: teacher3._id,
            matchScore: 90,
            reasons: ['Expert in Mobile Development', 'Experience with React Native']
          }
        ],
        aiModel: 'groq-llama3',
        processingTime: 2100
      }
    ]);

    console.log(`Created ${aiReviews.length} AI reviews`);

    // Link AI reviews to projects
    await Project.findByIdAndUpdate(projects[0]._id, { aiReview: aiReviews[0]._id });
    await Project.findByIdAndUpdate(projects[1]._id, { aiReview: aiReviews[1]._id });
    await Project.findByIdAndUpdate(projects[2]._id, { aiReview: aiReviews[2]._id });

    // Create Requests
    const requests = await Request.create([
      {
        studentId: student5._id,
        teacherId: teacher1._id,
        projectId: projects[4]._id,
        message: 'I would like you to supervise my Smart Home Automation project. Your expertise in AI would be valuable for the voice control features.',
        status: 'pending'
      },
      {
        studentId: student5._id,
        teacherId: teacher4._id,
        projectId: projects[4]._id,
        message: 'Your expertise in IoT and cloud computing would be perfect for my project. Would you consider supervising?',
        status: 'pending'
      },
      {
        studentId: student6._id,
        teacherId: teacher2._id,
        projectId: projects[5]._id,
        message: 'I need guidance on building the online learning platform. Your web development expertise would be invaluable.',
        status: 'accepted',
        responseMessage: 'I would be happy to supervise your project. The gamification aspect is interesting. Let\'s schedule a meeting to discuss the details.',
        responseDate: new Date('2026-03-10')
      },
      {
        studentId: student6._id,
        teacherId: teacher1._id,
        projectId: projects[5]._id,
        message: 'Would you be interested in supervising my gamified learning platform?',
        status: 'rejected',
        responseMessage: 'Unfortunately, I have reached my maximum student capacity. I recommend Prof. Chen for web development projects.',
        responseDate: new Date('2026-03-09')
      }
    ]);

    console.log(`Created ${requests.length} requests`);

    // Create Files
    const files = await File.create([
      {
        filename: 'healthcare_proposal_v1.pdf',
        originalName: 'AI Healthcare Diagnosis Proposal.pdf',
        path: '/uploads/projects/healthcare_proposal_v1.pdf',
        size: 2048576,
        mimetype: 'application/pdf',
        uploadedBy: student1._id,
        projectId: projects[0]._id,
        type: 'proposal',
        description: 'Initial project proposal with problem statement and methodology',
        isPublic: false,
        downloadCount: 5
      },
      {
        filename: 'progress_report_march.pdf',
        originalName: 'Progress Report - March 2026.pdf',
        path: '/uploads/projects/progress_report_march.pdf',
        size: 1536000,
        mimetype: 'application/pdf',
        uploadedBy: student1._id,
        projectId: projects[0]._id,
        type: 'progress_report',
        description: 'Monthly progress report covering data collection phase',
        isPublic: false,
        downloadCount: 2
      },
      {
        filename: 'ecommerce_proposal.pdf',
        originalName: 'E-Commerce Platform Proposal.pdf',
        path: '/uploads/projects/ecommerce_proposal.pdf',
        size: 1843200,
        mimetype: 'application/pdf',
        uploadedBy: student2._id,
        projectId: projects[1]._id,
        type: 'proposal',
        description: 'Detailed proposal with system architecture and database design',
        isPublic: false,
        downloadCount: 3
      },
      {
        filename: 'fitness_app_mockups.zip',
        originalName: 'UI Mockups and Wireframes.zip',
        path: '/uploads/projects/fitness_app_mockups.zip',
        size: 5242880,
        mimetype: 'application/zip',
        uploadedBy: student3._id,
        projectId: projects[2]._id,
        type: 'other',
        description: 'Complete UI/UX designs and user flow diagrams',
        isPublic: false,
        downloadCount: 1
      },
      {
        filename: 'blockchain_whitepaper.pdf',
        originalName: 'Supply Chain Blockchain Whitepaper.pdf',
        path: '/uploads/projects/blockchain_whitepaper.pdf',
        size: 3145728,
        mimetype: 'application/pdf',
        uploadedBy: student4._id,
        projectId: projects[3]._id,
        type: 'proposal',
        description: 'Technical whitepaper explaining blockchain architecture',
        isPublic: true,
        downloadCount: 12
      },
      {
        filename: 'source_code_v1.zip',
        originalName: 'Healthcare AI Source Code.zip',
        path: '/uploads/projects/source_code_v1.zip',
        size: 10485760,
        mimetype: 'application/zip',
        uploadedBy: student1._id,
        projectId: projects[0]._id,
        type: 'source_code',
        description: 'Complete source code with model training scripts',
        isPublic: false,
        downloadCount: 0
      }
    ]);

    console.log(`Created ${files.length} files`);

    // Link files to projects
    await Project.findByIdAndUpdate(projects[0]._id, {
      proposalFile: {
        filename: files[0].filename,
        path: files[0].path,
        uploadDate: files[0].createdAt
      },
      progressReports: [files[1]._id]
    });

    await Project.findByIdAndUpdate(projects[1]._id, {
      proposalFile: {
        filename: files[2].filename,
        path: files[2].path,
        uploadDate: files[2].createdAt
      }
    });

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - ${users.length} users created`);
    console.log(`   - ${projects.length} projects created`);
    console.log(`   - ${aiReviews.length} AI reviews created`);
    console.log(`   - ${requests.length} requests created`);
    console.log(`   - ${files.length} files created`);
    console.log('\n🔐 Login Credentials:');
    console.log('   Admin: admin@test.com / password123');
    console.log('   Teacher: teacher@test.com / password123');
    console.log('   Student: student@test.com / password123');
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding data:', error);
    process.exit(1);
  }
};

connectDB().then(seedData);
