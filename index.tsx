import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ToastProvider } from './components/ui/ToastProvider';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);

const apiKey = (import.meta as any).env?.VITE_FIREBASE_API_KEY;

if (!apiKey) {
  root.render(
    <div style={{ padding: '40px', fontFamily: 'sans-serif', color: '#333' }}>
      <h1 style={{ color: '#d32f2f' }}>⚠️ Missing Environment Variables</h1>
      <p>Your application successfully deployed to Vercel, but it is missing the Firebase configuration.</p>
      <h3>How to fix this:</h3>
      <ol style={{ lineHeight: '1.6' }}>
        <li>Go to your Vercel Project Dashboard.</li>
        <li>Click on <strong>Settings</strong> &gt; <strong>Environment Variables</strong>.</li>
        <li>Copy all of the variables from your local <code>.env</code> file (like <code>VITE_FIREBASE_API_KEY</code>, <code>VITE_FIREBASE_PROJECT_ID</code>, etc.) and paste them into Vercel.</li>
        <li>Save the variables, then click <strong>Deployments</strong> &gt; <strong>Redeploy</strong> to apply them.</li>
      </ol>
      <p>Once redeployed, this page will load normally!</p>
    </div>
  );
} else {
  root.render(
    <React.StrictMode>
      <ToastProvider>
        <App />
      </ToastProvider>
    </React.StrictMode>
  );
}