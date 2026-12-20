export const API_URL = (process.env.REACT_APP_SERVER_URL || 'http://localhost:8000/api').replace(/\/+$/, '');
export const CLOUD_NAME = (process.env.REACT_APP_CLOUD_NAME || '').trim();
export const CLOUDINARY_UPLOAD_PRESET = (process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET || 'sharity').trim();
