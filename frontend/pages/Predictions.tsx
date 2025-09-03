import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Brain, TrendingUp, Clock, Target, Activity } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

export default function Predictions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const predictionMutation = useMutation({
    mutationFn: () => backend.predictions.predictThreats(),
    onSuccess: (data) => {
      toast({
        title: "Prediction Analysis Complete",
        description: `Generated ${data.predictions.length} threat predictions`,
      });
      queryClient.setQueryData(['predictions'], data);
    },
    onError: (error) => {
      console.error('Prediction failed:', error);
      toast({
        title: "Prediction Failed",
        description: "Could not generate threat predictions",
        variant: "destructive",
      });
    },
  });

  const predictions = predictionMutation.data;

  const severityColors = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    high: 'bg-orange-100 text-orange-800 border-orange-200',
    critical: 'bg-red-100 text-red-800 border-red-200'
  };

  const timeframeColors = {
    '24h': 'bg-red-100 text-red-800 border-red-200',
    '48h': 'bg-orange-100 text-orange-800 border-orange-200'
  };

  const threatIcons = {
    storm_surge: '🌊',
    algal_bloom: '🦠',
    erosion: '🏔️',
    pollution: '☣️'
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Threat Predictions
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            AI-powered threat prediction using sensor pattern analysis and machine learning
          </p>
        </div>
        <Button 
          onClick={() => predictionMutation.mutate()}
          disabled={predictionMutation.isPending}
          className="flex items-center space-x-2"
        >
          <Brain className="h-4 w-4" />
          <span>
            {predictionMutation.isPending ? 'Analyzing...' : 'Run ML Prediction'}
          </span>
        </Button>
      </div>

      {/* Model Performance */}
      {predictions && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Model Accuracy</CardTitle>
              <Target className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(predictions.model_accuracy * 100)}%</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Historical validation score
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Predictions Generated</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{predictions.predictions.length}</div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Based on current sensor data
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Last Updated</CardTitle>
              <Clock className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Date(predictions.last_updated).toLocaleTimeString()}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {new Date(predictions.last_updated).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Predictions List */}
      {!predictions ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Brain className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
              No Predictions Available
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              Run ML analysis to generate threat predictions based on current sensor patterns.
            </p>
          </CardContent>
        </Card>
      ) : predictions.predictions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Activity className="h-12 w-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
              All Clear
            </h3>
            <p className="text-slate-600 dark:text-slate-400">
              No threats predicted in the next 48 hours based on current sensor patterns.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {predictions.predictions.map((prediction) => (
            <Card key={prediction.prediction_id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <span className="text-2xl">
                      {threatIcons[prediction.threat_type as keyof typeof threatIcons] || '⚠️'}
                    </span>
                    <span className="capitalize">
                      {prediction.threat_type.replace('_', ' ')} Prediction
                    </span>
                  </CardTitle>
                  <div className="flex space-x-2">
                    <Badge className={severityColors[prediction.predicted_severity as keyof typeof severityColors]}>
                      {prediction.predicted_severity.toUpperCase()}
                    </Badge>
                    <Badge className={timeframeColors[prediction.prediction_timeframe as keyof typeof timeframeColors]}>
                      {prediction.prediction_timeframe}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Location</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {prediction.location.area_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500">
                    {prediction.location.latitude.toFixed(4)}, {prediction.location.longitude.toFixed(4)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium">Confidence Score</h4>
                    <span className="text-sm font-medium">
                      {Math.round(prediction.confidence_score * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${prediction.confidence_score * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Contributing Factors</h4>
                  <ul className="space-y-1">
                    {prediction.contributing_factors.map((factor, index) => (
                      <li key={index} className="text-sm text-slate-600 dark:text-slate-400 flex items-start space-x-2">
                        <span className="text-blue-500">•</span>
                        <span>{factor}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Sensor Correlations</h4>
                  <div className="space-y-2">
                    {prediction.sensor_correlations.map((correlation, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded text-sm">
                        <div>
                          <span className="font-medium">Sensor #{correlation.sensor_id}</span>
                          <span className="text-slate-500 dark:text-slate-400 ml-2">
                            ({correlation.parameter})
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant="outline" className="text-xs">
                            {correlation.trend}
                          </Badge>
                          <span className="text-xs">
                            {Math.round(correlation.anomaly_score * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                  <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-2">
                    Recommended Preparations
                  </h4>
                  <ul className="space-y-1">
                    {prediction.recommended_preparations.map((prep, index) => (
                      <li key={index} className="text-sm text-amber-800 dark:text-amber-200 flex items-start space-x-2">
                        <span className="text-amber-500">•</span>
                        <span>{prep}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
