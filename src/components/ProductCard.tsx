import React from 'react';
import { Disc, Play, Eye, Download, Star, ShieldCheck } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  key?: string | number;
  product: Product;
  onSelect: (product: Product) => void;
  onPlayPreview: (product: Product) => void;
  isPlaying: boolean;
  onViewArtist?: (artistId: string) => void;
}

export default function ProductCard({ product, onSelect, onPlayPreview, isPlaying, onViewArtist }: ProductCardProps) {
  return (
    <div id={`product-card-${product.id}`} className="group bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
      
      {/* Upper thumbnail with hover trigger overlay */}
      <div className="relative aspect-square w-full overflow-hidden bg-slate-50 border-b border-slate-50">
        <img
          src={product.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        
        {/* Play overlay hover button */}
        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button
            id={`card-play-stream-${product.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onPlayPreview(product);
            }}
            className="p-3 bg-emerald-500 rounded-full text-slate-900 font-bold shadow transition-transform hover:scale-110 active:scale-95 flex items-center justify-center"
          >
            <Play className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''} fill-slate-900`} style={{ animationDuration: isPlaying ? '3s' : '0s' }} />
          </button>
        </div>

        {/* Floating Category Badge */}
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider bg-slate-900 text-white rounded-md shadow-sm">
          {product.category}
        </span>

        {/* Floating Free / Price Badge */}
        {product.price === 0 ? (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 rounded-md shadow-lg border border-emerald-400">
            FREE STREAM
          </span>
        ) : (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 text-[8px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 rounded-md shadow-lg border border-amber-400">
            USD LICENSE
          </span>
        )}
      </div>

      {/* Middle descriptions */}
      <div className="p-4 flex-1 flex flex-col justify-between cursor-pointer" onClick={() => onSelect(product)}>
        <div>
          <div className="flex items-start justify-between gap-1">
            <h3 className="text-xs font-bold text-slate-800 line-clamp-1 group-hover:text-emerald-600 transition-colors" title={product.title}>
              {product.title}
            </h3>
            {product.price === 0 ? (
              <span className="text-[9px] font-black bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-full flex-shrink-0 tracking-wider uppercase">
                FREE
              </span>
            ) : (
              <span className="text-xs font-extrabold text-amber-600 font-mono flex-shrink-0 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[10px] text-slate-500">By</span>
            <span 
              onClick={(e) => {
                e.stopPropagation();
                if (onViewArtist) onViewArtist(product.creatorId);
              }}
              className="text-[10px] font-bold text-slate-700 truncate hover:text-emerald-600 hover:underline cursor-pointer transition-colors"
            >
              @{product.creatorName}
            </span>
            {product.isVerifiedCreator && (
              <span className="p-0.5 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center flex-shrink-0">
                <ShieldCheck className="w-3 h-3 fill-emerald-500 text-white" />
              </span>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-50 flex items-center justify-between text-[9px] font-mono text-slate-400">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {product.playCount} plays</span>
            <span className="flex items-center gap-0.5"><Download className="w-3 h-3" /> {product.downloadsCount} dls</span>
          </div>
          
          <div className="flex items-center gap-0.5 text-amber-500 font-bold">
            <Star className="w-3 h-3 fill-amber-500" />
            <span>{product.rating > 0 ? product.rating.toFixed(1) : 'New'}</span>
          </div>
        </div>
      </div>

    </div>
  );
}
