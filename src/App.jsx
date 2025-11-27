import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [activeFile, setActiveFile] = useState('html');
  const [fileContents, setFileContents] = useState({
    html: '',
    css: '',
    js: ''
  });
  const [loading, setLoading] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [hasChanges, setHasChanges] = useState(false);
  const [savedContents, setSavedContents] = useState({
    html: '',
    css: '',
    js: ''
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [showRepoModal, setShowRepoModal] = useState(false);
  const [repoName, setRepoName] = useState('');
  const [repoDescription, setRepoDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isCreatingRepo, setIsCreatingRepo] = useState(false);
  const [repoResult, setRepoResult] = useState(null);
  const [tokenStatus, setTokenStatus] = useState(null);

  useEffect(() => {
    loadFiles();
    // Set default repo name based on current date/time
    const defaultName = `project-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
    setRepoName(defaultName);
    validateToken();
  }, []);

  const validateToken = async () => {
    try {
      const response = await fetch('/api/validate-token');
      const data = await response.json();
      setTokenStatus(data);
    } catch (error) {
      setTokenStatus({
        valid: false,
        error: 'Failed to validate token',
        message: 'Could not connect to server'
      });
    }
  };

  // Cleanup blob URLs
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const [htmlRes, cssRes, jsRes] = await Promise.all([
        fetch('/project/index.html'),
        fetch('/project/index.css'),
        fetch('/project/script.js')
      ]);
      
      const html = await htmlRes.text();
      const css = await cssRes.text();
      const js = await jsRes.text();
      
      setFileContents({ html, css, js });
      setSavedContents({ html, css, js });
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (fileType, value) => {
    setFileContents(prev => ({
      ...prev,
      [fileType]: value
    }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    // In a real app, you'd save to the server here
    // For now, we'll just update the saved state and show a message
    setSavedContents({ ...fileContents });
    setHasChanges(false);
    alert('Files saved! (Note: In a real application, this would save to the server)');
  };

  const handleRunProject = () => {
    // Clean up previous blob URL
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    
    // Create a complete HTML document with embedded CSS and JS
    const htmlContent = fileContents.html;
    
    // Inject CSS and JS into the HTML
    let fullHtml = htmlContent;
    
    // Replace external CSS link with embedded style
    if (fileContents.css) {
      fullHtml = fullHtml.replace(
        /<link[^>]*rel=["']stylesheet["'][^>]*>/i,
        `<style>${fileContents.css}</style>`
      );
      // If no link tag found, add style in head
      if (!fullHtml.includes('<style>')) {
        fullHtml = fullHtml.replace(
          '</head>',
          `<style>${fileContents.css}</style></head>`
        );
      }
    }
    
    // Replace external JS script with embedded script
    if (fileContents.js) {
      fullHtml = fullHtml.replace(
        /<script[^>]*src=["'][^"']*["'][^>]*><\/script>/i,
        `<script>${fileContents.js}</script>`
      );
      // If no script tag found, add script before closing body
      if (!fullHtml.includes('<script>')) {
        fullHtml = fullHtml.replace(
          '</body>',
          `<script>${fileContents.js}</script></body>`
        );
      }
    }
    
    // Create blob URL
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    setShowPreview(true);
    setIframeKey(prev => prev + 1);
  };

  const getFileIcon = (fileType) => {
    switch(fileType) {
      case 'html': return '📄';
      case 'css': return '🎨';
      case 'js': return '⚡';
      default: return '📄';
    }
  };

  const getFileName = (fileType) => {
    switch(fileType) {
      case 'html': return 'index.html';
      case 'css': return 'index.css';
      case 'js': return 'script.js';
      default: return '';
    }
  };

  const handleCreateRepo = async () => {
    if (!repoName.trim()) {
      alert('Please enter a repository name');
      return;
    }

    setIsCreatingRepo(true);
    setRepoResult(null);

    try {
      const response = await fetch('/api/create-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          repoName: repoName.trim(),
          description: repoDescription.trim() || 'Project repository',
          isPrivate: isPrivate
        })
      });

      const data = await response.json();

      if (response.ok) {
        setRepoResult({
          success: true,
          message: data.message,
          repoUrl: data.repoUrl,
          cloneUrl: data.cloneUrl
        });
      } else {
        const errorData = await response.json();
        setRepoResult({
          success: false,
          message: errorData.message || errorData.error || 'Failed to create repository',
          details: errorData.details,
          solution: errorData.solution
        });
      }
    } catch (error) {
      setRepoResult({
        success: false,
        message: 'Error connecting to server. Make sure the backend server is running.',
        details: error.message
      });
    } finally {
      setIsCreatingRepo(false);
    }
  };

  if (loading) {
    return (
      <div className="app">
        <div className="loading-screen">Loading files...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="app-layout">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="sidebar-header">
            <h2>📁 Files</h2>
          </div>
          <div className="file-tree">
            <div 
              className={`file-item ${activeFile === 'html' ? 'active' : ''}`}
              onClick={() => setActiveFile('html')}
            >
              <span className="file-icon">📄</span>
              <span className="file-name">index.html</span>
            </div>
            <div 
              className={`file-item ${activeFile === 'css' ? 'active' : ''}`}
              onClick={() => setActiveFile('css')}
            >
              <span className="file-icon">🎨</span>
              <span className="file-name">index.css</span>
            </div>
            <div 
              className={`file-item ${activeFile === 'js' ? 'active' : ''}`}
              onClick={() => setActiveFile('js')}
            >
              <span className="file-icon">⚡</span>
              <span className="file-name">script.js</span>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="main-content">
          {/* Toolbar */}
          <div className="toolbar">
            <div className="toolbar-left">
              <h3>{getFileIcon(activeFile)} {getFileName(activeFile)}</h3>
            </div>
            <div className="toolbar-right">
              {hasChanges && (
                <span className="unsaved-indicator">● Unsaved changes</span>
              )}
              <button 
                className="save-button"
                onClick={handleSave}
                disabled={!hasChanges}
              >
                💾 Save
              </button>
              <button 
                className="github-button"
                onClick={() => setShowRepoModal(true)}
              >
                🐙 Push to GitHub
              </button>
              <button 
                className="run-button"
                onClick={handleRunProject}
              >
                🚀 Run Project
              </button>
            </div>
          </div>

          {/* Editor Area */}
          <div className="editor-container">
            <textarea
              className="code-editor"
              value={fileContents[activeFile]}
              onChange={(e) => handleFileChange(activeFile, e.target.value)}
              spellCheck={false}
              placeholder={`Edit ${getFileName(activeFile)}...`}
            />
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="preview-modal">
          <div className="preview-content">
            <div className="preview-header">
              <h2>Project Preview</h2>
              <button 
                className="close-button"
                onClick={() => {
                  setShowPreview(false);
                  if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }
                }}
              >
                ✕ Close
              </button>
            </div>
            {previewUrl && (
              <iframe
                key={iframeKey}
                src={previewUrl}
                className="preview-iframe"
                title="Project Preview"
              />
            )}
          </div>
        </div>
      )}

      {/* GitHub Repo Creation Modal */}
      {showRepoModal && (
        <div className="preview-modal">
          <div className="repo-modal-content">
            <div className="preview-header">
              <h2>Create GitHub Repository</h2>
              <button 
                className="close-button"
                onClick={() => {
                  setShowRepoModal(false);
                  setRepoResult(null);
                }}
              >
                ✕ Close
              </button>
            </div>
            
            <div className="repo-form">
              {tokenStatus && !tokenStatus.valid && (
                <div className="token-warning">
                  <div className="warning-icon">⚠️</div>
                  <div className="warning-content">
                    <strong>Token Issue:</strong> {tokenStatus.message || tokenStatus.error}
                    {tokenStatus.solution && (
                      <div className="warning-solution">{tokenStatus.solution}</div>
                    )}
                  </div>
                </div>
              )}
              {tokenStatus && tokenStatus.valid && !tokenStatus.hasRepoScope && (
                <div className="token-warning">
                  <div className="warning-icon">⚠️</div>
                  <div className="warning-content">
                    <strong>Permission Issue:</strong> {tokenStatus.message}
                    <div className="warning-solution">
                      Your token needs the "repo" scope. Generate a new token at: 
                      <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer">
                        GitHub Settings → Developer settings → Personal access tokens
                      </a>
                    </div>
                  </div>
                </div>
              )}
              {!repoResult ? (
                <>
                  <div className="form-group">
                    <label htmlFor="repoName">Repository Name *</label>
                    <input
                      id="repoName"
                      type="text"
                      value={repoName}
                      onChange={(e) => setRepoName(e.target.value)}
                      placeholder="my-project"
                      disabled={isCreatingRepo}
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="repoDescription">Description</label>
                    <input
                      id="repoDescription"
                      type="text"
                      value={repoDescription}
                      onChange={(e) => setRepoDescription(e.target.value)}
                      placeholder="Project description"
                      disabled={isCreatingRepo}
                    />
                  </div>

                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={isPrivate}
                        onChange={(e) => setIsPrivate(e.target.checked)}
                        disabled={isCreatingRepo}
                      />
                      <span>Private repository</span>
                    </label>
                  </div>

                  <button
                    className="create-repo-button"
                    onClick={handleCreateRepo}
                    disabled={isCreatingRepo || !repoName.trim()}
                  >
                    {isCreatingRepo ? 'Creating...' : '🚀 Create & Push'}
                  </button>
                </>
              ) : (
                <div className={`repo-result ${repoResult.success ? 'success' : 'error'}`}>
                  <div className="result-icon">
                    {repoResult.success ? '✅' : '❌'}
                  </div>
                  <div className="result-message">{repoResult.message}</div>
                  {repoResult.success && repoResult.repoUrl && (
                    <div className="result-links">
                      <a 
                        href={repoResult.repoUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="repo-link"
                      >
                        🔗 View Repository
                      </a>
                    </div>
                  )}
                  {repoResult.solution && (
                    <div className="solution-box">
                      <strong>Solution:</strong>
                      <div>{repoResult.solution}</div>
                    </div>
                  )}
                  {repoResult.details && (
                    <details className="error-details">
                      <summary>Error Details</summary>
                      <pre>{JSON.stringify(repoResult.details, null, 2)}</pre>
                    </details>
                  )}
                  <button
                    className="close-result-button"
                    onClick={() => {
                      setShowRepoModal(false);
                      setRepoResult(null);
                    }}
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
