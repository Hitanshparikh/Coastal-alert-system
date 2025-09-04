import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import backend from '~backend/client';

interface PhotoUploadProps {
  onPhotosChange: (photoUrls: string[]) => void;
  maxPhotos?: number;
}

export default function PhotoUpload({ onPhotosChange, maxPhotos = 3 }: PhotoUploadProps) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyses, setAnalyses] = useState<{ [url: string]: any }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    for (const file of files) {
      if (photos.length >= maxPhotos) {
        toast({
          title: "Photo limit reached",
          description: `Maximum ${maxPhotos} photos allowed`,
          variant: "destructive",
        });
        break;
      }

      await uploadPhoto(file);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);

    try {
      // Convert to base64
      const base64 = await fileToBase64(file);
      
      // Upload to backend
      const result = await backend.photos.uploadPhoto({
        photo_data: base64,
        filename: file.name,
        content_type: file.type
      });

      const newPhotos = [...photos, result.photo_url];
      setPhotos(newPhotos);
      onPhotosChange(newPhotos);

      // Store analysis if available
      if (result.analysis) {
        setAnalyses(prev => ({
          ...prev,
          [result.photo_url]: result.analysis
        }));

        // Show analysis notification
        toast({
          title: "Photo Analyzed",
          description: result.analysis.description,
        });
      }

    } catch (error) {
      console.error('Photo upload failed:', error);
      toast({
        title: "Upload Failed",
        description: "Could not upload photo",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
    });
  };

  const removePhoto = (photoUrl: string) => {
    const newPhotos = photos.filter(url => url !== photoUrl);
    setPhotos(newPhotos);
    onPhotosChange(newPhotos);
    
    // Remove analysis
    setAnalyses(prev => {
      const updated = { ...prev };
      delete updated[photoUrl];
      return updated;
    });
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const severityColors = {
    low: 'bg-green-100 text-green-800 border-green-200',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    high: 'bg-red-100 text-red-800 border-red-200'
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Photos ({photos.length}/{maxPhotos})</h4>
        {photos.length < maxPhotos && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={triggerFileInput}
            disabled={uploading}
            className="flex items-center space-x-2"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            <span>Add Photo</span>
          </Button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {photos.map((photoUrl, index) => {
            const analysis = analyses[photoUrl];
            
            return (
              <div key={index} className="relative border rounded-lg overflow-hidden">
                <img
                  src={photoUrl}
                  alt={`Uploaded photo ${index + 1}`}
                  className="w-full h-48 object-cover"
                />
                
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => removePhoto(photoUrl)}
                >
                  <X className="h-4 w-4" />
                </Button>

                {analysis && (
                  <div className="p-3 bg-white dark:bg-slate-800">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">AI Analysis</span>
                      <Badge className={severityColors[analysis.severity_assessment as keyof typeof severityColors]}>
                        {analysis.severity_assessment}
                      </Badge>
                    </div>
                    
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                      {analysis.description}
                    </p>
                    
                    {analysis.threat_indicators.length > 0 && (
                      <div>
                        <span className="text-xs font-medium">Threats Detected:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {analysis.threat_indicators.slice(0, 3).map((indicator: string, i: number) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {indicator}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="mt-2 text-xs text-slate-500">
                      Confidence: {Math.round(analysis.confidence_score * 100)}%
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Area */}
      {photos.length === 0 && !uploading && (
        <div
          onClick={triggerFileInput}
          className="border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 transition-colors"
        >
          <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Click to upload photos or drag and drop
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Images will be analyzed by AI for threat detection
          </p>
        </div>
      )}

      {uploading && (
        <div className="flex items-center justify-center p-4">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span className="text-sm">Uploading and analyzing photo...</span>
        </div>
      )}
    </div>
  );
}
