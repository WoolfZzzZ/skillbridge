import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import ClientDashboardPage from './ClientDashboardPage.jsx';
import FreelancerDashboardPage from './FreelancerDashboardPage.jsx';

const DashboardPage = () => {
  const { user } = useAuth();

  if (user?.role === 'CLIENT') {
    return <ClientDashboardPage />;
  }

  return <FreelancerDashboardPage />;
};

export default DashboardPage;
