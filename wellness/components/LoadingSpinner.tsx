
import React from 'react';

const LoadingSpinner: React.FC = () => (
  <div className="flex justify-center items-center h-full p-8">
    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600"></div>
    <p className="ml-4 text-lg text-gray-600">Cargando Datos...</p>
  </div>
);

export default LoadingSpinner;