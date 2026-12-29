export interface StorefrontCopySlot {
  key: string;
  type: 'text' | 'link' | 'image';
  text: string | null;
  url: string | null;
  mediaId: string | null;
  imageUrl: string | null;
  alt: string | null;
}

export interface StorefrontCopyState {
  slots: StorefrontCopySlot[];
}
