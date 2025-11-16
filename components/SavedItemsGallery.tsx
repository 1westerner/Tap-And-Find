/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState } from 'react';
import { SavedItem } from '../types';
import Spinner from './Spinner';

interface SavedItemsGalleryProps {
  savedProducts: SavedItem[];
  isSavedProductsLoading: boolean;
  onSelectProduct: (item: SavedItem) => void;
  onDeleteProduct: (item: SavedItem) => void;
  savedScenes: SavedItem[];
  isSavedScenesLoading: boolean;
  onSelectScene: (item: SavedItem) => void;
  onDeleteScene: (item: SavedItem) => void;
}

const TrashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
    </svg>
);

const GalleryGrid: React.FC<{ items: SavedItem[], onSelect: (item: SavedItem) => void, onDelete: (item: SavedItem) => void }> = ({ items, onSelect, onDelete }) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {items.map(item => (
            <div key={item.id} className="group relative aspect-square rounded-lg overflow-hidden cursor-pointer shadow-md hover:shadow-lg transition-shadow" onClick={() => onSelect(item)}>
                <img src={item.image_url} alt="Saved item" className="w-full h-full object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all" />
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item);
                    }}
                    className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
                    aria-label="Delete item"
                >
                    <TrashIcon />
                </button>
            </div>
        ))}
    </div>
);

const SavedItemsGallery: React.FC<SavedItemsGalleryProps> = ({
  savedProducts, isSavedProductsLoading, onSelectProduct, onDeleteProduct,
  savedScenes, isSavedScenesLoading, onSelectScene, onDeleteScene
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'scenes'>('products');

  const renderTabContent = () => {
    if (activeTab === 'products') {
      if (isSavedProductsLoading) return <div className="h-24 flex justify-center items-center"><Spinner /></div>;
      if (savedProducts.length === 0) return <p className="text-zinc-500 text-center py-4">No saved products yet.</p>;
      return <GalleryGrid items={savedProducts} onSelect={onSelectProduct} onDelete={onDeleteProduct} />;
    }

    if (activeTab === 'scenes') {
      if (isSavedScenesLoading) return <div className="h-24 flex justify-center items-center"><Spinner /></div>;
      if (savedScenes.length === 0) return <p className="text-zinc-500 text-center py-4">No saved scenes yet.</p>;
      return <GalleryGrid items={savedScenes} onSelect={onSelectScene} onDelete={onDeleteScene} />;
    }
    return null;
  };

  const getTabClass = (tabName: 'products' | 'scenes') =>
    `px-4 py-2 font-semibold rounded-md transition-colors ${
      activeTab === tabName
        ? 'bg-blue-600 text-white'
        : 'text-zinc-600 hover:bg-zinc-200'
    }`;

  return (
    <div className="w-full mt-10 p-6 bg-zinc-50 border border-zinc-200 rounded-lg">
      <h3 className="text-xl font-bold text-zinc-800 text-center mb-4">Load a Saved Item</h3>
      <div className="flex justify-center space-x-2 mb-4 border-b border-zinc-200 pb-2">
        <button className={getTabClass('products')} onClick={() => setActiveTab('products')}>
          My Products
        </button>
        <button className={getTabClass('scenes')} onClick={() => setActiveTab('scenes')}>
          My Scenes
        </button>
      </div>
      <div className="min-h-[100px]">
        {renderTabContent()}
      </div>
    </div>
  );
};

export default SavedItemsGallery;
