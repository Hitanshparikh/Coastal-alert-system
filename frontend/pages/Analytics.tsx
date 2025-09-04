import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, Calendar, Map, Activity } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';

export default function Analytics() {
  const [dateRange, setDateRange] = useState({
    start_date: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0]
  });
  const [selectedRegion, setSelectedRegion] = useState<string>('');

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['analytics', dateRange, selectedRegion],
    queryFn: () => backend.analytics.getThreatAnalytics({
      start_date: dateRange.start_date,
      end_date: dateRange.end_date,
      region: selectedRegion || undefined
    }),
  });

  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

  const threatTypeColors = {
    storm_surge: '#3b82f6',
    algal_bloom: '#10b981', 
    erosion: '#f59e0b',
    pollution: '#ef4444'
  };

  if (isLoading) {
    return (
      <div className="p-4 lg:p-6 space-y-6">
        <div className="animate-pulse space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const analytics = analyticsData;

  // Process data for charts
  const monthlyTrends = analytics?.seasonal_trends.reduce((acc: any, trend: any) => {
    const monthName = new Date(2024, trend.month - 1).toLocaleString('default', { month: 'short' });
    const existing = acc.find((item: any) => item.month === monthName);
    
    if (existing) {
      existing[trend.threat_type] = trend.total_count;
      existing.total += trend.total_count;
    } else {
      acc.push({
        month: monthName,
        [trend.threat_type]: trend.total_count,
        total: trend.total_count
      });
    }
    
    return acc;
  }, []) || [];

  const severityDistribution = analytics?.frequency_analysis.reduce((acc: any, freq: any) => {
    const total = Object.values(freq.severity_distribution).reduce((sum: any, count: any) => sum + count, 0);
    
    Object.entries(freq.severity_distribution).forEach(([severity, count]: any) => {
      const existing = acc.find((item: any) => item.severity === severity);
      if (existing) {
        existing.count += count;
      } else {
        acc.push({ severity, count, percentage: (count / total) * 100 });
      }
    });
    
    return acc;
  }, []) || [];

  return (
    <div className="p-4 lg:p-6 space-y-6 fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Threat Analytics
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Historical analysis, patterns, and trends in coastal threat data
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="flex space-x-2">
            <div>
              <Label htmlFor="start_date" className="text-xs">From</Label>
              <Input
                id="start_date"
                type="date"
                value={dateRange.start_date}
                onChange={(e) => setDateRange(prev => ({ ...prev, start_date: e.target.value }))}
                className="text-sm"
              />
            </div>
            <div>
              <Label htmlFor="end_date" className="text-xs">To</Label>
              <Input
                id="end_date"
                type="date"
                value={dateRange.end_date}
                onChange={(e) => setDateRange(prev => ({ ...prev, end_date: e.target.value }))}
                className="text-sm"
              />
            </div>
          </div>
          
          <div className="min-w-[150px]">
            <Label className="text-xs">Region</Label>
            <Select value={selectedRegion} onValueChange={setSelectedRegion}>
              <SelectTrigger className="text-sm">
                <SelectValue placeholder="All regions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Regions</SelectItem>
                <SelectItem value="mumbai">Mumbai</SelectItem>
                <SelectItem value="goa">Goa</SelectItem>
                <SelectItem value="chennai">Chennai</SelectItem>
                <SelectItem value="kochi">Kochi</SelectItem>
                <SelectItem value="vizag">Vizag</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <Card className="premium-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Threats</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-xl lg:text-2xl font-bold">
              {analytics?.frequency_analysis.reduce((sum, freq) => sum + freq.total_occurrences, 0) || 0}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              In selected period
            </p>
          </CardContent>
        </Card>

        <Card className="premium-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Confidence</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-xl lg:text-2xl font-bold">
              {analytics?.frequency_analysis.length ? 
                Math.round((analytics.frequency_analysis.reduce((sum, freq) => sum + freq.avg_confidence, 0) / analytics.frequency_analysis.length) * 100) 
                : 0}%
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Detection accuracy
            </p>
          </CardContent>
        </Card>

        <Card className="premium-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Auto Escalations</CardTitle>
            <Calendar className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-xl lg:text-2xl font-bold">
              {analytics?.escalation_patterns.reduce((sum, pattern) => sum + pattern.auto_escalations, 0) || 0}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Automatic severity increases
            </p>
          </CardContent>
        </Card>

        <Card className="premium-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Peak Month</CardTitle>
            <Map className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-xl lg:text-2xl font-bold">
              {analytics?.frequency_analysis.length ? 
                new Date(2024, (analytics.frequency_analysis[0]?.peak_month || 1) - 1).toLocaleString('default', { month: 'short' })
                : 'N/A'}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Highest threat activity
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BarChart3 className="h-5 w-5" />
              <span>Monthly Threat Trends</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 lg:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  {Object.keys(threatTypeColors).map((threatType, index) => (
                    <Area
                      key={threatType}
                      type="monotone"
                      dataKey={threatType}
                      stackId="1"
                      stroke={Object.values(threatTypeColors)[index]}
                      fill={Object.values(threatTypeColors)[index]}
                      fillOpacity={0.6}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Severity Distribution */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5" />
              <span>Severity Distribution</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 lg:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    dataKey="count"
                    nameKey="severity"
                  >
                    {severityDistribution.map((_: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {severityDistribution.map((item: any, index: number) => (
                <div key={item.severity} className="flex items-center space-x-2">
                  <div 
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <span className="text-sm capitalize">{item.severity}: {item.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Threat Frequency Analysis */}
        <Card className="premium-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TrendingUp className="h-5 w-5" />
              <span>Threat Type Frequency</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 lg:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.frequency_analysis || []}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis 
                    dataKey="threat_type" 
                    className="text-xs"
                    tick={{ fontSize: 10 }}
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                  />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar 
                    dataKey="total_occurrences" 
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Regional and Escalation Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Regional Patterns */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Map className="h-5 w-5" />
              <span>Regional Patterns</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.regional_patterns.slice(0, 6).map((pattern: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div>
                    <span className="font-medium capitalize">{pattern.region_code}</span>
                    <span className="text-sm text-slate-600 dark:text-slate-400 ml-2">
                      ({pattern.threat_type.replace('_', ' ')})
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline">{pattern.total_threats} threats</Badge>
                    <Badge className={
                      pattern.most_common_severity === 'critical' ? 'bg-red-100 text-red-800' :
                      pattern.most_common_severity === 'high' ? 'bg-orange-100 text-orange-800' :
                      pattern.most_common_severity === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }>
                      {pattern.most_common_severity}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Escalation Patterns */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="h-5 w-5" />
              <span>Escalation Analysis</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics?.escalation_patterns.map((pattern: any, index: number) => (
                <div key={index} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium capitalize">
                      {pattern.threat_type.replace('_', ' ')}
                    </span>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Avg: {pattern.avg_escalation_time_hours.toFixed(1)}h
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex justify-between">
                      <span>Auto:</span>
                      <Badge variant="outline">{pattern.auto_escalations}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Manual:</span>
                      <Badge variant="outline">{pattern.manual_escalations}</Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
