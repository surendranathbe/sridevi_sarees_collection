/**
 * Shared secure API client utility.
 * Reads VITE_API_URL, attaches Authorization: Bearer <token> from sessionStorage,
 * and handles HTTP 401 Unauthorized by clearing the stored session and redirecting to admin login.
 */

export const getApiBaseUrl = () => {
  return (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
};

/**
 * Resolves stored upload URLs (/uploads/...) so images load reliably on both localhost and Vercel/Render.
 * Also repairs legacy/wrong host prefixes (e.g. sridevi-backend.onrender.com or localhost on production).
 */
export const resolveUploadImageUrl = (url) => {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  // Extract /uploads/<filename> if the URL points to an old/wrong Render host or localhost in production
  const uploadsMatch = trimmed.match(/\/uploads\/([a-zA-Z0-9._-]+)$/);
  if (uploadsMatch) {
    const relativePath = `/uploads/${uploadsMatch[1]}`;
    if (trimmed.startsWith('/uploads/') || trimmed.includes('sridevi-backend.onrender.com') || (!isLocalHost && trimmed.includes('localhost:8080'))) {
      if (isLocalHost) {
        const base = getApiBaseUrl();
        return base ? `${base}${relativePath}` : relativePath;
      }
      // On Vercel production, relative /uploads/... routes directly through vercel.json proxy to Render
      return relativePath;
    }
  }

  return trimmed;
};

export const setAdminSession = (token, user) => {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('adminToken', token);
    sessionStorage.setItem('adminToken', token);
  }
  if (user) {
    const serialized = JSON.stringify(user);
    localStorage.setItem('adminUser', serialized);
    sessionStorage.setItem('adminUser', serialized);
  }
};

export const clearAdminSession = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('adminUser');
  }
};

export const getAdminToken = () => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('adminToken') || localStorage.getItem('adminToken');
};

export const isJwtStructurallyValid = (token) => {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (payload && typeof payload.exp === 'number') {
      return payload.exp * 1000 > Date.now();
    }
    return true;
  } catch {
    return false;
  }
};

export const getAdminUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('adminUser') || localStorage.getItem('adminUser');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Standard fetch helper that attaches the Bearer token and intercepts 401 Unauthorized responses.
 *
 * @param {string} endpoint - API path (e.g. '/api/auth/verify') or absolute URL
 * @param {RequestInit} [options={}] - Standard fetch options
 * @returns {Promise<Response>}
 */
export const apiFetch = async (endpoint, options = {}) => {
  const baseUrl = getApiBaseUrl();
  const primaryUrl = endpoint.startsWith('http://') || endpoint.startsWith('https://')
    ? endpoint
    : `${baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  const token = getAdminToken();
  const headers = new Headers(options.headers || {});

  const isAdminRoute = endpoint.includes('/admin') || endpoint.includes('/api/auth/verify') || Boolean(options.requireAuth);

  if (isAdminRoute && token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response;
  try {
    response = await fetch(primaryUrl, {
      ...options,
      headers
    });
  } catch (err) {
    // Fallback to relative proxy route if direct call to baseUrl fails
    if (baseUrl && !endpoint.startsWith('http://') && !endpoint.startsWith('https://')) {
      const relativeUrl = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      response = await fetch(relativeUrl, {
        ...options,
        headers
      });
    } else {
      throw err;
    }
  }

  if (response.status === 401 && isAdminRoute) {
    clearAdminSession();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin-auth-expired'));
      const isAlreadyOnAdminPage = window.location.pathname.includes('/admin') ||
        window.location.pathname.includes('/admindashboard') ||
        window.location.hash === '#admin-login';
      if (!isAlreadyOnAdminPage) {
        window.location.hash = '#admin-login';
      }
    }
  }

  return response;
};

const optimizeImageForUpload = (file) =>
  new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined' || file.size <= 350 * 1024) {
      resolve(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const MAX_DIM = 1600;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const scale = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
        const ext = outputType === 'image/webp' ? 'webp' : 'jpg';

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'saree';
            resolve(new File([blob], `${baseName}.${ext}`, { type: outputType }));
          },
          outputType,
          0.84
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });

/**
 * Validates, optimizes, and uploads an image file from any local drive/folder to /api/admin/uploads.
 * Client-side checks: allows strictly JPEG, PNG, and WebP up to 15 MB (auto-compressed under 5 MB).
 * Returns the resolved full URL for display.
 *
 * @param {File} file
 * @returns {Promise<string>}
 */
export const uploadImageFile = async (file) => {
  if (!file) {
    throw new Error('No file selected.');
  }

  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const hasAllowedExt = /\.(jpe?g|png|webp)$/i.test(file.name);
  const isSvg = file.type?.toLowerCase().includes('svg') || /\.svg$/i.test(file.name);

  if (isSvg || (!allowedTypes.includes(file.type?.toLowerCase()) && !hasAllowedExt)) {
    throw new Error('Invalid file format. Only JPG, PNG, and WebP images are permitted (SVG is blocked).');
  }

  if (file.size > 15 * 1024 * 1024) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File size too large (${sizeMB} MB). Maximum allowed size is 15 MB.`);
  }

  const optimizedFile = await optimizeImageForUpload(file);

  if (optimizedFile.size > 5 * 1024 * 1024) {
    const sizeMB = (optimizedFile.size / (1024 * 1024)).toFixed(1);
    throw new Error(`File size too large (${sizeMB} MB). Maximum allowed size is 5 MB.`);
  }

  const formData = new FormData();
  formData.append('file', optimizedFile);

  const response = await apiFetch('/api/admin/uploads', {
    method: 'POST',
    body: formData
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success || !result.data?.url) {
    throw new Error(result.message || 'Failed to upload image to server.');
  }

  return resolveUploadImageUrl(result.data.url);
};

export default apiFetch;

