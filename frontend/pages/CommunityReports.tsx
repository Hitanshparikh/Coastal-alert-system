import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Camera, MapPin, Clock, AlertTriangle } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export default function CommunityReports() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    reporter_name: '',
    reporter_contact: '',
    location: {
      latitude: 0,
      longitude: 0,
      description: ''
    },
    observation_type: 'other' as any,
    description: '',
    severity_estimate: 'low' as any,
    timestamp: new Date()
  });

  const { data: reportsData, isLoading } = useQuery({
    queryKey: ['communityReports'],
    queryFn: () => backend.reports.getCommunityReports({}),
  });

  const submitMutation = useMutation({
    mutationFn: () => backend.reports.submitCommunityReport(formData),
    onSuccess: (data) => {
      toast({
        title: "Report Submitted",
        description: data.message,
      });
      setShowForm(false);
      setFormData({
        reporter_name: '',
        reporter_contact: '',
        location: { latitude: 0, longitude: 0, description: '' },
        observation_type: 'other',
        description: '',
        severity_estimate: 'low',
        timestamp: new Date()
      });
      queryClient.invalidateQueries({ queryKey: ['communityReports'] });
    },
    onError: (error) => {
      console.error('Report submission failed:', error);
      toast({
        title: "Submission Failed",
        description: "Could not submit report",
        variant: "destructive",
      });
    },
  });

  const observationTypes = {
    water_discoloration: 'Water Discoloration',
    unusual_waves: 'Unusual Waves',
    debris: 'Debris/Pollution',
    erosion: 'Coastal Erosion',
    pollution: 'Water Pollution',
    other: 'Other'
  };

  const priorityColors = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    urgent: 'bg-red-100 text-red-800 border-red-200'
  };

  const statusColors = {
    submitted: 'bg-blue-100 text-blue-800 border-blue-200',
    validated: 'bg-green-100 text-green-800 border-green-200',
    investigating: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    resolved: 'bg-slate-100 text-slate-800 border-slate-200'
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const reports = reportsData?.reports || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Community Reports
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Report unusual coastal conditions and track community observations
          </p>
        </div>
        <Button 
          onClick={() => setShowForm(!showForm)}
          className="flex items-center space-x-2"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Submit Report</span>
        </Button>
      </div>

      {/* Report Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Submit Community Report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reporter_name">Your Name</Label>
                <Input
                  id="reporter_name"
                  value={formData.reporter_name}
                  onChange={(e) => setFormData({...formData, reporter_name: e.target.value})}
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <Label htmlFor="reporter_contact">Contact Information</Label>
                <Input
                  id="reporter_contact"
                  value={formData.reporter_contact}
                  onChange={(e) => setFormData({...formData, reporter_contact: e.target.value})}
                  placeholder="Phone number or email"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="0.0001"
                  value={formData.location.latitude}
                  onChange={(e) => setFormData({
                    ...formData, 
                    location: {...formData.location, latitude: parseFloat(e.target.value)}
                  })}
                  placeholder="18.9220"
                />
              </div>
              <div>
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="0.0001"
                  value={formData.location.longitude}
                  onChange={(e) => setFormData({
                    ...formData, 
                    location: {...formData.location, longitude: parseFloat(e.target.value)}
                  })}
                  placeholder="72.8347"
                />
              </div>
              <div>
                <Label htmlFor="location_desc">Location Description</Label>
                <Input
                  id="location_desc"
                  value={formData.location.description}
                  onChange={(e) => setFormData({
                    ...formData, 
                    location: {...formData.location, description: e.target.value}
                  })}
                  placeholder="Near Mumbai Harbor"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="observation_type">Observation Type</Label>
                <Select 
                  value={formData.observation_type} 
                  onValueChange={(value: any) => setFormData({...formData, observation_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(observationTypes).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="severity">Severity Estimate</Label>
                <Select 
                  value={formData.severity_estimate} 
                  onValueChange={(value: any) => setFormData({...formData, severity_estimate: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Describe what you observed in detail..."
                rows={4}
              />
            </div>

            <div className="flex space-x-2">
              <Button 
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isPending}
                className="flex-1"
              >
                {submitMutation.isPending ? 'Submitting...' : 'Submit Report'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reports List */}
      <div className="space-y-4">
        {reports.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <MessageSquare className="h-12 w-12 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                No Community Reports
              </h3>
              <p className="text-slate-600 dark:text-slate-400">
                Be the first to report coastal conditions in your area.
              </p>
            </CardContent>
          </Card>
        ) : (
          reports.map((report) => (
            <Card key={report.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {observationTypes[report.observation_type as keyof typeof observationTypes]}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Reported by {report.reporter_name}
                    </p>
                  </div>
                  <div className="flex flex-col space-y-2">
                    <Badge className={statusColors[report.status as keyof typeof statusColors]}>
                      {report.status.toUpperCase()}
                    </Badge>
                    <Badge className={priorityColors[report.priority as keyof typeof priorityColors]}>
                      {report.priority.toUpperCase()} PRIORITY
                    </Badge>
                  </div>
                </div>

                <p className="text-slate-700 dark:text-slate-300 mb-4">
                  {report.description}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span className="text-sm">
                      {report.latitude.toFixed(4)}, {report.longitude.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-slate-400" />
                    <span className="text-sm">
                      {new Date(report.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 text-slate-400" />
                    <span className="text-sm capitalize">
                      {report.severity_estimate} severity
                    </span>
                  </div>
                </div>

                {report.location_description && (
                  <div className="mb-4">
                    <span className="text-sm font-medium">Location: </span>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {report.location_description}
                    </span>
                  </div>
                )}

                {report.ai_assessment && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                      AI Assessment
                    </h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      {report.ai_assessment}
                    </p>
                    {report.validation_score && (
                      <div className="mt-2">
                        <span className="text-xs text-blue-600 dark:text-blue-400">
                          Confidence: {Math.round(report.validation_score * 100)}%
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
