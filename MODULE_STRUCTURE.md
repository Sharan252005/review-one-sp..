# Study Planner - Module Navigation Structure

## Overview
The study planner has been refactored to divide modules into separate containers with dedicated pages for each module. Users can now navigate to individual modules and access module-specific features.

## New Page Structure

### 1. **modules.html** - Study Modules Grid
- **Purpose**: Displays all study modules as interactive cards
- **Features**:
  - Grid layout showing all modules
  - Module cards display:
    - Subject name
    - Start date and exam date
    - Hours per day
    - Number of study materials
    - Progress bar with percentage
    - Status badge (Active, Completed, Upcoming)
  - Click "Open Module" to navigate to module details
  - Back button to return to dashboard

### 2. **module-detail.html** - Individual Module Page
- **Purpose**: Detailed view and management for a single module
- **Features**:
  - Module information cards (dates, hours, progress)
  - Tabbed interface with 4 sections:
    
    **a) Study Materials Tab**
    - Upload new study materials
    - View and organize existing materials
    - Material cards show file type, size, upload date
    - Click to view materials
    
    **b) Study Timer Tab**
    - Large timer display
    - Start, pause, resume, and stop controls
    - Break time indicator
    - Track study session duration
    
    **c) Analysis Tab**
    - Study progress chart
    - Visualize daily progress over the study period
    - Statistical representation of performance
    
    **d) Chatbot Tab**
    - AI companion (Zephyr) for module-specific queries
    - Real-time chat interface
    - Module-specific help and study tips

### 3. **dashboard.html** - Updated Dashboard
- **New Feature**: "View Modules" button in header
- Click to navigate to modules.html
- Maintains all existing features (add study plans, upload files, etc.)

## File Structure

### New Files Created:
```
study planner/
├── modules.html          # Modules grid page
├── modules.js            # Modules grid logic
├── modules.css           # Modules grid styling
├── module-detail.html    # Individual module page
├── module-detail.js      # Module detail logic
└── module-detail.css     # Module detail styling
```

### Updated Files:
```
study planner/
├── dashboard.html        # Added "View Modules" button
└── dashboard.css         # Added button styling
```

## Navigation Flow

```
index.html (Login)
    ↓
dashboard.html (Dashboard)
    ├─ [View Modules] → modules.html
    │                     ↓
    │              (Select a Module)
    │                     ↓
    │          module-detail.html
    │          (Study Materials, Timer, Analysis, Chatbot)
    │                     ↓
    │           [Back to Modules] → modules.html
    │           [Dashboard] → dashboard.html
    │
    └─ [Add Study Plan] → (stored in localStorage)
         ↓
    (Plan appears in modules.html as a card)
```

## Data Storage

### localStorage Keys:
- `studyPlans` - Array of all study plans
- `materials_${index}` - Array of materials for each module (by index)
- `isLoggedIn` - User login status
- `currentUser` - Current user information
- `currentModuleIndex` - Currently selected module (used for navigation)

## Key Features

### Module Cards
- **Progress Calculation**: Automatically calculates progress based on current date vs start/end date
- **Status Badge**: Shows Active/Completed/Upcoming based on dates
- **Material Count**: Displays number of uploaded materials
- **Click to Open**: Seamlessly navigate to module detail page

### Module Detail Page
- **Tab System**: Easy switching between materials, timer, analysis, and chatbot
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Material Management**: Upload, view, and track study materials
- **Built-in Timer**: For study sessions with break tracking
- **Progress Analytics**: Visual representation of study progress

## How It Works

1. **Creating a Module**:
   - User adds a study plan from dashboard.html
   - Plan is saved to localStorage
   - Module appears as a card in modules.html

2. **Opening a Module**:
   - User clicks "Open Module" on a card
   - currentModuleIndex is saved to localStorage
   - Browser navigates to module-detail.html
   - Module details are loaded from localStorage

3. **Managing Module**:
   - User can upload materials specific to the module
   - Timer tracks study sessions for this module
   - Analysis shows progress for this module
   - Chatbot provides module-specific help

4. **Deleting a Module**:
   - User clicks "Delete Module" button
   - Module removed from studyPlans array
   - Associated materials are deleted
   - User redirected to modules.html

## Styling

### Color Scheme:
- Primary Gradient: `#667eea` to `#764ba2` (purple)
- Secondary Gradient: `#4ECDC4` to `#45B7D1` (teal)
- Accent: `#FFE66D` to `#FF6B9D` (orange-pink)
- Danger: `#ff6b6b` (red)

### Responsive Breakpoints:
- Desktop: Full grid layout
- Tablet (768px): Adjusted grid columns
- Mobile (480px): Single column layout

## CSS Files

### modules.css
- Module card styling with gradients
- Grid layout for responsive display
- Hover effects and animations
- Progress bar styling
- Status badge styles

### module-detail.css
- Header and info cards styling
- Tab system styling
- Materials container and cards
- Timer display and controls
- Chatbot interface
- Study viewer modal
- Responsive design

## JavaScript Files

### modules.js
- Load and display all modules
- Create module cards with dynamic data
- Handle module navigation
- Update UI based on plan data

### module-detail.js
- Load current module data
- Tab switching functionality
- Material upload and management
- Timer controls and display
- Chat functionality
- Progress chart generation
- Module deletion logic

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera
- Mobile browsers

## Future Enhancement Ideas

1. Material viewing (PDF, images, videos)
2. Note-taking within modules
3. Quiz generation from materials
4. Collaborative study groups
5. Module sharing
6. Export study reports
7. Integration with calendar
8. Notification system
9. Progress notifications
10. AI-powered study recommendations
