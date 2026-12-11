import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Search } from 'lucide-react';
import Button from '../components/Button';

export default function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-6">
      <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-gradient text-white flex items-center justify-center shadow-glow">
        <Compass className="w-8 h-8" />
      </div>
      <div>
        <p className="text-sm font-extrabold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Error 404
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-1">
          Page not found
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
          The page you are looking for doesn&apos;t exist or may have moved. Let&apos;s get you back on track.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/">
          <Button variant="primary" icon={ArrowLeft}>
            Back to Home
          </Button>
        </Link>
        <Link to="/jobs">
          <Button variant="outline" icon={Search}>
            Browse Open Jobs
          </Button>
        </Link>
      </div>
    </div>
  );
}
