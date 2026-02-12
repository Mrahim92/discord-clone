import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dc-dark flex items-center justify-center px-4">
      <div className="bg-dc-chat rounded-lg shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white">Welcome back!</h1>
          <p className="text-dc-text-muted mt-1">We're so excited to see you again!</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase text-dc-text-muted mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-dc-dark border-none rounded px-3 py-2.5 text-dc-text outline-none focus:ring-2 focus:ring-dc-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-dc-text-muted mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-dc-dark border-none rounded px-3 py-2.5 text-dc-text outline-none focus:ring-2 focus:ring-dc-accent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-dc-accent hover:bg-dc-accent-hover disabled:opacity-50 text-white font-medium py-2.5 rounded transition-colors"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="text-dc-text-muted text-sm mt-4">
          Need an account?{' '}
          <Link to="/register" className="text-dc-accent hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
