import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Eye, Send, Brain } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';

export default function Threats() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedThreat, setSelectedThreat] = useState<any>(null);
  const [alertDialogOpen, setAlertDialogOpen] = useState(false);
  const [alertType, setAlertType] = useState<"warning" | "watch" | "emergency">("warning");
  const [customMessage, setCustomMessage] = useState("");

  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => backend.threat.getDashboardData(),
  });

  const analyzeMutation = useMutation({
    mutationFn: (threatId: number) => backend.threat.analyzeThreat({ threat_id: threatId }),
    onSuccess: (data) => {
      toast({
        title: "Analysis Complete",
        description: "AI analysis has been generated for the threat",
      });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      console.error('Analysis failed:', error);
      toast({
        title: "Analysis Failed",
        description: "Could not generate AI analysis",
        variant: "destructive",
      });
    },
  });

  const alertMutation = useMutation({
    mutationFn: ({ threatId, alertType, customMessage }: { threatId: number; alertType: "warning" | "watch" | "emergency"; customMessage?: string }) =>
      backend.threat.sendAlert({ threat_id: threatId, alert_type: alertType, custom_message: customMessage }),
    onSuccess: (data) => {
      toast({
        title: "Alert Sent",
        description: `Alert sent to ${data.recipients_notified} recipients`,
      });
      setAlertDialogOpen(false);
      setCustomMessage("");
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (error) => {
      console.error('Alert failed:', error);
      toast({
        title: "Alert Failed",
        description: "Could not send alert",
        variant: "destructive",
      });
    },
  });

  const severityColors = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    critical: 'bg-red-100 text-red-800 border-red-200'
  };

  const threatIcons = {
    storm_surge: '🌊',
    algal_bloom: '🦠',
    erosion: '🏔️',
    pollution: '☣️'
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-slate-200 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const threats = dashboardData?.active_threats || [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Threat Management
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Monitor and respond to coastal threats with AI-powered analysis
          </p>
        </div>
      </div>

      {threats.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <AlertTriangle className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
              No Active Threats
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              All coastal areas are currently safe. The system continues monitoring for potential threats.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {threats.map((threat) => (
            <Card key={threat.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <span className="text-2xl">
                      {threatIcons[threat.type as keyof typeof threatIcons] || '⚠️'}
                    </span>
                    <span className="capitalize">
                      {threat.type.replace('_', ' ')} Threat
                    </span>
                  </CardTitle>
                  <Badge className={severityColors[threat.severity as keyof typeof severityColors]}>
                    {threat.severity.toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-slate-700 dark:text-slate-300 mb-2">
                    {threat.description}
                  </p>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Location:</span>
                      <br />
                      {threat.latitude.toFixed(4)}, {threat.longitude.toFixed(4)}
                    </div>
                    <div>
                      <span className="font-medium">Radius:</span>
                      <br />
                      {threat.radius_km} km
                    </div>
                    <div>
                      <span className="font-medium">Confidence:</span>
                      <br />
                      {Math.round(threat.confidence_score * 100)}%
                    </div>
                    <div>
                      <span className="font-medium">Detected:</span>
                      <br />
                      {new Date(threat.predicted_at).toLocaleString()}
                    </div>
                  </div>
                </div>

                {threat.ai_analysis && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                      AI Analysis
                    </h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      {threat.ai_analysis}
                    </p>
                  </div>
                )}

                {threat.recommendations && (
                  <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                    <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-2">
                      Recommendations
                    </h4>
                    <p className="text-sm text-amber-800 dark:text-amber-200">
                      {threat.recommendations}
                    </p>
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedThreat(threat)}
                    className="flex items-center space-x-1"
                  >
                    <Eye className="h-4 w-4" />
                    <span>View Details</span>
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => analyzeMutation.mutate(threat.id)}
                    disabled={analyzeMutation.isPending}
                    className="flex items-center space-x-1"
                  >
                    <Brain className="h-4 w-4" />
                    <span>
                      {analyzeMutation.isPending ? 'Analyzing...' : 'AI Analysis'}
                    </span>
                  </Button>

                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setSelectedThreat(threat);
                      setAlertDialogOpen(true);
                    }}
                    className="flex items-center space-x-1"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Alert</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Threat Details Dialog */}
      <Dialog open={!!selectedThreat && !alertDialogOpen} onOpenChange={() => setSelectedThreat(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <span className="text-2xl">
                {selectedThreat && threatIcons[selectedThreat.type as keyof typeof threatIcons]}
              </span>
              <span>Threat Details</span>
            </DialogTitle>
          </DialogHeader>
          {selectedThreat && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Type</label>
                  <p className="capitalize">{selectedThreat.type.replace('_', ' ')}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Severity</label>
                  <Badge className={severityColors[selectedThreat.severity as keyof typeof severityColors]}>
                    {selectedThreat.severity.toUpperCase()}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Coordinates</label>
                  <p>{selectedThreat.latitude.toFixed(6)}, {selectedThreat.longitude.toFixed(6)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Impact Radius</label>
                  <p>{selectedThreat.radius_km} kilometers</p>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium">Description</label>
                <p className="mt-1">{selectedThreat.description}</p>
              </div>

              {selectedThreat.ai_analysis && (
                <div>
                  <label className="text-sm font-medium">AI Analysis</label>
                  <div className="mt-1 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-blue-800 dark:text-blue-200">
                      {selectedThreat.ai_analysis}
                    </p>
                  </div>
                </div>
              )}

              {selectedThreat.recommendations && (
                <div>
                  <label className="text-sm font-medium">Recommendations</label>
                  <div className="mt-1 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                    <p className="text-amber-800 dark:text-amber-200">
                      {selectedThreat.recommendations}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Dialog */}
      <Dialog open={alertDialogOpen} onOpenChange={setAlertDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Emergency Alert</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Alert Type</label>
              <Select value={alertType} onValueChange={(value: "warning" | "watch" | "emergency") => setAlertType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="warning">⚠️ Warning</SelectItem>
                  <SelectItem value="watch">👁️ Watch</SelectItem>
                  <SelectItem value="emergency">🚨 Emergency</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium">Custom Message (Optional)</label>
              <Textarea
                value={customMessage}
                onChange={(e) => setCustomMessage(e.target.value)}
                placeholder="Add any additional information for the alert..."
                rows={3}
              />
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={() => selectedThreat && alertMutation.mutate({
                  threatId: selectedThreat.id,
                  alertType,
                  customMessage: customMessage || undefined
                })}
                disabled={alertMutation.isPending}
                className="flex-1"
              >
                {alertMutation.isPending ? 'Sending...' : 'Send Alert'}
              </Button>
              <Button
                variant="outline"
                onClick={() => setAlertDialogOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
