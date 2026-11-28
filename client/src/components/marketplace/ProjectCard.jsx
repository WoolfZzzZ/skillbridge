import React from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Calendar, MessageSquare, Building, ArrowRight, Tag } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';

const ProjectCard = ({ project }) => {
  const formattedDeadline = project.deadline
    ? new Date(project.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : 'No deadline';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all duration-200 flex flex-col justify-between space-y-4 group">
      
      {/* Top Meta */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-2.5 py-0.5 rounded-full">
            {project.category}
          </span>
          <StatusBadge status={project.status} />
        </div>

        {/* Title */}
        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition line-clamp-2">
          <Link to={`/projects/${project._id}`}>{project.title}</Link>
        </h3>

        {/* Client Tag */}
        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[10px] text-slate-700">
            {project.client?.name?.charAt(0) || 'C'}
          </div>
          <span className="font-medium text-slate-700 truncate max-w-[150px]">
            {project.client?.companyName || project.client?.name || 'Verified Client'}
          </span>
        </div>

        {/* Description snippet */}
        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
          {project.description}
        </p>

        {/* Required Skills */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {project.skillsRequired?.slice(0, 4).map((skill, index) => (
            <span
              key={index}
              className="text-[10px] font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/60"
            >
              {skill}
            </span>
          ))}
          {project.skillsRequired?.length > 4 && (
            <span className="text-[10px] font-semibold text-slate-400 self-center">
              +{project.skillsRequired.length - 4} more
            </span>
          )}
        </div>
      </div>

      {/* Footer Specs & Action */}
      <div className="border-t border-slate-100 pt-3.5 space-y-3">
        <div className="flex items-center justify-between text-xs">
          
          {/* Budget */}
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Budget</span>
            <div className="flex items-center space-x-0.5 text-emerald-600 font-extrabold text-sm">
              <DollarSign className="w-4 h-4 -mr-0.5" />
              <span>{project.budget.toLocaleString()}</span>
            </div>
          </div>

          {/* Deadline */}
          <div className="text-right">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Target Due</span>
            <div className="flex items-center space-x-1 text-slate-600 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{formattedDeadline}</span>
            </div>
          </div>

        </div>

        {/* View Details Link */}
        <Link
          to={`/projects/${project._id}`}
          className="w-full flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-slate-50 group-hover:bg-indigo-600 text-slate-700 group-hover:text-white text-xs font-semibold border border-slate-200 group-hover:border-indigo-600 transition-all duration-150 shadow-sm"
        >
          <span>View Project</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

    </div>
  );
};

export default ProjectCard;
