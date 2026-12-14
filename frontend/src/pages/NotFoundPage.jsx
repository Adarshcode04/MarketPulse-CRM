import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-14 h-14 rounded-2xl bg-[#EEF2FF] dark:bg-[#252B55] text-[#5B5CE2] dark:text-[#818CF8] flex items-center justify-center mb-4">
        <Compass className="w-7 h-7" />
      </div>
      <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Page not found</h1>
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-md">
        The route you requested does not exist in MarketPulse. Return to the dashboard to continue.
      </p>
      <Link to="/dashboard" className="mt-6">
        <Button icon={ArrowLeft}>Back to Dashboard</Button>
      </Link>
    </div>
  );
}
