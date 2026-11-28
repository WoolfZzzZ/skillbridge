import React from 'react';
import { Link } from 'react-router-dom';
import { Layers, ArrowLeft, Search, Home } from 'lucide-react';

const NotFoundPage = () => {
  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-4 py-16">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 mb-6 shadow-sm">
        <Layers className="w-8 h-8" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50/80 px-3 py-1 rounded-full border border-indigo-200 mb-3">
        404 &bull; Page Not Found
      </span>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight max-w-md">
        We couldn't find the page you're looking for
      </h1>

      <p className="text-sm text-slate-500 max-w-sm mt-3 leading-relaxed">
        The link may be broken, or the project or workspace might have been deleted or moved.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
        <Link
          to="/"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-100 transition active:scale-95"
        >
          <Home className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/marketplace"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
        >
          <Search className="w-4 h-4 text-slate-500" />
          <span>Explore Marketplace</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
