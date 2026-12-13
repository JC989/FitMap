import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth'
import './Login.css';

export default function Login() {
    const navigate = useNavigate();
    const { login, register, loading: authLoading } = useAuth();

  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);


async function handleSubmit(e) {
  e.preventDefault();

  if (authLoading || loading) return;

  setError('');
  setLoading(true);

  try {
    if (isRegistering) {
      await register(username, email, password);
    }

    const user = await login(email, password);

    if (user.role === 'municipal_admin') {
      navigate('/municipal', { replace: true });
    } else if (user.role === 'developer') {
      navigate('/admin', { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
}


  function toggleMode() {
    setIsRegistering(!isRegistering);
    setError('');
    setPassword('');
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>FitMap</h1>

        <h2>
          {isRegistering ? 'Create an Account' : 'Welcome Back'}
        </h2>

        <p className="auth-subtitle">
          Your fitness journey starts here.
        </p>

        <form onSubmit={handleSubmit}>
          {isRegistering && (
            <>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                maxLength={50}
                required
              />
            </>
          )}

          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={isRegistering ? 12 : undefined}
            autoComplete={
              isRegistering ? 'new-password' : 'current-password'
            }
            required
          />

          {error && (
            <p className="auth-error" role="alert">{error}</p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading || authLoading}
          >
            {loading
              ? 'Please wait...'
              : isRegistering
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <p className="auth-toggle">
          {isRegistering
            ? 'Already have an account?'
            : "Don't have an account?"}

          <button
            type="button"
            onClick={toggleMode}
            disabled={loading || authLoading}
          >
            {isRegistering ? 'Sign In' : 'Sign Up'}
          </button>
        </p>
      </div>
    </main>
  );
}
