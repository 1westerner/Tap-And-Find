/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { Creation } from '../types';
import Spinner from './Spinner';

interface CreationsGalleryProps {
  creations: Creation[];
  isLoading: boolean;
}

const CreationsGallery: React.FC<CreationsGalleryProps> = ({ creations, isLoading }) => {
  return (
    <div className="w-full max-w-7xl mx-auto mt-16 animate-fade-in px-4">
      <h2 className="text-3xl font-extrabold text-center mb-8 text-zinc-800">My Creations</h2>
      {isLoading ? (
        <div className="text-center text-zinc-500 flex flex-col justify-center items-center h-40">
            <Spinner />
            <p className="mt-4">Loading creations...</p>
        </div>
      ) : creations.length === 0 ? (
        <div className="text-center text-zinc-500 bg-zinc-50 p-8 rounded-lg border border-zinc-200">
            <p>Your generated scenes will appear here after you create them.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {creations.map((creation) => (
            <div key={creation.id} className="bg-white rounded-lg shadow-md overflow-hidden group transition-all hover:shadow-xl hover:-translate-y-1">
              <a href={creation.scene_image_url} target="_blank" rel="noopener noreferrer">
                <img 
                  src={creation.scene_image_url} 
                  alt="A generated scene" 
                  className="w-full h-full object-cover aspect-square" 
                  loading="lazy"
                />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CreationsGallery;
