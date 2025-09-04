import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TestTube, Send, CheckCircle, XCircle, Phone, Mail } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export default function TestAlerts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [testData, setTestData] = useState({
    alert_type: 'sms' as 'sms' | 'email' | 'push',
    test_message: 'This is a test alert to verify the emergency notification system is working correctly.',
    recipient_phones: [''],
    recipient_emails: ['']
  });

  const { data: testHistory } = useQuery({
    queryKey: ['testHistory'],
    queryFn: () => backend.testing.getTestHistory(),
  });

  const testMutation = useMutation({
    mutationFn: () => backend.testing.sendTestAlert({
      alert_type: testData.alert_type,
      test_message: testData.test_message,
      recipient_phones: testData.alert_type === 'sms' ? testData.recipient_phones.filter(p => p.trim()) : [],
      recipient_emails: testData.alert_type === 'email' ? testData.recipient_emails.filter(e => e.trim()) : []
    }),
    onSuccess: (data) => {
      toast({
        title: "Test Alert Sent",
        description: `${data.success_count}/${data.total_sent} alerts delivered successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ['testHistory'] });
    },
    onError: (error) => {
      console.error('Test alert failed:', error);
      toast({
        title: "Test Failed",
        description: "Could not send test alerts",
        variant: "destructive",
      });
    },
  });

  const addRecipient = (type: 'phone' | 'email') => {
    if (type === 'phone') {
      setTestData(prev => ({
        ...prev,
        recipient_phones: [...prev.recipient_phones, '']
      }));
    } else {
      setTestData(prev => ({
        ...prev,
        recipient_emails: [...prev.recipient_emails, '']
      }));
    }
  };

  const updateRecipient = (type: 'phone' | 'email', index: number, value: string) => {
    if (type === 'phone') {
      const updated = [...testData.recipient_phones];
      updated[index] = value;
      setTestData(prev => ({ ...prev, recipient_phones: updated }));
    } else {
      const updated = [...testData.recipient_emails];
      updated[index] = value;
      setTestData(prev => ({ ...prev, recipient_emails: updated }));
    }
  };

  const removeRecipient = (type: 'phone' | 'email', index: number) => {
    if (type === 'phone') {
      const updated = testData.recipient_phones.filter((_, i) => i !== index);
      setTestData(prev => ({ ...prev, recipient_phones: updated.length ? updated : [''] }));
    } else {
      const updated = testData.recipient_emails.filter((_, i) => i !== index);
      setTestData(prev => ({ ...prev, recipient_emails: updated.length ? updated : [''] }));
    }
  };

  const tests = testHistory?.tests || [];

  return (
    <div className="p-4 lg:p-6 space-y-6 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Test Alert System
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Verify SMS and email delivery systems before actual emergencies
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Test Configuration */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <TestTube className="h-5 w-5" />
              <span>Send Test Alert</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="alert_type">Alert Type</Label>
              <Select 
                value={testData.alert_type} 
                onValueChange={(value: 'sms' | 'email' | 'push') => setTestData({...testData, alert_type: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sms">SMS Messages</SelectItem>
                  <SelectItem value="email">Email Alerts</SelectItem>
                  <SelectItem value="push">Push Notifications</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="test_message">Test Message</Label>
              <Textarea
                id="test_message"
                value={testData.test_message}
                onChange={(e) => setTestData({...testData, test_message: e.target.value})}
                placeholder="Enter test message content..."
                rows={3}
                className="resize-none"
              />
            </div>

            {/* SMS Recipients */}
            {testData.alert_type === 'sms' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Phone Numbers</Label>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => addRecipient('phone')}
                  >
                    Add Number
                  </Button>
                </div>
                <div className="space-y-2">
                  {testData.recipient_phones.map((phone, index) => (
                    <div key={index} className="flex space-x-2">
                      <div className="relative flex-1">
                        <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          value={phone}
                          onChange={(e) => updateRecipient('phone', index, e.target.value)}
                          placeholder="+918888888888"
                          className="pl-10"
                        />
                      </div>
                      {testData.recipient_phones.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeRecipient('phone', index)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Email Recipients */}
            {testData.alert_type === 'email' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Email Addresses</Label>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={() => addRecipient('email')}
                  >
                    Add Email
                  </Button>
                </div>
                <div className="space-y-2">
                  {testData.recipient_emails.map((email, index) => (
                    <div key={index} className="flex space-x-2">
                      <div className="relative flex-1">
                        <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          value={email}
                          onChange={(e) => updateRecipient('email', index, e.target.value)}
                          placeholder="test@example.com"
                          type="email"
                          className="pl-10"
                        />
                      </div>
                      {testData.recipient_emails.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeRecipient('email', index)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Button 
              onClick={() => testMutation.mutate()}
              disabled={testMutation.isPending}
              className="w-full premium-gradient-blue"
            >
              <Send className="h-4 w-4 mr-2" />
              {testMutation.isPending ? 'Sending Test...' : 'Send Test Alert'}
            </Button>

            {testData.alert_type === 'push' && (
              <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Push notification tests will be sent to all registered devices with push notifications enabled.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Test Results */}
        <Card className="premium-card">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5" />
              <span>Test History</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tests.length === 0 ? (
              <div className="text-center py-8">
                <TestTube className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                  No Tests Performed
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  Send your first test alert to verify the system is working
                </p>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {tests.map((test: any) => (
                  <div key={test.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="font-medium capitalize">{test.alert_type} Test</span>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {new Date(test.sent_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          {test.success_count}
                        </Badge>
                        {test.failure_count > 0 && (
                          <Badge className="bg-red-100 text-red-800">
                            <XCircle className="h-3 w-3 mr-1" />
                            {test.failure_count}
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">
                      {test.test_message}
                    </p>
                    
                    {test.results && (
                      <div className="space-y-1">
                        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400">
                          Delivery Results:
                        </h4>
                        <div className="max-h-20 overflow-y-auto space-y-1">
                          {test.results.slice(0, 5).map((result: any, index: number) => (
                            <div key={index} className="flex items-center justify-between text-xs">
                              <span className="truncate">{result.recipient}</span>
                              <span className={`flex items-center ${
                                result.status === 'success' ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {result.status === 'success' ? (
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                ) : (
                                  <XCircle className="h-3 w-3 mr-1" />
                                )}
                                {result.status}
                              </span>
                            </div>
                          ))}
                          {test.results.length > 5 && (
                            <div className="text-xs text-slate-500 text-center">
                              +{test.results.length - 5} more results
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
