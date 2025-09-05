import React, { useRef, useEffect, useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const CameraViewfinder = ({ 
  onScanSuccess = () => {},
  onScanError = () => {},
  isScanning = false,
  className = ""
}) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    initializeCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const initializeCamera = async () => {
    try {
      setIsInitializing(true);
      setCameraError(null);

      // Check if camera is available
      const devices = await navigator.mediaDevices?.enumerateDevices();
      const videoDevices = devices?.filter(device => device?.kind === 'videoinput');
      
      if (videoDevices?.length === 0) {
        throw new Error('Aucune caméra détectée sur cet appareil');
      }

      // Request camera access with back camera preference
      const constraints = {
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      };

      const mediaStream = await navigator.mediaDevices?.getUserMedia(constraints);
      setStream(mediaStream);
      setHasCamera(true);

      if (videoRef?.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef?.current?.play();
      }
    } catch (error) {
      console.error('Camera initialization error:', error);
      setHasCamera(false);
      setCameraError(error?.message || 'Impossible d\'accéder à la caméra');
    } finally {
      setIsInitializing(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream?.getTracks()?.forEach(track => track?.stop());
      setStream(null);
    }
  };

  const switchCamera = async () => {
    stopCamera();
    
    try {
      const constraints = {
        video: {
          facingMode: stream?.getVideoTracks()?.[0]?.getSettings()?.facingMode === 'environment' ?'user' :'environment'
        }
      };

      const newStream = await navigator.mediaDevices?.getUserMedia(constraints);
      setStream(newStream);

      if (videoRef?.current) {
        videoRef.current.srcObject = newStream;
        videoRef?.current?.play();
      }
    } catch (error) {
      console.error('Camera switch error:', error);
      onScanError('Impossible de changer de caméra');
    }
  };

  const retryCamera = () => {
    initializeCamera();
  };

  if (isInitializing) {
    return (
      <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
        <div className="flex items-center justify-center h-full min-h-96">
          <div className="text-center text-white">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-lg font-medium">Initialisation de la caméra...</p>
            <p className="text-sm opacity-75 mt-2">Veuillez autoriser l'accès à la caméra</p>
          </div>
        </div>
      </div>
    );
  }

  if (!hasCamera || cameraError) {
    return (
      <div className={`relative bg-muted rounded-lg overflow-hidden ${className}`}>
        <div className="flex items-center justify-center h-full min-h-96">
          <div className="text-center p-6">
            <div className="w-16 h-16 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Icon name="CameraOff" size={32} className="text-error" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Caméra indisponible</h3>
            <p className="text-muted-foreground mb-4 max-w-sm">
              {cameraError || 'Impossible d\'accéder à la caméra. Utilisez la sélection manuelle ci-dessous.'}
            </p>
            <Button variant="outline" onClick={retryCamera} iconName="RefreshCw">
              Réessayer
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        autoPlay
        playsInline
        muted
      />
      
      {/* Canvas for QR processing (hidden) */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Scanning Overlay */}
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Scanning Frame */}
        <div className="relative w-64 h-64">
          {/* Corner Borders */}
          <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-white rounded-tl-lg"></div>
          <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-white rounded-tr-lg"></div>
          <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-white rounded-bl-lg"></div>
          <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-white rounded-br-lg"></div>
          
          {/* Scanning Animation */}
          {isScanning && (
            <div className="absolute inset-0 border-2 border-primary rounded-lg animate-pulse">
              <div className="absolute top-0 left-0 right-0 h-1 bg-primary animate-pulse"></div>
            </div>
          )}
          
          {/* Center Target */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-4 h-4 border-2 border-white rounded-full bg-white/20"></div>
          </div>
        </div>
      </div>

      {/* Controls Overlay */}
      <div className="absolute top-4 right-4 flex space-x-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={switchCamera}
          className="bg-black/50 text-white hover:bg-black/70"
        >
          <Icon name="RotateCcw" size={20} />
        </Button>
      </div>

      {/* Instructions */}
      <div className="absolute bottom-4 left-4 right-4">
        <div className="bg-black/70 rounded-lg p-3 text-center">
          <p className="text-white text-sm font-medium">
            {isScanning ? 'Scan en cours...' : 'Positionnez le QR code dans le cadre'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default CameraViewfinder;