import { Link } from 'react-router-dom';
import { Button } from '../../components/shared/ui.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-6 text-center">
      <p className="font-display text-5xl font-bold text-ink-900">404</p>
      <p className="text-sm text-ink-500">We couldn't find that page.</p>
      <Link to="/"><Button variant="secondary" size="sm" className="mt-2">Back to home</Button></Link>
    </div>
  );
}
