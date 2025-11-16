/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Spinner from './Spinner';
import { analyzeAndExtractProduct } from '../services/geminiService';

interface CameraAnalyzerProps {
  isOpen: boolean;
  onClose: () => void;
  onProductAnalyzed: (file: File) => void;
}

const CloseIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const ShutterIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"></path>
    </svg>
);

const CameraAnalyzer: React.FC<CameraAnalyzerProps> = ({ isOpen, onClose, onProductAnalyzed }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  // FIX: Initialize useRef with null and specify number type for interval ID.
  // The uninitialized ref with a generic type was likely causing the downstream TypeScript error.
  const countdownIntervalRef = useRef<number | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  }, []);
  
  const cleanup = useCallback(() => {
    stopCamera();
    setError(null);
    setIsAnalyzing(false);
    // FIX: Check against null to avoid issues if timer ID is 0.
    if (countdownIntervalRef.current !== null) {
        clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
    }
    setCountdown(null);
  }, [stopCamera]);

  const handleClose = useCallback(() => {
    cleanup();
    onClose();
  }, [cleanup, onClose]);

  const startCamera = useCallback(async () => {
    // Clean up previous state before starting
    cleanup(); 
    try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        streamRef.current = mediaStream;
        if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
        }
        setIsCameraActive(true);
    } catch (err) {
        console.error("Error accessing camera:", err);
        setError("Could not access the camera. Please check your browser permissions.");
    }
  }, [cleanup]);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      cleanup();
    }
    // The functions are stable due to useCallback with empty/stable dependency arrays
    // so this effect only re-runs when `isOpen` changes.
  }, [isOpen, startCamera, cleanup]);

  const handleCaptureAndAnalyze = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setError(null);

    setCountdown(3);
    countdownIntervalRef.current = window.setInterval(() => {
        setCountdown(prev => (prev !== null && prev > 1) ? prev - 1 : null);
    }, 1000);

    setTimeout(async () => {
        // FIX: Check against null to avoid issues if timer ID is 0, and clear the ref.
        if (countdownIntervalRef.current !== null) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
        setCountdown(null);

        setIsAnalyzing(true);
        const video = videoRef.current!;
        const canvas = canvasRef.current!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        if (!context) {
            setError('Failed to capture image.');
            setIsAnalyzing(false);
            return;
        }
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        stopCamera();

        canvas.toBlob(async (blob) => {
            if (!blob) {
                setError('Failed to convert capture to blob.');
                setIsAnalyzing(false);
                return;
            }
            try {
                const file = new File([blob], `capture-${Date.now()}.jpg`, { type: 'image/jpeg' });
                const analyzedFile = await analyzeAndExtractProduct(file);
                onProductAnalyzed(analyzedFile);
                // The parent will call onClose which triggers cleanup
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
                setError(`Analysis failed: ${errorMessage}`);
            } finally {
                setIsAnalyzing(false);
            }
        }, 'image/jpeg', 0.95);

    }, 3000);
  }, [onProductAnalyzed, stopCamera]);

  if (!isOpen) {
    return null;
  }
  
  const resetAnalyzer = () => {
    // startCamera calls cleanup internally, so no need to call it here.
    startCamera();
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4 animate-fade-in"
      onClick={handleClose}
      aria-modal="true"
      role="dialog"
    >
      <div 
        className="bg-black rounded-xl w-full max-w-4xl max-h-[90vh] p-4 md:p-6 relative flex flex-col"
        onClick={e => e.stopPropagation()}
        role="document"
      >
        <button 
          onClick={handleClose}
          className="absolute top-4 right-4 text-white hover:text-zinc-300 transition-colors z-30"
          aria-label="Close camera view"
        >
          <CloseIcon />
        </button>
        <div className="text-center mb-4 flex-shrink-0">
          <h2 className="text-2xl font-extrabold text-white">Scan Product with AI</h2>
          <p className="text-zinc-400">Point your camera at a single product and capture.</p>
        </div>
        
        <div className="relative w-full flex-grow rounded-lg overflow-hidden bg-zinc-900 flex items-center justify-center">
            <video 
                ref={videoRef} 
                autoPlay 
                playsInline
                className="w-full h-full object-contain"
                aria-label="Live camera feed"
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Overlays */}
            {isAnalyzing && (
                <div className="absolute inset-0 bg-black bg-opacity-70 flex flex-col items-center justify-center text-white z-20">
                    <Spinner />
                    <p className="mt-4 text-xl">AI is analyzing your product...</p>
                </div>
            )}
            {countdown !== null && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center text-white z-20">
                    <div className="text-9xl font-bold animate-ping">{countdown}</div>
                </div>
            )}
            {error && (
                <div className="absolute inset-0 bg-red-900 bg-opacity-80 flex flex-col items-center justify-center text-white text-center p-4 z-20">
                    <h3 className="text-2xl font-bold mb-2">Something went wrong</h3>
                    <p className="mb-4">{error}</p>
                    <button
                        onClick={resetAnalyzer}
                        className="bg-white text-red-900 font-bold py-2 px-6 rounded-lg transition-colors hover:bg-zinc-200"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {!isCameraActive && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
                    <Spinner />
                    <p className="mt-4">Starting camera...</p>
                </div>
            )}
        </div>
        
        <div className="flex-shrink-0 text-center mt-4">
            <button
                onClick={handleCaptureAndAnalyze}
                disabled={isAnalyzing || countdown !== null || !isCameraActive || !!error}
                className="p-4 bg-white text-blue-600 rounded-full shadow-lg transition-all transform hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                aria-label="Capture product image"
            >
                <ShutterIcon />
            </button>
        </div>
      </div>
    </div>
  );
};

export default CameraAnalyzer;
