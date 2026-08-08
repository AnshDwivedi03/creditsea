'use client';

import { useState, useEffect } from 'react';
import api from '@/lib/api';
import { SalesLead } from '@/types';
import toast from 'react-hot-toast';
import { LucideUsers, LucideCheckCircle2, LucideCircleDot, LucideSearch } from 'lucide-react';

export default function SalesPage() {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      const response = await api.get('/dashboard/sales');
      setLeads(response.data.leads);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch leads.');
    } finally {
      setLoading(false);
    }
  };

  const filteredLeads = leads.filter((lead) =>
    lead.fullName.toLowerCase().includes(search.toLowerCase()) ||
    lead.email.toLowerCase().includes(search.toLowerCase())
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Sales — Lead Tracking</h1>
          <p className="text-slate-400 text-sm">Registered borrowers and their application status.</p>
        </div>
        <div className="relative w-full md:w-72">
          <LucideSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 text-sm"
            placeholder="Search leads..."
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><div className="spinner-lg" /></div>
      ) : filteredLeads.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <LucideUsers className="w-16 h-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No Leads Found</h2>
          <p className="text-slate-400">No registered borrowers yet.</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th>Status</th>
                  <th>Loans</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((lead, i) => (
                  <tr key={lead._id}>
                    <td className="text-slate-500">{i + 1}</td>
                    <td className="text-white font-medium">{lead.fullName}</td>
                    <td>{lead.email}</td>
                    <td>{formatDate(lead.createdAt)}</td>
                    <td>
                      {lead.hasApplied ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium status-applied">
                          <LucideCheckCircle2 className="w-3 h-3" /> Applied
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium status-pending">
                          <LucideCircleDot className="w-3 h-3" /> Registered
                        </span>
                      )}
                    </td>
                    <td className="text-white font-medium">{lead.loanCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
