import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Satellite, Image, TrendingDown, AlertTriangle } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export default function SatelliteAnalysis() {
  const { toast } = useToast();
  
  const [analysisData, setAnalysisData] = useState({
    image_url: 'https://example.com/satellite-image-2024.jpg',
    location: {
      latitude: 18.9220,
      longitude: 72.8347,
      area_name: 'Mumbai Harbor Coastline'
    },
    capture_date: new Date().toISOString().split('T')[0],
    previous_image_url: 'https://example.com/satellite-image-2023.jpg',
    previous_capture_date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  const analysisMutation = useMutation({
    mutationFn: () => backend.satellite.analyzeSatelliteImagery({
      ...analysisData,
      capture_date: new Date(analysisData.capture_date),
      previous_capture_date: analysisData.previous_capture_date ? new Date(analysisData.previous_capture_date) : undefined
    }),
    onSuccess: (data) => {
      toast({
        title: "Analysis Complete",
        description: data.erosion_detected 
          ? `Erosion detected with ${data.analysis?.severity} severity`
          : "No significant erosion detected",
      });
    },
    onError: (error) => {
      console.error('Satellite analysis failed:', error);
      toast({
        title: "Analysis Failed",
        description: "Could not process satellite imagery",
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

  const analysis = analysisMutation.data;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Satellite Analysis
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Process satellite imagery to detect coastal erosion and shoreline changes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Image className="h-5 w-5" />
              <span>Satellite Imagery Input</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="area_name">Area Name</Label>
              <Input
                id="area_name"
                value={analysisData.location.area_name}
                onChange={(e) => setAnalysisData({
                  ...analysisData,
                  location: { ...analysisData.location, area_name: e.target.value }
                })}
                placeholder="Coastline area name"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="0.0001"
                  value={analysisData.location.latitude}
                  onChange={(e) => setAnalysisData({
                    ...analysisData,
                    location: { ...analysisData.location, latitude: parseFloat(e.target.value) }
                  })}
                />
              </div>
              <div>
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="0.0001"
                  value={analysisData.location.longitude}
                  onChange={(e) => setAnalysisData({
                    ...analysisData,
                    location: { ...analysisData.location, longitude: parseFloat(e.target.value) }
                  })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="image_url">Current Image URL</Label>
              <Input
                id="image_url"
                value={analysisData.image_url}
                onChange={(e) => setAnalysisData({ ...analysisData, image_url: e.target.value })}
                placeholder="https://example.com/satellite-image.jpg"
              />
            </div>

            <div>
              <Label htmlFor="capture_date">Capture Date</Label>
              <Input
                id="capture_date"
                type="date"
                value={analysisData.capture_date}
                onChange={(e) => setAnalysisData({ ...analysisData, capture_date: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="previous_image_url">Previous Image URL (Optional)</Label>
              <Input
                id="previous_image_url"
                value={analysisData.previous_image_url}
                onChange={(e) => setAnalysisData({ ...analysisData, previous_image_url: e.target.value })}
                placeholder="https://example.com/previous-image.jpg"
              />
            </div>

            <div>
              <Label htmlFor="previous_capture_date">Previous Capture Date</Label>
              <Input
                id="previous_capture_date"
                type="date"
                value={analysisData.previous_capture_date}
                onChange={(e) => setAnalysisData({ ...analysisData, previous_capture_date: e.target.value })}
              />
            </div>

            <Button 
              onClick={() => analysisMutation.mutate()}
              disabled={analysisMutation.isPending}
              className="w-full"
            >
              {analysisMutation.isPending ? 'Analyzing Imagery...' : 'Analyze Satellite Imagery'}
            </Button>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Satellite className="h-5 w-5" />
              <span>Analysis Results</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!analysis ? (
              <div className="text-center py-8">
                <Satellite className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">
                  Upload satellite imagery to begin erosion analysis
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Processing Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">#{analysis.analysis_id}</div>
                    <div className="text-sm text-blue-800 dark:text-blue-200">Analysis ID</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{analysis.processing_time_seconds.toFixed(1)}s</div>
                    <div className="text-sm text-green-800 dark:text-green-200">Processing Time</div>
                  </div>
                </div>

                {/* Erosion Detection Status */}
                <div className="text-center p-4 border rounded-lg">
                  {analysis.erosion_detected ? (
                    <div className="text-red-600">
                      <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
                      <h3 className="font-semibold">Erosion Detected</h3>
                      <p className="text-sm">Significant shoreline changes identified</p>
                    </div>
                  ) : (
                    <div className="text-green-600">
                      <TrendingDown className="h-8 w-8 mx-auto mb-2" />
                      <h3 className="font-semibold">No Significant Erosion</h3>
                      <p className="text-sm">Shoreline appears stable</p>
                    </div>
                  )}
                </div>

                {/* Detailed Analysis */}
                {analysis.analysis && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium">Erosion Analysis</h3>
                      <Badge className={severityColors[analysis.analysis.severity]}>
                        {analysis.analysis.severity.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Shoreline Change:</span>
                        <br />
                        <span className="text-red-600">
                          {analysis.analysis.shoreline_change_meters.toFixed(1)}m
                        </span>
                      </div>
                      <div>
                        <span className="font-medium">Erosion Rate:</span>
                        <br />
                        <span>{analysis.analysis.erosion_rate_per_year.toFixed(1)}m/year</span>
                      </div>
                      <div>
                        <span className="font-medium">Affected Area:</span>
                        <br />
                        <span>{analysis.analysis.affected_area_km2.toFixed(2)}km²</span>
                      </div>
                      <div>
                        <span className="font-medium">Confidence:</span>
                        <br />
                        <span>{Math.round(analysis.analysis.confidence_score * 100)}%</span>
                      </div>
                    </div>

                    {/* Change Points */}
                    <div>
                      <h4 className="font-medium mb-2">Erosion Hot Spots</h4>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {analysis.analysis.change_points.slice(0, 5).map((point, index) => (
                          <div key={index} className="flex justify-between items-center p-2 bg-slate-50 dark:bg-slate-800 rounded text-sm">
                            <span>
                              {point.latitude.toFixed(4)}, {point.longitude.toFixed(4)}
                            </span>
                            <span className="text-red-600 font-medium">
                              {point.change_meters.toFixed(1)}m
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Threat Creation Status */}
                {analysis.threat_created && (
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                    <h4 className="font-medium text-orange-900 dark:text-orange-100 mb-1">
                      Threat Alert Created
                    </h4>
                    <p className="text-sm text-orange-800 dark:text-orange-200">
                      A new erosion threat has been automatically created (ID: {analysis.threat_id})
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analysis History */}
      <Card>
        <CardHeader>
          <CardTitle>Previous Analyses</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            Analysis history will be displayed here after multiple runs
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
