import mongoose from 'mongoose';
import User from './models/user.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: './server/.env' });

const seedUsers = async () => {
  try {
    // Connect to database with the same dbName as the server
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: "project_management_system"
    });
    console.log('Connected to database: project_management_system');

    // Clear existing users (optional)
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create demo users
    const users = [
      {
        name: 'Demo Student',
        email: 'student@test.com',
        password: 'password123',
        role: 'Student',
        department: 'Computer Science'
      },
      {
        name: 'Demo Teacher',
        email: 'teacher@test.com',
        password: 'password123',
        role: 'Teacher',
        department: 'Computer Science',
        expertise: ['React', 'Node.js', 'Machine Learning']
      },
      {
        name: 'Demo Admin',
        email: 'admin@test.com',
        password: 'password123',
        role: 'Admin',
        department: 'Administration'
      }
    ];

    // Create users
    for (const userData of users) {
      const user = new User(userData);
      await user.save();
      console.log(`Created user: ${user.email}`);
    }

    console.log('Demo users created successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding users:', error);
    process.exit(1);
  }
};

seedUsers();