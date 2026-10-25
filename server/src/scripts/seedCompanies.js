/**
 * Seed: 30+ Indian companies with interview data
 * Run: node src/scripts/seedCompanies.js
 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Company from '../models/Company.js';
import CompanyRound from '../models/CompanyRound.js';
import logger from '../utils/logger.js';

const COMPANIES = [
  { name: 'Google', industry: 'Tech', website: 'https://careers.google.com', typicalRoles: ['SDE', 'SRE', 'PM', 'Data Scientist'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 40, max: 90, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Assessment', topics: ['DSA', 'Algorithms', 'Problem Solving'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Tech Interview 1', topics: ['DSA', 'Graphs', 'DP'], difficulty: 5, duration: 60 },
    { n: 3, type: 'technical', name: 'Tech Interview 2', topics: ['System Design', 'OS', 'DBMS'], difficulty: 5, duration: 60 },
    { n: 4, type: 'hr', name: 'Googleyness Interview', topics: ['Behavioural', 'Culture Fit'], difficulty: 3, duration: 45 },
  ]},
  { name: 'Microsoft', industry: 'Tech', website: 'https://careers.microsoft.com', typicalRoles: ['SDE', 'PM', 'Data Scientist'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE', 'EE'], noActiveBacklogs: true }, packageRange: { min: 35, max: 75, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Assessment', topics: ['DSA', 'Coding'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'Trees', 'Graphs'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'OOP'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Behavioural', 'Culture Fit'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Amazon', industry: 'Tech', website: 'https://amazon.jobs', typicalRoles: ['SDE', 'SDE II', 'PM'], eligibility: { minCgpa: 6.5, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: true }, packageRange: { min: 25, max: 55, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Assessment', topics: ['DSA', 'Debugging', 'Coding'], difficulty: 3, duration: 105 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'DP', 'Arrays'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'LLD'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'Bar Raiser', topics: ['Leadership Principles', 'Behavioural'], difficulty: 4, duration: 60 },
  ]},
  { name: 'Flipkart', industry: 'E-Commerce', website: 'https://www.flipkartcareers.com', typicalRoles: ['SDE', 'SDE II', 'Data Scientist'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 25, max: 50, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Test', topics: ['DSA', 'Aptitude', 'Coding'], difficulty: 3, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'Trees', 'Graphs'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'DBMS'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'Culture Fit', topics: ['Behavioural'], difficulty: 2, duration: 30 },
  ]},
  { name: 'TCS', industry: 'IT Services', website: 'https://ievolve.tcs.com', typicalRoles: ['System Engineer', 'Business Analyst', 'Data Engineer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Civil'], noActiveBacklogs: false }, packageRange: { min: 3.36, max: 7, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'TCS NQT', topics: ['Quantitative Aptitude', 'Reasoning', 'Verbal', 'Coding'], difficulty: 2, duration: 180 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['C/C++/Java', 'DSA Basics', 'DBMS', 'OS'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Communication', 'Behavioural'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Infosys', industry: 'IT Services', website: 'https://career.infosys.com', typicalRoles: ['Systems Engineer', 'Technology Analyst'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: false }, packageRange: { min: 3.6, max: 8, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Infosys Online Test', topics: ['Aptitude', 'Reasoning', 'English', 'Coding'], difficulty: 2, duration: 120 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['OOPS', 'DBMS', 'OS', 'DSA'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Situational', 'Motivation'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Wipro', industry: 'IT Services', website: 'https://careers.wipro.com', typicalRoles: ['Project Engineer', 'Technical Lead'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Civil'], noActiveBacklogs: false }, packageRange: { min: 3.5, max: 6.5, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'NTAT', topics: ['Quant', 'Verbal', 'Reasoning', 'Written English'], difficulty: 2, duration: 60 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['C', 'OOPS', 'DBMS', 'Networking'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Relocation', 'Goals', 'Culture'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Cognizant', industry: 'IT Services', website: 'https://careers.cognizant.com', typicalRoles: ['Programmer Analyst', 'Associate'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: false }, packageRange: { min: 3.5, max: 7, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'CoCubes Assessment', topics: ['Aptitude', 'Reasoning', 'English', 'Coding'], difficulty: 2, duration: 120 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['OOPS', 'Java/Python', 'DBMS'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Goals', 'Communication'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Accenture', industry: 'Consulting & Tech', website: 'https://www.accenture.com/in-en/careers', typicalRoles: ['Associate Software Engineer', 'Technology Analyst'], eligibility: { minCgpa: 5.5, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Civil', 'Others'], noActiveBacklogs: false }, packageRange: { min: 4, max: 8, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Cognitive & Technical Assessment', topics: ['Aptitude', 'Coding', 'Communication'], difficulty: 2, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['OOPS', 'DBMS', 'Networking', 'Resume Projects'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Situational', 'Motivation', 'Culture Fit'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Capgemini', industry: 'IT Services', website: 'https://www.capgemini.com/in-en/careers/', typicalRoles: ['Analyst', 'Software Engineer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: false }, packageRange: { min: 3.8, max: 7, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Cocubes Online Test', topics: ['Aptitude', 'English', 'Pseudo Code', 'Essay Writing'], difficulty: 2, duration: 105 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['C', 'Java', 'DBMS', 'OS'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Communication', 'Goals'], difficulty: 1, duration: 30 },
  ]},

  // ── Product / Mid-Tier Tech ────────────────────────────────────────────────


  { name: 'Paytm', industry: 'Fintech', website: 'https://paytm.com/careers', typicalRoles: ['SDE', 'SDE-II', 'Data Analyst', 'Product Manager'], eligibility: { minCgpa: 6.5, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 12, max: 30, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Coding Test', topics: ['DSA', 'Algorithms', 'SQL'], difficulty: 3, duration: 90, tips: ['Focus on array and string problems', 'SQL queries are commonly tested'], commonQuestions: ['Find second largest element', 'Write a SQL query to find top N salaries'] },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'OOP', 'System Design Basics'], difficulty: 3, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['Scalability', 'Database Design', 'API Design'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Leadership', 'Problem Solving'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Zomato', industry: 'FoodTech', website: 'https://www.zomato.com/careers', typicalRoles: ['SDE', 'Backend Engineer', 'Data Scientist', 'ML Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE', 'Mech'], noActiveBacklogs: true }, packageRange: { min: 15, max: 35, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'coding', name: 'HackerEarth / Codility Test', topics: ['DSA', 'Greedy', 'DP', 'Graphs'], difficulty: 4, duration: 90, tips: ['Practice competitive programming problems', 'Focus on time complexity optimisation'] },
    { n: 2, type: 'technical', name: 'Technical Interview 1', topics: ['DSA', 'Trees', 'DP', 'Graph Traversal'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Interview 2', topics: ['System Design', 'LLD', 'Distributed Systems'], difficulty: 5, duration: 60 },
    { n: 4, type: 'hr', name: 'Culture Fit Round', topics: ['Values', 'Behavioural'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Swiggy', industry: 'FoodTech', website: 'https://careers.swiggy.com', typicalRoles: ['SDE', 'Backend Engineer', 'Data Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 14, max: 32, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'coding', name: 'Coding Assessment', topics: ['DSA', 'Problem Solving'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'OOP', 'Concurrency'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'HLD', 'Microservices'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Motivation', 'Culture Fit'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Ola', industry: 'Mobility Tech', website: 'https://olaelectric.com/careers', typicalRoles: ['SDE', 'Software Engineer', 'Data Analyst'], eligibility: { minCgpa: 6.5, branches: ['CSE', 'IT', 'ECE', 'EE'], noActiveBacklogs: true }, packageRange: { min: 12, max: 28, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Online Test', topics: ['DSA', 'Algorithms', 'Aptitude'], difficulty: 3, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['DSA', 'System Design', 'OOP'], difficulty: 3, duration: 60 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Communication', 'Goals'], difficulty: 2, duration: 30 },
  ]},
  { name: 'PhonePe', industry: 'Fintech', website: 'https://www.phonepe.com/careers', typicalRoles: ['SDE', 'SDE-II', 'Data Scientist'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 18, max: 40, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'coding', name: 'Coding Round', topics: ['DSA', 'Algorithms'], difficulty: 4, duration: 90, tips: ['Study binary search variations', 'Practice graph BFS/DFS thoroughly'] },
    { n: 2, type: 'technical', name: 'Tech Interview 1', topics: ['DSA', 'OOP', 'Core CS'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Tech Interview 2', topics: ['System Design', 'Payment Systems', 'Scalability'], difficulty: 5, duration: 60, commonQuestions: ['Design UPI payment system', 'How would you handle 100M transactions/day?'] },
    { n: 4, type: 'hr', name: 'HR Discussion', topics: ['Leadership', 'Problem Solving'], difficulty: 2, duration: 30 },
  ]},
  { name: 'CRED', industry: 'Fintech', website: 'https://careers.cred.club', typicalRoles: ['SDE', 'Backend Engineer', 'Platform Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 20, max: 45, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Take-Home Assignment', topics: ['System Design', 'API Building', 'Clean Code'], difficulty: 4, duration: 180, tips: ['Focus on code quality and design patterns', 'Write unit tests'] },
    { n: 2, type: 'technical', name: 'Technical Deep Dive', topics: ['Architecture', 'DSA', 'Code Review'], difficulty: 5, duration: 90 },
    { n: 3, type: 'hr', name: 'Culture Round', topics: ['Values', 'Passion'], difficulty: 3, duration: 45 },
  ]},
  { name: 'Razorpay', industry: 'Fintech', website: 'https://razorpay.com/jobs', typicalRoles: ['SDE', 'Backend Engineer', 'Platform Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 18, max: 40, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'coding', name: 'Online Assessment', topics: ['DSA', 'System Programming'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'OOP', 'Core CS'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'Payments', 'HLD'], difficulty: 4, duration: 60, commonQuestions: ['Design a payment gateway', 'Handle payment failure and retry logic'] },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Goals', 'Culture Fit'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Meesho', industry: 'E-Commerce', website: 'https://meesho.io/jobs', typicalRoles: ['SDE', 'SDE-II', 'Data Scientist'], eligibility: { minCgpa: 6.5, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 14, max: 32, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Coding Test', topics: ['DSA', 'Algorithms'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['DSA', 'System Design', 'OOP'], difficulty: 4, duration: 60 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Teamwork', 'Communication'], difficulty: 2, duration: 30 },
  ]},

  // ── IT Services — Tier 2 ──────────────────────────────────────────────────

  { name: 'Tech Mahindra', industry: 'IT Services', website: 'https://careers.techmahindra.com', typicalRoles: ['Software Engineer', 'Associate', 'Network Engineer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Civil'], noActiveBacklogs: false }, packageRange: { min: 3.25, max: 6.5, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Aptitude Test', topics: ['Quantitative', 'Verbal', 'Reasoning'], difficulty: 2, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['C/C++/Java', 'DBMS', 'OS', 'Networking'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Relocation', 'Goals', 'Communication'], difficulty: 1, duration: 30 },
  ]},
  { name: 'HCL Technologies', industry: 'IT Services', website: 'https://www.hcltech.com/careers', typicalRoles: ['Software Engineer', 'Systems Engineer', 'Associate'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: false }, packageRange: { min: 3.5, max: 7, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'HCL Online Test', topics: ['Aptitude', 'Reasoning', 'Technical MCQ'], difficulty: 2, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['C', 'Java', 'DBMS', 'OS Basics'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Communication', 'Motivation'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Mphasis', industry: 'IT Services', website: 'https://careers.mphasis.com', typicalRoles: ['Software Engineer', 'Analyst'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE'], noActiveBacklogs: false }, packageRange: { min: 3.5, max: 6.5, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Assessment', topics: ['Aptitude', 'English', 'Technical'], difficulty: 2, duration: 60 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['OOPS', 'DBMS', 'Core Java'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Motivation', 'Flexibility'], difficulty: 1, duration: 30 },
  ]},
  { name: 'LTIMindtree', industry: 'IT Services', website: 'https://www.ltimindtree.com/careers', typicalRoles: ['Software Engineer', 'Analyst', 'QA Engineer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech'], noActiveBacklogs: false }, packageRange: { min: 4, max: 8, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'MindTree Online Test', topics: ['Aptitude', 'Logical Reasoning', 'Technical MCQ', 'Coding'], difficulty: 2, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['OOP', 'DBMS', 'Java/Python', 'DSA Basics'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Interview', topics: ['Communication', 'Goals'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Persistent Systems', industry: 'IT Services', website: 'https://www.persistent.com/careers', typicalRoles: ['Software Engineer', 'Technology Associate'], eligibility: { minCgpa: 6.5, branches: ['CSE', 'IT', 'ECE', 'EE'], noActiveBacklogs: true }, packageRange: { min: 5, max: 10, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Persistent Online Test', topics: ['Aptitude', 'Reasoning', 'Coding', 'Technical MCQ'], difficulty: 3, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview 1', topics: ['OOP', 'DBMS', 'Core Java/Python', 'DSA'], difficulty: 3, duration: 45 },
    { n: 3, type: 'technical', name: 'Technical Interview 2', topics: ['Resume Projects', 'Problem Solving'], difficulty: 3, duration: 45 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Communication', 'Expectations'], difficulty: 1, duration: 30 },
  ]},

  // ── Consulting & Analytics ──────────────────────────────────────────────────

  { name: 'Deloitte', industry: 'Consulting & Tech', website: 'https://jobs2.deloitte.com/in/en', typicalRoles: ['Analyst', 'Technology Consultant', 'Business Analyst'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Civil', 'Others'], noActiveBacklogs: false }, packageRange: { min: 5, max: 10, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Deloitte Online Test', topics: ['Aptitude', 'Logical Reasoning', 'Verbal Ability', 'Technical MCQ'], difficulty: 2, duration: 90 },
    { n: 2, type: 'group_discussion', name: 'Group Discussion', topics: ['Current Affairs', 'Technology', 'Business'], difficulty: 3, duration: 30 },
    { n: 3, type: 'technical', name: 'Technical Interview', topics: ['DBMS', 'OOPS', 'Core CS', 'Resume Projects'], difficulty: 2, duration: 45 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Communication', 'Client Handling', 'Goals'], difficulty: 2, duration: 30 },
  ]},
  { name: 'EY (Ernst & Young)', industry: 'Consulting & Tech', website: 'https://careers.ey.com', typicalRoles: ['Analyst', 'Technology Consultant', 'Risk Advisory'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Others'], noActiveBacklogs: false }, packageRange: { min: 5, max: 9, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'EY Aptitude Test', topics: ['Aptitude', 'Logical', 'Verbal', 'Situational Judgment'], difficulty: 2, duration: 60 },
    { n: 2, type: 'technical', name: 'Technical / Domain Interview', topics: ['Domain Knowledge', 'Core CS', 'Projects'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Communication', 'Values', 'Goals'], difficulty: 1, duration: 30 },
  ]},
  { name: 'PWC India', industry: 'Consulting & Tech', website: 'https://www.pwc.in/careers.html', typicalRoles: ['Technology Analyst', 'Business Analyst', 'Consultant'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Others'], noActiveBacklogs: false }, packageRange: { min: 5, max: 10, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'aptitude', name: 'Online Assessment', topics: ['Aptitude', 'Reasoning', 'Situational Judgment'], difficulty: 2, duration: 60 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['Domain Knowledge', 'Core CS', 'Data Analysis'], difficulty: 2, duration: 45 },
    { n: 3, type: 'hr', name: 'Partner Interview', topics: ['Leadership', 'Client Focus'], difficulty: 2, duration: 45 },
  ]},

  // ── Product Startups ────────────────────────────────────────────────────────

  { name: 'Freshworks', industry: 'SaaS', website: 'https://careers.freshworks.com', typicalRoles: ['SDE', 'SDE-II', 'Product Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 12, max: 25, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'coding', name: 'HackerRank Test', topics: ['DSA', 'Algorithms', 'Debugging'], difficulty: 3, duration: 90, tips: ['Practice easy-medium LeetCode', 'Debugging questions are important'] },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'OOP', 'Core CS'], difficulty: 3, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'Web Technologies'], difficulty: 3, duration: 60 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Communication', 'Values'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Zoho', industry: 'SaaS', website: 'https://careers.zohocorp.com', typicalRoles: ['Software Developer', 'Technical Support', 'UI Developer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE'], noActiveBacklogs: false }, packageRange: { min: 5, max: 12, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Zoho Programming Round', topics: ['Logic', 'Programming in C/Java', 'Algorithms'], difficulty: 3, duration: 90, tips: ['Focus on logic and pattern thinking', 'Programming from scratch — no IDE'] },
    { n: 2, type: 'technical', name: 'Advanced Programming', topics: ['OOP', 'Data Structures', 'Problem Solving'], difficulty: 3, duration: 90 },
    { n: 3, type: 'technical', name: 'Technical Interview', topics: ['Resume Projects', 'Web/Database Concepts'], difficulty: 2, duration: 45 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Communication', 'Goals', 'Relocation'], difficulty: 1, duration: 30 },
  ]},
  { name: 'Josh Technology Group', industry: 'Product', website: 'https://joshtechnologygroup.com/careers', typicalRoles: ['SDE', 'Backend Developer', 'QA Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 8, max: 18, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Online Coding Test', topics: ['DSA', 'Problem Solving'], difficulty: 3, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview', topics: ['DSA', 'DBMS', 'OOP', 'Projects'], difficulty: 3, duration: 60 },
    { n: 3, type: 'hr', name: 'HR Round', topics: ['Communication', 'Expectations'], difficulty: 2, duration: 30 },
  ]},
  { name: 'InMobi', industry: 'AdTech', website: 'https://www.inmobi.com/company/careers', typicalRoles: ['SDE', 'Data Engineer', 'ML Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 16, max: 35, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Coding Assessment', topics: ['DSA', 'Graphs', 'DP'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Interview 1', topics: ['DSA', 'Core CS', 'Projects'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Interview 2', topics: ['System Design', 'Distributed Systems'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'HR Round', topics: ['Culture Fit', 'Leadership'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Sprinklr', industry: 'SaaS / CX', website: 'https://www.sprinklr.com/careers', typicalRoles: ['SDE', 'SDE-II', 'Product Engineer'], eligibility: { minCgpa: 7.0, branches: ['CSE', 'IT', 'ECE'], noActiveBacklogs: true }, packageRange: { min: 18, max: 40, currency: 'LPA' }, confidence: 'medium', rounds: [
    { n: 1, type: 'coding', name: 'Online Test', topics: ['DSA', 'Algorithms', 'Competitive Programming'], difficulty: 4, duration: 90 },
    { n: 2, type: 'technical', name: 'Technical Round 1', topics: ['DSA', 'OOP', 'Core CS'], difficulty: 4, duration: 60 },
    { n: 3, type: 'technical', name: 'Technical Round 2', topics: ['System Design', 'Architecture'], difficulty: 4, duration: 60 },
    { n: 4, type: 'hr', name: 'Culture Round', topics: ['Motivation', 'Values'], difficulty: 2, duration: 30 },
  ]},
  { name: 'Publicis Sapient', industry: 'Digital Transformation', website: 'https://careers.publicissapient.com', typicalRoles: ['Associate Technology L1', 'Business Analyst', 'UX Designer'], eligibility: { minCgpa: 6.0, branches: ['CSE', 'IT', 'ECE', 'EE', 'Mech', 'Others'], noActiveBacklogs: false }, packageRange: { min: 4.5, max: 9, currency: 'LPA' }, confidence: 'high', rounds: [
    { n: 1, type: 'aptitude', name: 'Aptitude + Technical Test', topics: ['Aptitude', 'Reasoning', 'Technical MCQ', 'Essay'], difficulty: 2, duration: 90 },
    { n: 2, type: 'group_discussion', name: 'Group Discussion', topics: ['Technology Trends', 'Case Study'], difficulty: 2, duration: 30 },
    { n: 3, type: 'technical', name: 'Technical Interview', topics: ['OOP', 'DBMS', 'Web Technologies', 'Projects'], difficulty: 2, duration: 45 },
    { n: 4, type: 'hr', name: 'HR Interview', topics: ['Communication', 'Agile', 'Client Work'], difficulty: 1, duration: 30 },
  ]},
];


async function main() {
  await connectDB();

  let companiesInserted = 0, roundsInserted = 0;

  for (const companyData of COMPANIES) {
    const { rounds, ...data } = companyData;
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    // Upsert company
    const company = await Company.findOneAndUpdate(
      { name: data.name },
      { $setOnInsert: { ...data, slug, isVerified: true, source: 'seed', confidence: 'high' } },
      { upsert: true, new: true },
    );

    // Delete old rounds and re-seed
    await CompanyRound.deleteMany({ companyId: company._id });
    for (const r of rounds) {
      await CompanyRound.create({
        companyId: company._id,
        roundNumber: r.n,
        roundType: r.type,
        name: r.name,
        topics: r.topics,
        difficulty: r.difficulty,
        duration: r.duration,
        source: 'seed',
        confidence: 'high',
        isVerified: true,
      });
      roundsInserted++;
    }
    companiesInserted++;
  }

  logger.info({ companiesInserted, roundsInserted }, `✅ Companies seeded`);
  await mongoose.disconnect();
}

main().catch((err) => {
  logger.error(err, 'Company seed failed');
  process.exit(1);
});
