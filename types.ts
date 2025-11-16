/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export interface Product {
  id: number;
  name: string;
  imageUrl: string;
}

export interface Creation {
  id: string;
  created_at: string;
  product_image_url: string;
  scene_image_url: string;
  prompt: string;
}

export interface SavedItem {
  id: string;
  created_at: string;
  image_url: string;
}
