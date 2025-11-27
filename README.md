# React Project Runner

A React.js project that allows you to store, edit, and run HTML, CSS, and JavaScript files with a simple interface. You can also push your code to GitHub with one click!

## Project Structure

- `public/project/index.html` - Your HTML file
- `public/project/index.css` - Your CSS stylesheet
- `public/project/script.js` - Your JavaScript file
- `src/App.jsx` - Main React component with file editor
- `src/App.css` - Styles for the React app
- `server.js` - Backend server for GitHub API integration

## Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory with your GitHub Personal Access Token:
```
VITE_GITHUB_PAT_TOKEN=your_github_pat_token_here
```

## Running the Project

### Option 1: Run both frontend and backend together
```bash
npm run dev:all
```

### Option 2: Run separately

Terminal 1 (Frontend):
```bash
npm run dev
```

Terminal 2 (Backend):
```bash
npm run dev:server
```

Then open your browser and navigate to the URL shown in the terminal (usually `http://localhost:5173`).

## Features

1. **File Explorer Sidebar**: View and switch between your project files
2. **Code Editor**: Edit HTML, CSS, and JavaScript files with syntax highlighting
3. **Live Preview**: See your changes in real-time
4. **GitHub Integration**: Push your code to GitHub with one click
   - Click the "🐙 Push to GitHub" button
   - Enter repository name and description
   - Choose public or private repository
   - Code will be automatically committed and pushed

## How to Use

1. **Edit Files**: Click on any file in the sidebar to edit it
2. **Save Changes**: Click "💾 Save" to save your changes (currently saves to state)
3. **Preview**: Click "🚀 Run Project" to see your project in action
4. **Push to GitHub**: 
   - Click "🐙 Push to GitHub" button
   - Fill in repository details
   - Click "🚀 Create & Push"
   - Your code will be pushed to GitHub automatically

## Building for Production

To create a production build:

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

## GitHub Token Setup

1. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate a new token with `repo` scope (full control of private repositories)
3. Copy the token and add it to your `.env` file as `VITE_GITHUB_PAT_TOKEN`

## Customization

You can edit the following files to customize your project:
- `public/project/index.html` - Modify your HTML content
- `public/project/index.css` - Update your styles
- `public/project/script.js` - Change your JavaScript functionality

The React app will automatically load and display these files when you start the application.
