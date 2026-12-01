// The embedded App has a MemoryRouter, but no separate MobileGym OS task stack.
import {useEffect} from 'react';
import {useNavigate} from 'react-router-dom';
export function useAppNavigationHandler(_app: string, _options: unknown) {
  const navigate = useNavigate();
  useEffect(()=>{
    const previous=window.__OS__;
    window.__OS__={handleBack:()=>{navigate(-1);return true;}} as unknown as typeof window.__OS__;
    return()=>{window.__OS__=previous;};
  },[navigate]);
}
