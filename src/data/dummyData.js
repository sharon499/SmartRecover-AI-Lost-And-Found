// Dummy Data & System State for SmartRecover: AI-Based Campus Asset Recovery and Verification System

export const projectDetails = {
  title: "SmartRecover: AI-Based Campus Asset Recovery and Verification System",
  subtitle: "Automated Item Matching & Ownership Verification Platform",
  academicYear: "2025 - 2026",
  department: "Department of Computer Science and Engineering",
  institution: "Engineering & Technology Institute",
  guide: "Dr. A. K. Sharma (Associate Professor)",
  
  problemStatement: 
    "Traditional campus lost-and-found management relies on manual registers and physical notice boards, leading to low recovery rates, delayed item retrieval, fraudulent ownership claims, and lack of automated verification.",

  proposedSolution: 
    "An AI-powered web platform utilizing feature extraction, visual similarity scoring, location-time clustering, and secure USN-based claim verification to automatically pair lost items with found items and prevent unauthorized claims.",

  objectives: [
    {
      id: 1,
      title: "Objective 1: Multi-Attribute Item Reporting",
      description: "Allow students and staff to quickly log lost and found items with images, categorized attributes, date, and geo-location tags."
    },
    {
      id: 2,
      title: "Objective 2: AI Similarity Matching Engine",
      description: "Automatically evaluate similarity percentages between lost and found items using multi-parameter AI feature matching algorithms."
    },
    {
      id: 3,
      title: "Objective 3: Secure Claim Verification System",
      description: "Enable rightful owners to submit identity credentials (USN & Student ID card) and claim verification proof."
    },
    {
      id: 4,
      title: "Objective 4: Centralized Admin Audit Dashboard",
      description: "Provide administrators with comprehensive audit logs, real-time analytics, and controls to approve claims or resolve item cases."
    }
  ],

  technologyUsed: [
    { category: "Frontend Framework", detail: "React.js (Vite)" },
    { category: "Routing & Navigation", detail: "React Router DOM v6" },
    { category: "Styling & Layout", detail: "Custom CSS3 with Flexbox & Grid" },
    { category: "Icons", detail: "Lucide React" },
    { category: "State Management & Persistence", detail: "React Hooks & Browser LocalStorage" },
    { category: "AI Algorithms (Simulated)", detail: "Cosined Similarity Scoring & Token Feature Extraction" }
  ],

  teamMembers: [
    { name: "Rahul Verma", usn: "1Eng21CS084", role: "Frontend Lead & UI Architecture" },
    { name: "Ananya Sen", usn: "1Eng21CS021", role: "AI Matching Logic & Dataset Design" },
    { name: "Vikram R.", usn: "1Eng21CS112", role: "Authentication & Claim Workflow" },
    { name: "Priya Nair", usn: "1Eng21CS075", role: "Admin Analytics & Reporting" }
  ]
};

// Initial User Accounts for Authentication
export const initialUsers = [
  {
    id: "USR-001",
    name: "Rahul Verma",
    usn: "1ENG21CS084",
    email: "rahul.v@student.engg.edu",
    phone: "+91 98765 43210",
    department: "Computer Science",
    password: "password123",
    role: "student",
    dateJoined: "2026-07-01 09:30 AM"
  },
  {
    id: "USR-002",
    name: "Siddharth Mehta",
    usn: "1ENG21ME045",
    email: "siddharth@student.engg.edu",
    phone: "+91 98123 45678",
    department: "Mechanical Engg",
    password: "password123",
    role: "student",
    dateJoined: "2026-07-05 11:15 AM"
  },
  {
    id: "USR-003",
    name: "Kavya Patel",
    usn: "1ENG21CV019",
    email: "kavya@student.engg.edu",
    phone: "+91 97654 32109",
    department: "Civil Engg",
    password: "password123",
    role: "student",
    dateJoined: "2026-07-10 02:45 PM"
  },
  {
    id: "USR-ADMIN",
    name: "Prof. Dr. Admin Incharge",
    usn: "ADM-101",
    email: "admin@campus.engg.edu",
    phone: "+91 99000 11223",
    department: "Campus Security & Administration",
    password: "admin123",
    role: "admin",
    dateJoined: "2026-01-01 08:00 AM"
  }
];

export const initialLostItems = [];

export const initialFoundItems = [];

export const initialAiMatches = [];

export const initialClaims = [];

