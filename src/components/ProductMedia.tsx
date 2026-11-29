import React, { useEffect, useState } from 'react';
import { Product } from '../types';
import { ProductIllustration } from './ProductIllustration';

interface ProductMediaProps {
  product: Pick<Product, 'sku' | 'name' | 'imageUrl'>;
  className?: string;
}

export const ProductMedia: React.FC<ProductMediaProps> = ({
  product,
  className = 'w-full h-full object-contain',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [product.imageUrl]);

  if (product.imageUrl && product.imageUrl.trim() && !hasError) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
    );
  }

  return (
    <ProductIllustration
      sku={product.sku}
      name={product.name}
      className={className}
    />
  );
};
