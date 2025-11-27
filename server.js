import express from 'express';
import cors from 'cors';
import { Octokit } from '@octokit/rest';
import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Get GitHub token from environment variable
const GITHUB_TOKEN = process.env.VITE_GITHUB_PAT_TOKEN || process.env.GITHUB_PAT_TOKEN;

if (!GITHUB_TOKEN) {
  console.warn('Warning: GITHUB_PAT_TOKEN not found in environment variables');
}

const octokit = new Octokit({
  auth: GITHUB_TOKEN
});

// API endpoint to validate GitHub token
app.get('/api/validate-token', async (req, res) => {
  try {
    if (!GITHUB_TOKEN) {
      return res.status(400).json({
        valid: false,
        error: 'GitHub token not configured',
        message: 'Please add VITE_GITHUB_PAT_TOKEN to your .env file'
      });
    }

    // Try to get authenticated user to validate token
    const { data: user } = await octokit.users.getAuthenticated();
    
    // Check if token has repo scope by trying to list repos
    try {
      await octokit.repos.listForAuthenticatedUser({ per_page: 1 });
    } catch (scopeError) {
      return res.json({
        valid: true,
        authenticated: true,
        username: user.login,
        hasRepoScope: false,
        error: 'Token does not have "repo" scope',
        message: 'Your token needs the "repo" scope to create repositories. Please generate a new token with "repo" permissions.'
      });
    }

    res.json({
      valid: true,
      authenticated: true,
      username: user.login,
      hasRepoScope: true,
      message: 'Token is valid and has required permissions'
    });
  } catch (error) {
    console.error('Token validation error:', error);
    if (error.status === 401) {
      return res.status(401).json({
        valid: false,
        error: 'Invalid or expired token',
        message: 'Please check your GitHub token and generate a new one if needed'
      });
    }
    res.status(500).json({
      valid: false,
      error: error.message || 'Failed to validate token',
      details: error.response?.data
    });
  }
});

// API endpoint to create repo and push code
app.post('/api/create-repo', async (req, res) => {
  try {
    const { repoName, description = 'Project repository', isPrivate = false } = req.body;

    if (!repoName) {
      return res.status(400).json({ error: 'Repository name is required' });
    }

    if (!GITHUB_TOKEN) {
      return res.status(500).json({ error: 'GitHub token not configured' });
    }

    // Step 1: Create repository on GitHub
    console.log(`Creating repository: ${repoName}...`);
    const { data: repo } = await octokit.repos.createForAuthenticatedUser({
      name: repoName,
      description: description,
      private: isPrivate,
      auto_init: false
    });

    console.log(`Repository created: ${repo.html_url}`);

    // Step 2: Initialize git repo locally (if not already)
    const projectDir = __dirname;
    const gitDir = path.join(projectDir, '.git');

    try {
      await fs.access(gitDir);
      console.log('Git repository already exists');
    } catch {
      console.log('Initializing git repository...');
      await execAsync('git init', { cwd: projectDir });
      
      // Set default git config if not set
      try {
        await execAsync('git config user.name', { cwd: projectDir });
      } catch {
        await execAsync('git config user.name "GitHub Deployer"', { cwd: projectDir });
      }
      
      try {
        await execAsync('git config user.email', { cwd: projectDir });
      } catch {
        await execAsync('git config user.email "deployer@github.com"', { cwd: projectDir });
      }
    }

    // Step 3: Add remote (remove if exists, then add)
    try {
      await execAsync('git remote remove origin', { cwd: projectDir });
    } catch (e) {
      // Remote doesn't exist, that's fine
    }

    await execAsync(`git remote add origin ${repo.clone_url}`, { cwd: projectDir });
    console.log('Remote added');

    // Step 4: Add all files
    console.log('Adding files...');
    await execAsync('git add .', { cwd: projectDir });

    // Step 5: Commit
    console.log('Committing files...');
    try {
      await execAsync('git commit -m "Initial commit"', { cwd: projectDir });
    } catch (e) {
      // No changes to commit, that's fine
      console.log('No changes to commit');
    }

    // Step 6: Push to GitHub
    console.log('Pushing to GitHub...');
    const branchName = 'main';
    
    // Check if main branch exists, if not use master
    try {
      await execAsync(`git branch -M ${branchName}`, { cwd: projectDir });
    } catch (e) {
      console.log('Using default branch');
    }

    // Push with token in URL
    const repoUrl = repo.clone_url.replace('https://', `https://${GITHUB_TOKEN}@`);
    await execAsync(`git push -u ${repoUrl} ${branchName}`, { cwd: projectDir });

    console.log('Push completed successfully');

    res.json({
      success: true,
      repoUrl: repo.html_url,
      cloneUrl: repo.clone_url,
      message: `Repository created and code pushed successfully!`
    });

  } catch (error) {
    console.error('Error creating repository:', error);
    
    // Handle specific GitHub API errors
    if (error.status === 403) {
      return res.status(403).json({
        error: 'Permission denied',
        message: 'Your GitHub token does not have permission to create repositories.',
        details: error.response?.data || error.message,
        solution: 'Please ensure your token has the "repo" scope enabled. Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic) and create a new token with "repo" scope.'
      });
    }
    
    if (error.status === 401) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Your GitHub token is invalid or expired.',
        details: error.response?.data || error.message,
        solution: 'Please generate a new token and update your .env file.'
      });
    }

    if (error.status === 422) {
      return res.status(422).json({
        error: 'Validation failed',
        message: error.response?.data?.message || 'Repository name might already exist or be invalid.',
        details: error.response?.data
      });
    }

    res.status(error.status || 500).json({
      error: error.message || 'Failed to create repository',
      details: error.response?.data || error,
      status: error.status
    });
  }
});

// API endpoint to get current git status
app.get('/api/git-status', async (req, res) => {
  try {
    const projectDir = __dirname;
    const { stdout } = await execAsync('git status --porcelain', { cwd: projectDir });
    const hasChanges = stdout.trim().length > 0;
    res.json({ hasChanges, status: stdout });
  } catch (error) {
    res.json({ hasChanges: false, status: '' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`GitHub token configured: ${GITHUB_TOKEN ? 'Yes' : 'No'}`);
});

