'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import api from '@/lib/api';
import {
  LucideUsers, LucideShieldCheck, LucideWallet, LucideLandmark,
  LucideTrendingUp
} from 'lucide-react';

interface Stats {
  totalLeads: number;
  appliedLoans: number;
  sanctionedLoans: number;
  disbursedLoans: number;
}

export default function DashboardOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalLeads: 0,
    appliedLoans: 0,
    sanctionedLoans: 0,
    disbursedLoans: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const requests = [];
      if (user?.role === 'admin' || user?.role === 'sales') {
        requests.push(api.get('/dashboard/sales').then((r) => ({ sales: r.data.leads?.length || 0 })));
      }
      if (user?.role === 'admin' || user?.role === 'sanction') {
        requests.push(api.get('/dashboard/sanction').then((r) => ({ sanction: r.data.loans?.length || 0 })));
      }
      if (user?.role === 'admin' || user?.role === 'disbursement') {
        requests.push(api.get('/dashboard/disbursement').then((r) => ({ disbursement: r.data.loans?.length || 0 })));
      }
      if (user?.role === 'admin' || user?.role === 'collection') {
        requests.push(api.get('/dashboard/collection').then((r) => ({ collection: r.data.loans?.length || 0 })));
      }

      const results = await Promise.allSettled(requests);
      const data: Record<string, number> = {};

      results.forEach((r) => {
        if (r.status === 'fulfilled') {
          Object.assign(data, r.value);
        }
      });

      setStats({
        totalLeads: data.sales || 0,
        appliedLoans: data.sanction || 0,
        sanctionedLoans: data.disbursement || 0,
        disbursedLoans: data.collection || 0,
      });
    } catch {
      // Silently handle
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total Leads', value: stats.totalLeads, icon: LucideUsers, color: 'from-blue-500 to-blue-600', roles: ['admin', 'sales'] },
    { label: 'Applied Loans', value: stats.appliedLoans, icon: LucideShieldCheck, color: 'from-amber-500 to-orange-600', roles: ['admin', 'sanction'] },
    { label: 'Sanctioned Loans', value: stats.sanctionedLoans, icon: LucideWallet, color: 'from-violet-500 to-purple-600', roles: ['admin', 'disbursement'] },
    { label: 'Active Loans', value: stats.disbursedLoans, icon: LucideLandmark, color: 'from-emerald-500 to-teal-600', roles: ['admin', 'collection'] },
  ].filter((card) => user?.role === 'admin' || card.roles.includes(user?.role || ''));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-slate-400">Welcome back, {user?.fullName}. Here&apos;s your overview.</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="spinner-lg" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((card, i) => {
            const Icon = card.icon;
            return (
              <div key={i} className="glass-card p-6 slide-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <LucideTrendingUp className="w-4 h-4 text-slate-500" />
                </div>
                <p className="text-3xl font-bold text-white mb-1">{card.value}</p>
                <p className="text-sm text-slate-400">{card.label}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
