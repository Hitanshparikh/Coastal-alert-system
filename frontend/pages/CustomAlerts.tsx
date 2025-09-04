import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Users, MapPin, Clock, Globe } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';

export default function CustomAlerts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [alertData, setAlertData] = useState({
    title: '',
    message: '',
    alert_type: 'warning' as 'warning' | 'watch' | 'emergency',
    target_mode: 'all' as 'all' | 'selected' | 'location',
    target_subscribers: [] as number[],
    location_filter: {
      latitude: 18.9220,
      longitude: 72.8347,
      radius_km: 10
    },
    scheduled_at: '',
    language_overrides: {} as { [key: number]: string }
  });

  const { data: subscribersData } = useQuery({
    queryKey: ['subscribers'],
    queryFn: () => backend.custom_alerts.getSubscribersList(),
  });

  const { data: campaignHistory } = useQuery({
    queryKey: ['campaigns'],
    queryFn: () => backend.custom_alerts.getCampaignHistory(),
  });

  const sendMutation = useMutation({
    mutationFn: () => {
      const payload: any = {
        title: alertData.title,
        message: alertData.message,
        alert_type: alertData.alert_type,
        language_overrides: alertData.language_overrides
      };

      if (alertData.target_mode === 'selected') {
        payload.target_subscribers = alertData.target_subscribers;
      } else if (alertData.target_mode === 'location') {
        payload.location_filter = alertData.location_filter;
      }

      if (alertData.scheduled_at) {
        payload.scheduled_at = new Date(alertData.scheduled_at);
      }

      return backend.custom_alerts.sendCustomAlert(payload);
    },
    onSuccess: (data) => {
      toast({
        title: data.status === 'scheduled' ? "Alert Scheduled" : "Alert Sent",
        description: data.status === 'scheduled' 
          ? `Alert scheduled for ${data.scheduled_for}`
          : `Alert sent to ${data.sent_count} recipients`,
      });
      
      // Reset form
      setAlertData({
        title: '',
        message: '',
        alert_type: 'warning',
        target_mode: 'all',
        target_subscribers: [],
        location_filter: { latitude: 18.9220, longitude: 72.8347, radius_km: 10 },
        scheduled_at: '',
        language_overrides: {}
      });
      
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (error) => {
      console.error('Custom alert failed:', error);
      toast({
        title: "Alert Failed",
        description: "Could not send custom alert",
        variant: "destructive",
      });
    },
  });

  const toggleSubscriber = (subscriberId: number) => {
    setAlertData(prev => ({
      ...prev,
      target_subscribers: prev.target_subscribers.includes(subscriberId)
        ? prev.target_subscribers.filter(id => id !== subscriberId)
        : [...prev.target_subscribers, subscriberId]
    }));
  };

  const subscribers = subscribersData?.subscribers || [];
  const campaigns = campaignHistory?.campaigns || [];

  const alertTypeColors = {
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    watch: 'bg-blue-100 text-blue-800 border-blue-200',
    emergency: 'bg-red-100 text-red-800 border-red-200'
  };

  const statusColors = {
    draft: 'bg-slate-100 text-slate-800 border-slate-200',
    scheduled: 'bg-blue-100 text-blue-800 border-blue-200',
    sending: 'bg-orange-100 text-orange-800 border-orange-200',
    sent: 'bg-green-100 text-green-800 border-green-200',
    failed: 'bg-red-100 text-red-800 border-red-200'
  };

  return (
    <div className="p-4 lg:p-6 space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Custom Alert Campaigns
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Send targeted alerts to specific subscribers or geographical areas
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alert Configuration */}
        <Card className="premium-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Send className="h-5 w-5" />
              <span>Create Custom Alert</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Alert Title</Label>
                <Input
                  id="title"
                  value={alertData.title}
                  onChange={(e) => setAlertData({...alertData, title: e.target.value})}
                  placeholder="Emergency Alert Title"
                />
              </div>
              <div>
                <Label htmlFor="alert_type">Alert Type</Label>
                <Select 
                  value={alertData.alert_type} 
                  onValueChange={(value: 'warning' | 'watch' | 'emergency') => setAlertData({...alertData, alert_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="watch">👁️ Watch</SelectItem>
                    <SelectItem value="warning">⚠️ Warning</SelectItem>
                    <SelectItem value="emergency">🚨 Emergency</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="message">Alert Message</Label>
              <Textarea
                id="message"
                value={alertData.message}
                onChange={(e) => setAlertData({...alertData, message: e.target.value})}
                placeholder="Enter the alert message that will be sent to recipients..."
                rows={4}
                className="resize-none"
              />
            </div>

            {/* Target Audience */}
            <div>
              <Label>Target Audience</Label>
              <Select 
                value={alertData.target_mode} 
                onValueChange={(value: 'all' | 'selected' | 'location') => setAlertData({...alertData, target_mode: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Subscribers</SelectItem>
                  <SelectItem value="selected">Selected Subscribers</SelectItem>
                  <SelectItem value="location">Location-based</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Location Filter */}
            {alertData.target_mode === 'location' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.0001"
                    value={alertData.location_filter.latitude}
                    onChange={(e) => setAlertData({
                      ...alertData,
                      location_filter: { ...alertData.location_filter, latitude: parseFloat(e.target.value) }
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="0.0001"
                    value={alertData.location_filter.longitude}
                    onChange={(e) => setAlertData({
                      ...alertData,
                      location_filter: { ...alertData.location_filter, longitude: parseFloat(e.target.value) }
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="radius">Radius (km)</Label>
                  <Input
                    id="radius"
                    type="number"
                    value={alertData.location_filter.radius_km}
                    onChange={(e) => setAlertData({
                      ...alertData,
                      location_filter: { ...alertData.location_filter, radius_km: parseFloat(e.target.value) }
                    })}
                  />
                </div>
              </div>
            )}

            {/* Schedule */}
            <div>
              <Label htmlFor="scheduled_at">Schedule (Optional)</Label>
              <Input
                id="scheduled_at"
                type="datetime-local"
                value={alertData.scheduled_at}
                onChange={(e) => setAlertData({...alertData, scheduled_at: e.target.value})}
              />
              <p className="text-xs text-slate-500 mt-1">
                Leave empty to send immediately
              </p>
            </div>

            <div className="flex space-x-2">
              <Button 
                onClick={() => sendMutation.mutate()}
                disabled={sendMutation.isPending || !alertData.title || !alertData.message}
                className="flex-1 premium-gradient-blue"
              >
                <Send className="h-4 w-4 mr-2" />
                {sendMutation.isPending ? 'Sending...' : (alertData.scheduled_at ? 'Schedule Alert' : 'Send Alert')}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Subscriber Selection */}
        {alertData.target_mode === 'selected' && (
          <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Select Subscribers</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {subscribers.map((subscriber: any) => (
                  <div key={subscriber.id} className="flex items-center space-x-2 p-2 border rounded hover:bg-slate-50 dark:hover:bg-slate-800">
                    <Checkbox
                      checked={alertData.target_subscribers.includes(subscriber.id)}
                      onCheckedChange={() => toggleSubscriber(subscriber.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{subscriber.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {subscriber.phone_number || subscriber.email}
                      </p>
                      <div className="flex items-center space-x-1 mt-1">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        <span className="text-xs text-slate-400">
                          {subscriber.latitude.toFixed(3)}, {subscriber.longitude.toFixed(3)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Selected: {alertData.target_subscribers.length} of {subscribers.length} subscribers
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Campaign History */}
        {alertData.target_mode !== 'selected' && (
          <Card className="premium-card">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5" />
                <span>Recent Campaigns</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {campaigns.length === 0 ? (
                <div className="text-center py-8">
                  <Send className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">No campaigns sent yet</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {campaigns.slice(0, 10).map((campaign: any) => (
                    <div key={campaign.id} className="border rounded-lg p-3">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-medium text-sm truncate">{campaign.title}</h4>
                        <Badge className={statusColors[campaign.status as keyof typeof statusColors]}>
                          {campaign.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-2 line-clamp-2">
                        {campaign.message}
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{new Date(campaign.created_at).toLocaleDateString()}</span>
                        {campaign.success_count > 0 && (
                          <span>{campaign.success_count} sent</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
