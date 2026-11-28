import React from 'react';
import { Filter, RotateCcw, DollarSign, Tag, Briefcase } from 'lucide-react';

const CATEGORIES = [
  'All',
  'Web Development',
  'Mobile Apps',
  'UI/UX Design',
  'Backend & API',
  'DevOps & Cloud',
  'AI & Machine Learning',
  'Writing & Translation'
];

const POPULAR_SKILLS = [
  'React',
  'Node.js',
  'MongoDB',
  'Tailwind CSS',
  'TypeScript',
  'Python',
  'Socket.IO',
  'Figma',
  'AWS'
];

const ProjectFilters = ({
  category,
  onCategoryChange,
  minBudget,
  onMinBudgetChange,
  maxBudget,
  onMaxBudgetChange,
  skills,
  onSkillsChange,
  status,
  onStatusChange,
  onReset
}) => {
  const handleSkillToggle = (skill) => {
    const currentSkills = skills ? skills.split(',').map(s => s.trim()).filter(Boolean) : [];
    if (currentSkills.includes(skill)) {
      onSkillsChange(currentSkills.filter(s => s !== skill).join(', '));
    } else {
      onSkillsChange([...currentSkills, skill].join(', '));
    }
  };

  const selectedSkills = skills ? skills.split(',').map(s => s.trim().toLowerCase()) : [];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Filter Projects</h3>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
          <Briefcase className="w-3.5 h-3.5 text-slate-400" />
          <span>Category</span>
        </label>
        <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat === 'All' ? '' : cat)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition flex items-center justify-between ${
                (cat === 'All' && !category) || category === cat
                  ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <span>{cat}</span>
              {((cat === 'All' && !category) || category === cat) && (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600"></span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Budget Range Filter */}
      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
          <DollarSign className="w-3.5 h-3.5 text-slate-400" />
          <span>Budget Range ($)</span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <input
              type="number"
              placeholder="Min $"
              min="0"
              value={minBudget}
              onChange={(e) => onMinBudgetChange(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>
          <div>
            <input
              type="number"
              placeholder="Max $"
              min="0"
              value={maxBudget}
              onChange={(e) => onMaxBudgetChange(e.target.value)}
              className="block w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>
        </div>
      </div>

      {/* Skills Filter */}
      <div className="space-y-2.5 border-t border-slate-100 pt-4">
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center space-x-1.5">
          <Tag className="w-3.5 h-3.5 text-slate-400" />
          <span>Popular Skills</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {POPULAR_SKILLS.map((skill) => {
            const isSelected = selectedSkills.includes(skill.toLowerCase());
            return (
              <button
                key={skill}
                type="button"
                onClick={() => handleSkillToggle(skill)}
                className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {skill}
              </button>
            );
          })}
        </div>
        <input
          type="text"
          placeholder="Custom skills (comma-separated)..."
          value={skills}
          onChange={(e) => onSkillsChange(e.target.value)}
          className="block w-full mt-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
        />
      </div>

    </div>
  );
};

export default ProjectFilters;
