import Project from '../models/Project.js';

export const queryProjects = async (queryParams = {}) => {
  const {
    search,
    category,
    skills,
    minBudget,
    maxBudget,
    status = 'OPEN',
    sort = 'newest',
    page = 1,
    limit = 9
  } = queryParams;

  // Build MongoDB query filter
  const filter = {};

  // 1. Status Filter (default to OPEN for marketplace)
  if (status && status !== 'ALL') {
    filter.status = status;
  }

  // 2. Category Filter
  if (category && category !== 'All' && category !== 'ALL') {
    filter.category = category;
  }

  // 3. Budget Range Filter
  if (minBudget || maxBudget) {
    filter.budget = {};
    if (minBudget) {
      filter.budget.$gte = Number(minBudget);
    }
    if (maxBudget) {
      filter.budget.$lte = Number(maxBudget);
    }
  }

  // 4. Skills Filter (matches any skill specified in comma-separated query)
  if (skills) {
    const skillsArray = Array.isArray(skills)
      ? skills
      : skills.split(',').map(s => s.trim()).filter(Boolean);

    if (skillsArray.length > 0) {
      filter.skillsRequired = {
        $in: skillsArray.map(skill => new RegExp(`^${skill}$`, 'i'))
      };
    }
  }

  // 5. Multi-field Search Filter (Title, Description, or Skills with escaped regex)
  if (search && search.trim().length > 0) {
    const cleanSearch = search.trim();
    const escapedSearch = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const searchRegex = new RegExp(escapedSearch, 'i');

    filter.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { skillsRequired: { $in: [searchRegex] } }
    ];
  }

  // 6. Sorting Map with deterministic secondary sort key
  const sortMap = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    budget_asc: { budget: 1, _id: 1 },
    budget_desc: { budget: -1, _id: -1 },
    deadline: { deadline: 1, _id: 1 }
  };

  const selectedSort = sortMap[sort] || sortMap.newest;

  // 7. Pagination calculations
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
  const skip = (parsedPage - 1) * parsedLimit;

  // 8. Execute queries concurrently with lean projection
  const [projects, totalProjects] = await Promise.all([
    Project.find(filter)
      .populate('client', 'name email companyName avatar')
      .sort(selectedSort)
      .skip(skip)
      .limit(parsedLimit)
      .lean(),
    Project.countDocuments(filter)
  ]);

  const totalPages = Math.ceil(totalProjects / parsedLimit) || 1;

  return {
    projects,
    currentPage: parsedPage,
    totalPages,
    totalProjects,
    limit: parsedLimit
  };
};

export default {
  queryProjects
};
