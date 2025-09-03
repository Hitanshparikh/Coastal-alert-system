import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Bell, Phone, Mail, MapPin, Settings } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/use-toast';

export default function Subscribe() {
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    name: '',
    phone_number: '',
    email: '',
    location: {
      latitude: 18.9220,
      longitude: 72.8347,
      address: ''
    },
    preferences: {
      sms_alerts: true,
      email_alerts: false,
      push_alerts: false,
      alert_types: ['warning', 'emergency'] as ('warning' | 'watch' | 'emergency')[]
    }
  });

  const subscribeMutation = useMutation({
    mutationFn: () => backend.subscribers.subscribe(formData),
    onSuccess: (data) => {
      toast({
        title: "Subscription Successful",
        description: data.message,
      });
      // Reset form
      setFormData({
        name: '',
        phone_number: '',
        email: '',
        location: { latitude: 18.9220, longitude: 72.8347, address: '' },
        preferences: {
          sms_alerts: true,
          email_alerts: false,
          push_alerts: false,
          alert_types: ['warning', 'emergency']
        }
      });
    },
    onError: (error) => {
      console.error('Subscription failed:', error);
      toast({
        title: "Subscription Failed",
        description: "Could not subscribe to alerts",
        variant: "destructive",
      });
    },
  });

  const handleAlertTypeChange = (alertType: 'warning' | 'watch' | 'emergency', checked: boolean) => {
    const updatedTypes = checked
      ? [...formData.preferences.alert_types, alertType]
      : formData.preferences.alert_types.filter(type => type !== alertType);
    
    setFormData({
      ...formData,
      preferences: {
        ...formData.preferences,
        alert_types: updatedTypes
      }
    });
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Subscribe to Alerts
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Get notified about coastal threats in your area via SMS, email, or push notifications
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Bell className="h-5 w-5" />
              <span>Alert Subscription</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg">Personal Information</h3>
              
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      id="phone"
                      value={formData.phone_number}
                      onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                      placeholder="+918888888888"
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="your@email.com"
                      className="pl-10"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Location Information */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg flex items-center space-x-2">
                <MapPin className="h-5 w-5" />
                <span>Location</span>
              </h3>
              
              <div>
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.location.address}
                  onChange={(e) => setFormData({
                    ...formData,
                    location: { ...formData.location, address: e.target.value }
                  })}
                  placeholder="Your address (for location-based alerts)"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="0.0001"
                    value={formData.location.latitude}
                    onChange={(e) => setFormData({
                      ...formData,
                      location: { ...formData.location, latitude: parseFloat(e.target.value) }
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
                      location: { ...formData.location, longitude: parseFloat(e.target.value) }
                    })}
                    placeholder="72.8347"
                  />
                </div>
              </div>
            </div>

            {/* Alert Preferences */}
            <div className="space-y-4">
              <h3 className="font-medium text-lg flex items-center space-x-2">
                <Settings className="h-5 w-5" />
                <span>Alert Preferences</span>
              </h3>

              <div className="space-y-3">
                <h4 className="font-medium">Notification Methods</h4>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sms_alerts"
                      checked={formData.preferences.sms_alerts}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        preferences: { ...formData.preferences, sms_alerts: !!checked }
                      })}
                    />
                    <Label htmlFor="sms_alerts">SMS Alerts</Label>
                    <span className="text-sm text-slate-500">(Requires phone number)</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="email_alerts"
                      checked={formData.preferences.email_alerts}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        preferences: { ...formData.preferences, email_alerts: !!checked }
                      })}
                    />
                    <Label htmlFor="email_alerts">Email Alerts</Label>
                    <span className="text-sm text-slate-500">(Requires email address)</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="push_alerts"
                      checked={formData.preferences.push_alerts}
                      onCheckedChange={(checked) => setFormData({
                        ...formData,
                        preferences: { ...formData.preferences, push_alerts: !!checked }
                      })}
                    />
                    <Label htmlFor="push_alerts">Push Notifications</Label>
                    <span className="text-sm text-slate-500">(Mobile app required)</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">Alert Types</h4>
                
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="watch_alerts"
                      checked={formData.preferences.alert_types.includes('watch')}
                      onCheckedChange={(checked) => handleAlertTypeChange('watch', !!checked)}
                    />
                    <Label htmlFor="watch_alerts">👁️ Watch Alerts</Label>
                    <span className="text-sm text-slate-500">(Monitor conditions)</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="warning_alerts"
                      checked={formData.preferences.alert_types.includes('warning')}
                      onCheckedChange={(checked) => handleAlertTypeChange('warning', !!checked)}
                    />
                    <Label htmlFor="warning_alerts">⚠️ Warning Alerts</Label>
                    <span className="text-sm text-slate-500">(Potentially hazardous)</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="emergency_alerts"
                      checked={formData.preferences.alert_types.includes('emergency')}
                      onCheckedChange={(checked) => handleAlertTypeChange('emergency', !!checked)}
                    />
                    <Label htmlFor="emergency_alerts">🚨 Emergency Alerts</Label>
                    <span className="text-sm text-slate-500">(Critical threats)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Validation Message */}
            {!formData.preferences.sms_alerts && !formData.preferences.email_alerts && !formData.preferences.push_alerts && (
              <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                <p className="text-sm text-amber-800 dark:text-amber-200">
                  Please select at least one notification method to receive alerts.
                </p>
              </div>
            )}

            {/* Submit Button */}
            <Button 
              onClick={() => subscribeMutation.mutate()}
              disabled={
                subscribeMutation.isPending || 
                !formData.name ||
                (!formData.phone_number && !formData.email) ||
                (!formData.preferences.sms_alerts && !formData.preferences.email_alerts && !formData.preferences.push_alerts)
              }
              className="w-full"
            >
              {subscribeMutation.isPending ? 'Subscribing...' : 'Subscribe to Alerts'}
            </Button>

            <div className="text-center text-sm text-slate-600 dark:text-slate-400">
              You can update your preferences or unsubscribe at any time by contacting support.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
