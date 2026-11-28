import React, { useState, useEffect } from 'react';
import { projectService } from '../services/projectService.js';
import useDebounce from '../hooks/useDebounce.js';
import SearchBar from '../components/marketplace/SearchBar.jsx';
import ProjectFilters from '../components/marketplace/ProjectFilters.jsx';
import ProjectCard from '../components/marketplace/ProjectCard.jsx';
import Pagination from '../components/marketplace/Pagination.jsx';
import { ArrowUpDown, AlertCircle, Loader2, Sparkles, SlidersHorizontal } from 'lucide-react';

const MarketplacePage = () => {
  // Query States
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 400);

  const [category, setCategory] = useState('');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [skills, setSkills] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  // Response States
  const [projects, setProjects] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProjects, setTotalProjects] = useState(0);
  const [limit, setLimit] = useState(9);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const isDebouncing = searchInput !== debouncedSearch;

  // Fetch projects whenever parameters change
  const fetchMarketplace = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.getAllOpenProjects({
        search: debouncedSearch,
        category,
        minBudget,
        maxBudget,
        skills,
        sort,
        page,
        limit
      });

      if (res.success && res.data) {
        setProjects(res.data.projects || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalProjects(res.data.totalProjects || 0);
        setLimit(res.data.limit || 9);
      } else {
        setError(res.error || 'Failed to discover projects');
      }
    } catch (err) {
      setError(err.error || 'An error occurred while querying the marketplace');
    } finally {
      setLoading(false);
    }
  };

  // Reset to page 1 whenever a filter or search changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, minBudget, maxBudget, skills, sort]);

  // Execute fetch when filters or page change
  useEffect(() => {
    fetchMarketplace();
  }, [debouncedSearch, category, minBudget, maxBudget, skills, sort, page]);

  const handleResetFilters = () => {
    setSearchInput('');
    setCategory('');
    setMinBudget('');
    setMaxBudget('');
    setSkills('');
    setSort('newest');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center space-x-1 text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Project Marketplace</span>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Discover Freelance Opportunities
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Browse verified client projects with instant debounced search and multi-parameter filters
          </p>
        </div>

        {/* Mobile Filter Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
          className="md:hidden inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700 shadow-sm"
        >
          <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
          <span>{mobileFilterOpen ? 'Hide Filters' : 'Show Filters'}</span>
        </button>
      </div>

      {/* Main Grid: Sidebar Filters + Marketplace Results */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        
        {/* Left Column: Filters (1 Col) */}
        <div className={`md:block ${mobileFilterOpen ? 'block' : 'hidden'}`}>
          <div className="sticky top-24 space-y-4">
            <ProjectFilters
              category={category}
              onCategoryChange={setCategory}
              minBudget={minBudget}
              onMinBudgetChange={setMinBudget}
              maxBudget={maxBudget}
              onMaxBudgetChange={setMaxBudget}
              skills={skills}
              onSkillsChange={setSkills}
              onReset={handleResetFilters}
            />
          </div>
        </div>

        {/* Right Column: Search + Results (3 Cols) */}
        <div className="md:col-span-3 space-y-6">
          
          {/* Search Bar & Sorting Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            
            {/* Debounced Search */}
            <div className="flex-grow">
              <SearchBar
                value={searchInput}
                onChange={setSearchInput}
                placeholder="Search by keywords, skills (React, Node, etc.)..."
              />
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center space-x-2 min-w-[190px]">
              <div className="relative w-full">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </div>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="block w-full pl-9 pr-8 py-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition hover:border-slate-300 cursor-pointer"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="budget_desc">Budget: High to Low</option>
                  <option value="budget_asc">Budget: Low to High</option>
                  <option value="deadline">Upcoming Deadline</option>
                </select>
              </div>
            </div>

          </div>

          {/* Search Debounce Indicator & Active Filter Tags */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center space-x-2">
              <span>Found <strong className="text-slate-800">{totalProjects}</strong> project(s)</span>
              {isDebouncing && (
                <span className="flex items-center space-x-1 text-indigo-600 animate-pulse text-[11px] font-semibold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Searching...</span>
                </span>
              )}
            </div>

            {(category || minBudget || maxBudget || skills || debouncedSearch) && (
              <button
                onClick={handleResetFilters}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline underline-offset-2"
              >
                Clear All Filters
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-lg flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-rose-700">{error}</p>
            </div>
          )}

          {/* Project Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 animate-pulse">
                  <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                  <div className="h-6 bg-slate-200 rounded w-4/5"></div>
                  <div className="h-16 bg-slate-100 rounded w-full"></div>
                  <div className="h-4 bg-slate-200 rounded w-2/3"></div>
                  <div className="h-9 bg-slate-200 rounded-xl w-full pt-2"></div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            /* Empty Results */
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No projects match your criteria</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Try widening your budget range, searching for more general skills (e.g. "React" instead of full phrases), or resetting the active filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg shadow-sm transition"
              >
                Reset Search Filters
              </button>
            </div>
          ) : (
            /* Card Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}

          {/* Server-Side Pagination */}
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalProjects={totalProjects}
            limit={limit}
            onPageChange={(newPage) => {
              setPage(newPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />

        </div>

      </div>
    </div>
  );
};

export default MarketplacePage;
