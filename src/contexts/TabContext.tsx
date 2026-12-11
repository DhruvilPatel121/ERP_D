import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { clearPersistenceForPath } from "@/hooks/useFormPersistence";

export interface Tab {
  id: string;
  title: string;
  path: string;
  isActive: boolean;
  formData?: any; // Store form data for this tab
}

interface TabContextType {
  tabs: Tab[];
  activeTabId: string | null;
  addTab: (title: string, path: string) => void;
  closeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  saveTabFormData: (tabId: string, data: any) => void;
  getTabFormData: (tabId: string) => any;
  clearTabFormData: (tabId: string) => void;
}

const TabContext = createContext<TabContextType | undefined>(undefined);

export function TabProvider({ children }: { children: ReactNode }) {
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  const addTab = useCallback((title: string, path: string) => {
    setTabs((prev) => {
      // Check if tab with same path already exists
      const existingIndex = prev.findIndex((t) => t.path === path);
      if (existingIndex >= 0) {
        // Activate existing tab
        const id = prev[existingIndex].id;
        setActiveTabId(id);
        return prev.map((t, i) => ({
          ...t,
          isActive: i === existingIndex,
        }));
      }

      // Create new tab
      const id = `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const newTab: Tab = {
        id,
        title,
        path,
        isActive: true,
      };

      const deactivated = prev.map((t) => ({ ...t, isActive: false }));
      setActiveTabId(id);
      return [...deactivated, newTab];
    });
  }, []);

  const closeTab = useCallback((tabId: string) => {
    const closedTab = tabs.find((t) => t.id === tabId);
    if (closedTab?.path) {
      clearPersistenceForPath(closedTab.path);
    }

    setTabs((prev) => {
      const newTabs = prev.filter((t) => t.id !== tabId);

      if (activeTabId === tabId && newTabs.length > 0) {
        const lastTab = newTabs[newTabs.length - 1];
        setActiveTabId(lastTab.id);
        return newTabs.map((t) => ({
          ...t,
          isActive: t.id === lastTab.id,
        }));
      }

      if (newTabs.length === 0) {
        setActiveTabId(null);
      }

      return newTabs;
    });
  }, [activeTabId, tabs]);

  const setActiveTab = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) => ({
        ...t,
        isActive: t.id === tabId,
      }))
    );
    setActiveTabId(tabId);
  }, []);

  const saveTabFormData = useCallback((tabId: string, data: any) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, formData: data } : t
      )
    );
  }, []);

  const getTabFormData = useCallback((tabId: string) => {
    const tab = tabs.find((t) => t.id === tabId);
    return tab?.formData;
  }, [tabs]);

  const clearTabFormData = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, formData: undefined } : t
      )
    );
  }, []);

  return (
    <TabContext.Provider
      value={{
        tabs,
        activeTabId,
        addTab,
        closeTab,
        setActiveTab,
        saveTabFormData,
        getTabFormData,
        clearTabFormData,
      }}
    >
      {children}
    </TabContext.Provider>
  );
}

export function useTabs() {
  const context = useContext(TabContext);
  if (context === undefined) {
    throw new Error("useTabs must be used within a TabProvider");
  }
  return context;
}
