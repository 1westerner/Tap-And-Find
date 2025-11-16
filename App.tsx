/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { generateCompositeImage } from './services/geminiService';
import { Product, Creation, SavedItem } from './types';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import ObjectCard from './components/ObjectCard';
import Spinner from './components/Spinner';
import DebugModal from './components/DebugModal';
import TouchGhost from './components/TouchGhost';
import CameraAnalyzer from './components/CameraAnalyzer';
import CreationsGallery from './components/CreationsGallery';
import SavedItemsGallery from './components/SavedItemsGallery';
import { supabase } from './services/supabaseClient';


// Pre-load a transparent image to use for hiding the default drag ghost.
// This prevents a race condition on the first drag.
const transparentDragImage = new Image();
transparentDragImage.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const loadingMessages = [
    "Analyzing your product...",
    "Surveying the scene...",
    "Describing placement location with AI...",
    "Crafting the perfect composition prompt...",
    "Uploading to cloud storage...",
    "Generating photorealistic options...",
    "Assembling the final scene..."
];

const CameraIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);


const App: React.FC = () => {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productImageFile, setProductImageFile] = useState<File | null>(null);
  const [sceneImage, setSceneImage] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [persistedOrbPosition, setPersistedOrbPosition] = useState<{x: number, y: number} | null>(null);
  const [debugImageUrl, setDebugImageUrl] = useState<string | null>(null);
  const [debugPrompt, setDebugPrompt] = useState<string | null>(null);
  const [isDebugModalOpen, setIsDebugModalOpen] = useState(false);
  const [isCameraAnalyzerOpen, setIsCameraAnalyzerOpen] = useState(false);
  const [creations, setCreations] = useState<Creation[]>([]);
  const [isGalleryLoading, setIsGalleryLoading] = useState<boolean>(true);
  const [isCurrentProductSaved, setIsCurrentProductSaved] = useState(false);
  const [isCurrentSceneSaved, setIsCurrentSceneSaved] = useState(false);

  // State for saved items
  const [savedProducts, setSavedProducts] = useState<SavedItem[]>([]);
  const [isSavedProductsLoading, setIsSavedProductsLoading] = useState(true);
  const [savedScenes, setSavedScenes] = useState<SavedItem[]>([]);
  const [isSavedScenesLoading, setIsSavedScenesLoading] = useState(true);


  // State for touch drag & drop
  const [isTouchDragging, setIsTouchDragging] = useState<boolean>(false);
  const [touchGhostPosition, setTouchGhostPosition] = useState<{x: number, y: number} | null>(null);
  const [isHoveringDropZone, setIsHoveringDropZone] = useState<boolean>(false);
  const [touchOrbPosition, setTouchOrbPosition] = useState<{x: number, y: number} | null>(null);
  const sceneImgRef = useRef<HTMLImageElement>(null);
  
  const sceneImageUrl = sceneImage ? URL.createObjectURL(sceneImage) : null;
  const productImageUrl = selectedProduct ? selectedProduct.imageUrl : null;

  // Fetch all data on mount
  useEffect(() => {
    const fetchCreations = async () => {
      setIsGalleryLoading(true);
      try {
        const { data, error } = await supabase
          .from('creations')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(12);

        if (error) throw error;
        setCreations(data || []);
      } catch (err) {
        console.error('Error fetching creations:', err);
      } finally {
        setIsGalleryLoading(false);
      }
    };
    
    const fetchSavedProducts = async () => {
        setIsSavedProductsLoading(true);
        try {
            const { data, error } = await supabase
                .from('saved_products')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setSavedProducts(data || []);
        } catch (err) {
            console.error('Error fetching saved products:', err);
        } finally {
            setIsSavedProductsLoading(false);
        }
    };

    const fetchSavedScenes = async () => {
        setIsSavedScenesLoading(true);
        try {
            const { data, error } = await supabase
                .from('saved_scenes')
                .select('*')
                .order('created_at', { ascending: false });
            if (error) throw error;
            setSavedScenes(data || []);
        } catch (err) {
            console.error('Error fetching saved scenes:', err);
        } finally {
            setIsSavedScenesLoading(false);
        }
    };

    fetchCreations();
    fetchSavedProducts();
    fetchSavedScenes();
  }, []);

  const handleProductImageUpload = useCallback((file: File) => {
    // useEffect will handle cleaning up the previous blob URL
    setError(null);
    try {
        const imageUrl = URL.createObjectURL(file);
        const product: Product = {
            id: Date.now(),
            name: file.name,
            imageUrl: imageUrl,
        };
        setProductImageFile(file);
        setSelectedProduct(product);
        setIsCurrentProductSaved(false); // New uploads are not saved by default
    } catch(err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Could not load the product image. Details: ${errorMessage}`);
      console.error(err);
    }
  }, []);

  const handleProductAnalyzed = useCallback((file: File) => {
    handleProductImageUpload(file);
    setIsCameraAnalyzerOpen(false);
  }, [handleProductImageUpload]);

  const handleProductDrop = useCallback(async (position: {x: number, y: number}, relativePosition: { xPercent: number; yPercent: number; }) => {
    if (!productImageFile || !sceneImage || !selectedProduct) {
      setError('An unexpected error occurred. Please try again.');
      return;
    }
    setPersistedOrbPosition(position);
    setIsLoading(true);
    setError(null);
    try {
      const { finalImageUrl, debugImageUrl, finalPrompt, newCreation } = await generateCompositeImage(
        productImageFile, 
        selectedProduct.name,
        sceneImage,
        sceneImage.name,
        relativePosition
      );
      setDebugImageUrl(debugImageUrl);
      setDebugPrompt(finalPrompt);
      
      const res = await fetch(finalImageUrl);
      const blob = await res.blob();
      const newSceneFile = new File([blob], `generated-scene-${Date.now()}.jpeg`, { type: 'image/jpeg' });
      setSceneImage(newSceneFile);

      if (newCreation) {
        setCreations(prev => [newCreation, ...prev]);
      }

    } catch (err)
 {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to generate the image. ${errorMessage}`);
      console.error(err);
    } finally {
      setIsLoading(false);
      setPersistedOrbPosition(null);
    }
  }, [productImageFile, sceneImage, selectedProduct]);


  const handleReset = useCallback(() => {
    // Let useEffect handle URL revocation
    setSelectedProduct(null);
    setProductImageFile(null);
    setSceneImage(null);
    setError(null);
    setIsLoading(false);
    setPersistedOrbPosition(null);
    setDebugImageUrl(null);
    setDebugPrompt(null);
  }, []);

  const handleChangeProduct = useCallback(() => {
    // Let useEffect handle URL revocation
    setSelectedProduct(null);
    setProductImageFile(null);
    setPersistedOrbPosition(null);
    setDebugImageUrl(null);
    setDebugPrompt(null);
    setIsCurrentProductSaved(false);
  }, []);
  
  const handleChangeScene = useCallback(() => {
    setSceneImage(null);
    setPersistedOrbPosition(null);
    setDebugImageUrl(null);
    setDebugPrompt(null);
    setIsCurrentSceneSaved(false);
  }, []);

  // Generic save handler
  const handleSaveItem = async (itemType: 'product' | 'scene') => {
    const file = itemType === 'product' ? productImageFile : sceneImage;
    const bucket = itemType === 'product' ? 'saved-products' : 'saved-scenes';
    const table = itemType === 'product' ? 'saved_products' : 'saved_scenes';
    
    if (!file) return;

    try {
        const fileName = `${Date.now()}-${file.name.replace(/\s/g, '_')}`;
        const { error: uploadError } = await supabase.storage.from(bucket).upload(fileName, file);
        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(fileName);
        if (!publicUrl) throw new Error("Failed to get public URL.");

        const { data, error: insertError } = await supabase
            .from(table)
            .insert({ image_url: publicUrl })
            .select()
            .single();
        if (insertError) throw insertError;

        if (itemType === 'product') {
            setSavedProducts(prev => [data, ...prev]);
            setIsCurrentProductSaved(true);
        } else {
            setSavedScenes(prev => [data, ...prev]);
            setIsCurrentSceneSaved(true);
        }
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to save ${itemType}. ${errorMessage}`);
        console.error(`Error saving ${itemType}:`, err);
    }
  };

  const handleDeleteItem = async (item: SavedItem, itemType: 'product' | 'scene') => {
    if (!window.confirm(`Are you sure you want to delete this saved ${itemType}?`)) return;

    const bucket = itemType === 'product' ? 'saved-products' : 'saved-scenes';
    const table = itemType === 'product' ? 'saved_products' : 'saved_scenes';
    
    try {
        const fileName = item.image_url.split('/').pop();
        if (!fileName) throw new Error("Could not extract filename from URL.");

        const { error: storageError } = await supabase.storage.from(bucket).remove([fileName]);
        if (storageError) throw storageError;

        const { error: dbError } = await supabase.from(table).delete().eq('id', item.id);
        if (dbError) throw dbError;

        if (itemType === 'product') {
            setSavedProducts(prev => prev.filter(p => p.id !== item.id));
        } else {
            setSavedScenes(prev => prev.filter(s => s.id !== item.id));
        }
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to delete ${itemType}. ${errorMessage}`);
        console.error(`Error deleting ${itemType}:`, err);
    }
  };
  
  const handleSelectSavedItem = async (item: SavedItem, itemType: 'product' | 'scene') => {
    try {
        const response = await fetch(item.image_url);
        const blob = await response.blob();
        const fileName = item.image_url.split('/').pop() || (itemType === 'product' ? 'saved-product.jpg' : 'saved-scene.jpg');
        const file = new File([blob], fileName, { type: blob.type });

        if (itemType === 'product') {
            handleProductImageUpload(file);
            setIsCurrentProductSaved(true);
        } else {
            setSceneImage(file);
            setIsCurrentSceneSaved(true);
        }
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to load saved ${itemType}. ${errorMessage}`);
        console.error(err);
    }
  };


  useEffect(() => {
    // Clean up the scene's object URL when the component unmounts or the URL changes
    return () => {
        if (sceneImageUrl) URL.revokeObjectURL(sceneImageUrl);
    };
  }, [sceneImageUrl]);
  
  useEffect(() => {
    // Clean up the product's object URL when the component unmounts or the URL changes
    return () => {
        if (productImageUrl && productImageUrl.startsWith('blob:')) {
            URL.revokeObjectURL(productImageUrl);
        }
    };
  }, [productImageUrl]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isLoading) {
        setLoadingMessageIndex(0); // Reset on start
        interval = setInterval(() => {
            setLoadingMessageIndex(prevIndex => (prevIndex + 1) % loadingMessages.length);
        }, 3000);
    }
    return () => {
        if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!selectedProduct) return;
    // Prevent page scroll
    e.preventDefault();
    setIsTouchDragging(true);
    const touch = e.touches[0];
    setTouchGhostPosition({ x: touch.clientX, y: touch.clientY });
  };

  useEffect(() => {
    const handleTouchMove = (e: TouchEvent) => {
      if (!isTouchDragging) return;
      const touch = e.touches[0];
      setTouchGhostPosition({ x: touch.clientX, y: touch.clientY });
      
      const elementUnderTouch = document.elementFromPoint(touch.clientX, touch.clientY);
      const dropZone = elementUnderTouch?.closest<HTMLDivElement>('[data-dropzone-id="scene-uploader"]');

      if (dropZone) {
          const rect = dropZone.getBoundingClientRect();
          setTouchOrbPosition({ x: touch.clientX - rect.left, y: touch.clientY - rect.top });
          setIsHoveringDropZone(true);
      } else {
          setIsHoveringDropZone(false);
          setTouchOrbPosition(null);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isTouchDragging) return;
      
      const touch = e.changedTouches[0];
      const elementUnderTouch = document.elementFromPoint(touch.clientX, touch.clientY);
      const dropZone = elementUnderTouch?.closest<HTMLDivElement>('[data-dropzone-id="scene-uploader"]');

      if (dropZone && sceneImgRef.current) {
          const img = sceneImgRef.current;
          const containerRect = dropZone.getBoundingClientRect();
          const { naturalWidth, naturalHeight } = img;
          const { width: containerWidth, height: containerHeight } = containerRect;

          const imageAspectRatio = naturalWidth / naturalHeight;
          const containerAspectRatio = containerWidth / containerHeight;

          let renderedWidth, renderedHeight;
          if (imageAspectRatio > containerAspectRatio) {
              renderedWidth = containerWidth;
              renderedHeight = containerWidth / imageAspectRatio;
          } else {
              renderedHeight = containerHeight;
              renderedWidth = containerHeight * imageAspectRatio;
          }
          
          const offsetX = (containerWidth - renderedWidth) / 2;
          const offsetY = (containerHeight - renderedHeight) / 2;

          const dropX = touch.clientX - containerRect.left;
          const dropY = touch.clientY - containerRect.top;

          const imageX = dropX - offsetX;
          const imageY = dropY - offsetY;
          
          if (!(imageX < 0 || imageX > renderedWidth || imageY < 0 || imageY > renderedHeight)) {
            const xPercent = (imageX / renderedWidth) * 100;
            const yPercent = (imageY / renderedHeight) * 100;
            
            handleProductDrop({ x: dropX, y: dropY }, { xPercent, yPercent });
          }
      }

      setIsTouchDragging(false);
      setTouchGhostPosition(null);
      setIsHoveringDropZone(false);
      setTouchOrbPosition(null);
    };

    if (isTouchDragging) {
      document.body.style.overflow = 'hidden'; // Prevent scrolling
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd, { passive: false });
    }

    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isTouchDragging, handleProductDrop]);

  const renderContent = () => {
    if (error) {
       return (
           <div className="text-center animate-fade-in bg-red-50 border border-red-200 p-8 rounded-lg max-w-2xl mx-auto">
            <h2 className="text-3xl font-extrabold mb-4 text-red-800">An Error Occurred</h2>
            <p className="text-lg text-red-700 mb-6">{error}</p>
            <button
                onClick={handleReset}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-8 rounded-lg text-lg transition-colors"
              >
                Try Again
            </button>
          </div>
        );
    }
    
    if (!productImageFile || !sceneImage) {
      return (
        <div className="w-full max-w-6xl mx-auto animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-extrabold text-center mb-1 text-zinc-800">1. Add Product</h2>
              <div className="p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                <h3 className="text-lg font-bold text-zinc-700 text-center mb-3">From File</h3>
                <ImageUploader 
                  id="product-uploader"
                  onFileSelect={handleProductImageUpload}
                  imageUrl={productImageUrl}
                  onSave={() => handleSaveItem('product')}
                  isSaved={isCurrentProductSaved}
                />
              </div>
              <div className="flex items-center text-center">
                  <div className="flex-grow border-t border-zinc-300"></div>
                  <span className="flex-shrink mx-4 text-zinc-500 font-semibold">OR</span>
                  <div className="flex-grow border-t border-zinc-300"></div>
              </div>
              <button 
                onClick={() => setIsCameraAnalyzerOpen(true)}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-4 rounded-lg flex items-center justify-center gap-3 transition-colors text-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                aria-label="Scan a new product using your device's camera"
              >
                <CameraIcon />
                Scan Product with AI Camera
              </button>
            </div>
            <div className="flex flex-col gap-4">
              <h2 className="text-2xl font-extrabold text-center mb-1 text-zinc-800">2. Upload Scene</h2>
               <div className="p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                  <ImageUploader 
                    id="scene-uploader"
                    onFileSelect={setSceneImage}
                    imageUrl={sceneImageUrl}
                    onSave={() => handleSaveItem('scene')}
                    isSaved={isCurrentSceneSaved}
                  />
               </div>
            </div>
          </div>
          <SavedItemsGallery
            savedProducts={savedProducts}
            isSavedProductsLoading={isSavedProductsLoading}
            onSelectProduct={(item) => handleSelectSavedItem(item, 'product')}
            onDeleteProduct={(item) => handleDeleteItem(item, 'product')}
            savedScenes={savedScenes}
            isSavedScenesLoading={isSavedScenesLoading}
            onSelectScene={(item) => handleSelectSavedItem(item, 'scene')}
            onDeleteScene={(item) => handleDeleteItem(item, 'scene')}
          />
        </div>
      );
    }

    return (
      <div className="w-full max-w-7xl mx-auto animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {/* Product Column */}
          <div className="md:col-span-1 flex flex-col">
            <h2 className="text-2xl font-extrabold text-center mb-5 text-zinc-800">Product</h2>
            <div className="flex-grow flex items-center justify-center">
              <div 
                  draggable="true" 
                  onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setDragImage(transparentDragImage, 0, 0);
                  }}
                  onTouchStart={handleTouchStart}
                  className="cursor-move w-full max-w-xs"
              >
                  <ObjectCard product={selectedProduct!} isSelected={true} />
              </div>
            </div>
            <div className="text-center mt-4">
               <div className="h-5 flex items-center justify-center">
                <button
                    onClick={handleChangeProduct}
                    className="text-sm text-blue-600 hover:text-blue-800 font-semibold"
                >
                    Change Product
                </button>
               </div>
            </div>
          </div>
          {/* Scene Column */}
          <div className="md:col-span-2 flex flex-col">
            <h2 className="text-2xl font-extrabold text-center mb-5 text-zinc-800">Scene</h2>
            <div className="flex-grow flex items-center justify-center">
              <ImageUploader 
                  ref={sceneImgRef}
                  id="scene-uploader" 
                  onFileSelect={setSceneImage} 
                  imageUrl={sceneImageUrl}
                  isDropZone={!!sceneImage && !isLoading}
                  onProductDrop={handleProductDrop}
                  persistedOrbPosition={persistedOrbPosition}
                  showDebugButton={!!debugImageUrl && !isLoading}
                  onDebugClick={() => setIsDebugModalOpen(true)}
                  isTouchHovering={isHoveringDropZone}
                  touchOrbPosition={touchOrbPosition}
                  isSaved={isCurrentSceneSaved}
                  onSave={() => handleSaveItem('scene')}
              />
            </div>
            <div className="text-center mt-4">
              <div className="h-5 flex items-center justify-center">
                {sceneImage && !isLoading && (
                  <button
                      onClick={handleChangeScene}
                      className="text-sm text-blue-600 hover:text-blue-800 font-semibold"
                  >
                      Change Scene
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="text-center mt-10 min-h-[8rem] flex flex-col justify-center items-center">
           {isLoading ? (
             <div className="animate-fade-in">
                <Spinner />
                <p className="text-xl mt-4 text-zinc-600 transition-opacity duration-500">{loadingMessages[loadingMessageIndex]}</p>
             </div>
           ) : (
             <p className="text-zinc-500 animate-fade-in">
                Drag the product onto a location in the scene, or simply click where you want it.
             </p>
           )}
        </div>
      </div>
    );
  };
  
  return (
    <div className="min-h-screen bg-white text-zinc-800 flex flex-col items-center p-4 md:p-8">
      <TouchGhost 
        imageUrl={isTouchDragging ? productImageUrl : null} 
        position={touchGhostPosition}
      />
      <div className="flex flex-col items-center gap-8 w-full">
        <Header />
        <main className="w-full">
          {renderContent()}
        </main>
        <CreationsGallery creations={creations} isLoading={isGalleryLoading} />
      </div>
      <DebugModal 
        isOpen={isDebugModalOpen} 
        onClose={() => setIsDebugModalOpen(false)}
        imageUrl={debugImageUrl}
        prompt={debugPrompt}
      />
      <CameraAnalyzer
        isOpen={isCameraAnalyzerOpen}
        onClose={() => setIsCameraAnalyzerOpen(false)}
        onProductAnalyzed={handleProductAnalyzed}
      />
    </div>
  );
};

export default App;