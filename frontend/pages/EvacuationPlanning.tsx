import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Route, Users, Clock, AlertCircle, Navigation } from 'lucide-react';
import backend from '~backend/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

interface PopulationZone {
  zone_name: string;
  latitude: number;
  longitude: number;
  population_count: number;
}

export default function EvacuationPlanning() {
  const { toast } = useToast();
  const [threatId, setThreatId] = useState<number>(1);
  const [populationZones, setPopulationZones] = useState<PopulationZone[]>([
    {
      zone_name: "Mumbai Harbor District",
      latitude: 18.9220,
      longitude: 72.8347,
      population_count: 2500
    },
    {
      zone_name: "Coastal Village A",
      latitude: 18.9150,
      longitude: 72.8400,
      population_count: 800
    }
  ]);

  const evacuationMutation = useMutation({
    mutationFn: () => backend.evacuation.calculateEvacuationRoute({
      threat_id: threatId,
      population_zones: populationZones
    }),
    onSuccess: (data) => {
      toast({
        title: "Evacuation Plan Generated",
        description: `Plan created for ${data.total_population} people with ${data.evacuation_routes.length} routes`,
      });
    },
    onError: (error) => {
      console.error('Evacuation planning failed:', error);
      toast({
        title: "Planning Failed",
        description: "Could not generate evacuation plan",
        variant: "destructive",
      });
    },
  });

  const addZone = () => {
    setPopulationZones([...populationZones, {
      zone_name: "",
      latitude: 0,
      longitude: 0,
      population_count: 0
    }]);
  };

  const updateZone = (index: number, field: keyof PopulationZone, value: string | number) => {
    const updated = [...populationZones];
    updated[index] = { ...updated[index], [field]: value };
    setPopulationZones(updated);
  };

  const removeZone = (index: number) => {
    setPopulationZones(populationZones.filter((_, i) => i !== index));
  };

  const evacuationPlan = evacuationMutation.data;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            Evacuation Planning
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">
            Generate optimal evacuation routes based on threat location and population density
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5" />
              <span>Population Zones</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="threatId">Threat ID</Label>
              <Input
                id="threatId"
                type="number"
                value={threatId}
                onChange={(e) => setThreatId(parseInt(e.target.value))}
                className="mt-1"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">Population Zones</h3>
                <Button onClick={addZone} size="sm" variant="outline">
                  Add Zone
                </Button>
              </div>

              {populationZones.map((zone, index) => (
                <div key={index} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Zone {index + 1}</h4>
                    <Button 
                      onClick={() => removeZone(index)} 
                      size="sm" 
                      variant="destructive"
                    >
                      Remove
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Zone Name</Label>
                      <Input
                        value={zone.zone_name}
                        onChange={(e) => updateZone(index, 'zone_name', e.target.value)}
                        placeholder="Zone name"
                      />
                    </div>
                    <div>
                      <Label>Population</Label>
                      <Input
                        type="number"
                        value={zone.population_count}
                        onChange={(e) => updateZone(index, 'population_count', parseInt(e.target.value))}
                        placeholder="Population count"
                      />
                    </div>
                    <div>
                      <Label>Latitude</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={zone.latitude}
                        onChange={(e) => updateZone(index, 'latitude', parseFloat(e.target.value))}
                        placeholder="Latitude"
                      />
                    </div>
                    <div>
                      <Label>Longitude</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={zone.longitude}
                        onChange={(e) => updateZone(index, 'longitude', parseFloat(e.target.value))}
                        placeholder="Longitude"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Button 
              onClick={() => evacuationMutation.mutate()}
              disabled={evacuationMutation.isPending || populationZones.length === 0}
              className="w-full"
            >
              {evacuationMutation.isPending ? 'Generating Plan...' : 'Generate Evacuation Plan'}
            </Button>
          </CardContent>
        </Card>

        {/* Evacuation Plan Results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Route className="h-5 w-5" />
              <span>Evacuation Plan</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!evacuationPlan ? (
              <div className="text-center py-8">
                <Navigation className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-500 dark:text-slate-400">
                  Generate an evacuation plan to see routes and safe zones
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Plan Summary */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{evacuationPlan.total_population}</div>
                    <div className="text-sm text-blue-800 dark:text-blue-200">Total Population</div>
                  </div>
                  <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{evacuationPlan.estimated_completion_time}</div>
                    <div className="text-sm text-green-800 dark:text-green-200">Minutes</div>
                  </div>
                </div>

                {/* Safe Zones */}
                <div>
                  <h3 className="font-medium mb-3">Safe Zones</h3>
                  <div className="space-y-2">
                    {evacuationPlan.safe_zones.map((zone, index) => (
                      <div key={index} className="flex items-center justify-between p-2 border rounded">
                        <span className="font-medium">{zone.name}</span>
                        <Badge variant="outline">{zone.capacity} capacity</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Evacuation Routes */}
                <div>
                  <h3 className="font-medium mb-3">Evacuation Routes</h3>
                  <div className="space-y-3">
                    {evacuationPlan.evacuation_routes.map((route, index) => (
                      <div key={index} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">{route.zone_name}</span>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="flex items-center space-x-1">
                              <Clock className="h-3 w-3" />
                              <span>{route.estimated_time_minutes}min</span>
                            </Badge>
                            <Badge variant="outline" className="flex items-center space-x-1">
                              <Users className="h-3 w-3" />
                              <span>{route.capacity}</span>
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="text-sm space-y-1">
                          {route.route_points.map((point, pointIndex) => (
                            <div key={pointIndex} className="flex items-start space-x-2">
                              <span className="text-slate-400">{pointIndex + 1}.</span>
                              <span>{point.instruction}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Critical Instructions */}
                <div>
                  <h3 className="font-medium mb-3 flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    <span>Critical Instructions</span>
                  </h3>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                    <ul className="space-y-1 text-sm">
                      {evacuationPlan.critical_instructions.map((instruction, index) => (
                        <li key={index} className="flex items-start space-x-2">
                          <span className="text-orange-500">•</span>
                          <span>{instruction}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
