# Industrial Parts Management System

A comprehensive React-based web application for managing industrial parts within a manufacturing or supply environment. The system provides role-based authentication, parts tracking, supervisor review workflow, and real-time group chat functionality.

## 🚀 Features

### Core Functionality

#### 1. User Authentication & Authorization
- Secure username-password login system
- Role-based access control with 4 user types:
  - **Viewer** (Base User): View parts and participate in chat
  - **Party** (Supplier): Add new parts, view all parts, and chat
  - **Supervisor**: Review and approve/reject parts, add comments
  - **Admin**: Full system access with override capabilities

#### 2. Parts Management System
- Submit and track industrial parts with detailed information:
  - Part Name
  - Part Number
  - Added By (Auto-populated from logged-in user)
  - Timestamp (Auto-generated)
  - Status (Pending / Good / Not Good)
  - Supervisor Comments
- Grid/table view with search and filter capabilities
- Real-time status updates
- Detailed part information modals

#### 3. Supervisor Review System
- Dedicated review panel for supervisors
- Review parts and mark as "Good" or "Not Good"
- Mandatory comments when marking parts as "Not Good"
- Filter parts by status (Pending / Reviewed / All)
- Real-time statistics dashboard

#### 4. Real-Time Group Chat
- Live messaging system for team communication
- Display sender name and timestamp for each message
- Modern chat interface with message bubbles
- Accessible to all logged-in users
- Discussion of parts, issues, quality concerns, etc.

#### 5. Dashboard & Analytics
- Comprehensive overview with statistics
- Recent parts and activity feed
- Quick actions based on user role
- Visual status indicators
- Notification system for part reviews

### Additional Features

- **Search & Filtering**: Search parts by name, number, or supplier with status filters
- **Notifications**: Real-time notifications when parts are reviewed
- **Responsive Design**: Mobile-friendly interface
- **Modern UI**: Clean, professional design with smooth animations
- **Role-Based Navigation**: Dynamic menu based on user permissions
- **Part History**: Track review history and comments
- **Quick Actions**: Fast access to common tasks

## 🛠️ Technology Stack

- **Frontend Framework**: React 19.2.4
- **Routing**: React Router DOM
- **State Management**: React Context API
- **Styling**: Custom CSS with modern design patterns
- **Data Persistence**: LocalStorage (client-side)
- **Build Tool**: React Scripts / Create React App

## 📦 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)

### Setup Instructions

1. **Navigate to the project directory**
   ```bash
   cd c:\Users\kesha\Desktop\yash\parts
   ```

2. **Install dependencies** (Already done)
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   - Navigate to `http://localhost:3000`
   - The app will automatically reload when you make changes

## 👥 Test Accounts

The application comes with pre-configured test accounts:

| Username   | Password    | Role       | Capabilities                                    |
|------------|-------------|------------|-------------------------------------------------|
| admin      | admin123    | Admin      | Full access, manage all parts and users         |
| supervisor | super123    | Supervisor | Review parts, add comments, approve/reject      |
| party1     | party123    | Party      | Add new parts, view all parts, chat             |
| party2     | party456    | Party      | Add new parts, view all parts, chat             |
| viewer     | view123     | Viewer     | View parts and participate in chat only         |

### Quick Login
Use the "Show Test Credentials" button on the login page for easy access to test accounts.

## 📱 User Guide

### For Viewers
1. Log in with viewer credentials
2. Browse all parts in the "All Parts" section
3. View detailed part information
4. Participate in group chat discussions

### For Parties/Suppliers
1. Log in with party credentials
2. Navigate to "Add Part" to submit new parts
3. Fill in part details (name and number)
4. Submit for supervisor review
5. View submission status in "All Parts"
6. Communicate with team via group chat

### For Supervisors
1. Log in with supervisor credentials
2. Access "Review Parts" panel
3. Review pending parts
4. Mark parts as "Good" or "Not Good"
5. Add mandatory comments for rejections
6. Optional comments for approvals
7. Monitor review statistics

### For Admins
1. Full access to all features
2. Override any decisions
3. Manage all parts and reviews
4. Access complete system controls

## 🗂️ Project Structure

```
parts/
├── public/
│   ├── index.html
│   ├── manifest.json
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── Login.js              # Authentication UI
│   │   ├── Login.css
│   │   ├── Dashboard.js          # Main dashboard with navigation
│   │   ├── Dashboard.css
│   │   ├── DashboardHome.js      # Dashboard home with statistics
│   │   ├── DashboardHome.css
│   │   ├── PartsList.js          # Parts grid/table view
│   │   ├── PartsList.css
│   │   ├── AddPart.js            # Add new part form
│   │   ├── AddPart.css
│   │   ├── SupervisorReview.js   # Supervisor review panel
│   │   ├── SupervisorReview.css
│   │   ├── GroupChat.js          # Real-time chat module
│   │   └── GroupChat.css
│   ├── contexts/
│   │   ├── AuthContext.js        # Authentication state management
│   │   ├── PartsContext.js       # Parts data management
│   │   └── ChatContext.js        # Chat messages management
│   ├── utils/
│   │   └── helpers.js            # Utility functions
│   ├── App.js                    # Main app component with routing
│   ├── App.css
│   ├── index.js                  # Application entry point
│   └── index.css
├── package.json
└── README.md
```

## 🎯 Key Highlights

✅ **Role-Based Access Control**: Complete permission system  
✅ **Modern UI/UX**: Professional, responsive design  
✅ **Real-Time Updates**: Instant status changes and notifications  
✅ **Mobile Friendly**: Works on all device sizes  
✅ **Easy to Use**: Intuitive interface for all user roles  
✅ **Comprehensive**: All features requested and implemented  
✅ **Well Documented**: Clear code structure and comments  

---

**Built for Industrial Parts Management**

Last Updated: March 10, 2026

