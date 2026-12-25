import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { setupService, SetupStatus } from '../services/setupService';
import { schoolService } from '../services/schoolService';
import { setActiveSchoolId } from '../services/session';
import { PublicSchool, School, SchoolRules } from '../types';
import { formatMoney, isoDay } from '../utils/format';

interface SchoolContextValue {
  /** The school being shown: the user's own, or the one a super admin picked. */
  school: PublicSchool | null;
  /** The rules set in Settings. Null until loaded or when signed out. */
  rules: SchoolRules | null;
  /** What to call the app: the school's name, or the product name before a school is known. */
  appName: string;
  setup: SetupStatus | null;
  /** All schools, for a super admin only. */
  schools: School[];
  selectSchool: (id: string) => void;
  reload: () => Promise<void>;
  money: (amount?: number | null) => string;
  /** Today at the school, as "2025-06-01". */
  today: string;
}

const SchoolContext = createContext<SchoolContextValue | undefined>(undefined);

function hexToRgb(hex?: string): string | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
  return m ? m.slice(1).map((x) => parseInt(x, 16)).join(', ') : null;
}

export const SchoolProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, hasRole } = useAuth();
  const [school, setSchool] = useState<PublicSchool | null>(null);
  const [setup, setSetup] = useState<SetupStatus | null>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const schoolId = user?.schoolId;
  const superAdmin = hasRole('SUPER_ADMIN');

  useEffect(() => {
    setupService.status().then(setSetup).catch(() => setSetup(null));
  }, []);

  const reload = useCallback(async () => {
    if (!schoolId) {
      setSchool(null);
      return;
    }
    try {
      setSchool(await schoolService.getPublicBasic(schoolId));
    } catch {
      setSchool(null);
    }
  }, [schoolId]);

  useEffect(() => {
    reload();
  }, [reload]);

  const loadSchools = useCallback(async () => {
    if (!superAdmin) {
      setSchools([]);
      return;
    }
    try {
      setSchools(await schoolService.list());
    } catch {
      setSchools([]);
    }
  }, [superAdmin]);

  useEffect(() => {
    loadSchools();
  }, [loadSchools]);

  const selectSchool = (id: string) => {
    setActiveSchoolId(id);
    // Start over, so that nothing of the previous school stays on the screen
    window.location.assign('/dashboard');
  };

  const shown = school || (!user ? setup?.school : null) || null;
  const appName = shown?.name || setup?.productName || '';

  useEffect(() => {
    if (appName) document.title = appName;
    const rgb = hexToRgb(shown?.branding?.primaryColor);
    const root = document.documentElement;
    if (rgb) {
      root.style.setProperty('--school-color', shown!.branding!.primaryColor!);
      root.style.setProperty('--school-color-rgb', rgb);
    } else {
      root.style.removeProperty('--school-color');
      root.style.removeProperty('--school-color-rgb');
    }
    const accent = shown?.branding?.secondaryColor;
    if (hexToRgb(accent)) root.style.setProperty('--school-accent', accent!);
    else root.style.removeProperty('--school-accent');
  }, [appName, shown]);

  const rules = school?.configuration || null;
  const value = useMemo<SchoolContextValue>(
    () => ({
      school,
      rules,
      appName,
      setup,
      schools,
      selectSchool,
      reload: async () => {
        await Promise.all([reload(), loadSchools()]);
      },
      money: (amount) => formatMoney(amount, rules?.currency),
      today: isoDay(new Date(), rules?.timezone),
    }),
    [school, rules, appName, setup, schools, reload, loadSchools]
  );

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export const useSchool = () => {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used within SchoolProvider');
  return ctx;
};
