import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { publicApi } from '../services/api';

const SiteContext = createContext(null);

export const SiteProvider = ({ children }) => {
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [content, setContent] = useState(null);
  const [siteLoading, setSiteLoading] = useState(true);

  const loadSiteData = useCallback(async () => {
    try {
      const [catRes, locRes, contentRes] = await Promise.all([
        publicApi.get('/content/categories'),
        publicApi.get('/content/locations'),
        publicApi.get('/content/website-content'),
      ]);
      setCategories(catRes.data.data?.categories || []);
      setLocations(locRes.data.data?.locations || []);
      setContent(contentRes.data.data?.content || null);
    } catch {
      // keep defaults if API unreachable during boot
    } finally {
      setSiteLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSiteData();
  }, [loadSiteData]);

  return (
    <SiteContext.Provider
      value={{ categories, locations, content, siteLoading, refreshSiteData: loadSiteData }}
    >
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => useContext(SiteContext);
